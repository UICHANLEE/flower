from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
import ssl, ipaddress, tempfile, re
import time,secrets,threading,os,json,mimetypes,pathlib,qrcode
from qrcode.image.svg import SvgPathImage
port=int(os.getenv('PORT','8000'))
ip=os.getenv('BOOTH_IP','127.0.0.1')
lan=ip!='127.0.0.1'
if lan and (not ipaddress.IPv4Address(ip).is_private or ipaddress.IPv4Address(ip).is_unspecified):
    raise ValueError('Use the specific private Wi-Fi IPv4 address')
token=secrets.token_urlsafe(32)
storage=tempfile.TemporaryDirectory(prefix='flower-')
folder=pathlib.Path(storage.name)
photos={}
types={'image/jpeg':'jpg','video/mp4':'mp4','video/webm':'webm'}
lock=threading.Lock()
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,data,kind='text/plain',status=200):
        self.send_response(status)
        self.send_header('Content-Type',kind)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        name=self.path.split('?')[0][1:] or 'index.html'
        if lan and self.path=='/booth/'+token:
            self.send_response(303)
            self.send_header('Set-Cookie','booth='+token+'; HttpOnly; SameSite=Strict; Path=/'+('; Secure' if isinstance(self.connection,ssl.SSLSocket) else ''))
            self.send_header('Location','/')
            self.send_header('Cache-Control','no-store')
            self.end_headers()
            return
        if self.operator() and (re.fullmatch(r'stickers/[a-z_]+[.]png',name) or name in ('index.html','scene.png','frames.png','poster.png','brush.ttf','app.js','style.css')):
            if not (pathlib.Path(__file__).parent/name).is_file():
                return self.reply(b'',status=404)
            return self.reply((pathlib.Path(__file__).parent/name).read_bytes(),mimetypes.guess_type(name)[0])
        parts=name.split('/')
        key=parts[-1]
        with lock:
            entry=photos.get(key)
            if not entry or entry[0]<=time.monotonic():
                return self.reply('만료되었거나 잘못된 링크입니다.'.encode(),'text/plain; charset=utf-8',404)
            kind=entry[1]
            if name=='view/'+key:
                tag='img' if kind=='image/jpeg' else 'video controls playsinline'
                label='사진' if kind=='image/jpeg' else '영상'
                end='' if tag=='img' else '</video>'
                html=f"""<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
                <title>화양연화 · {label}</title><style>body{{background:#faf8f0;color:#174838;text-align:center;font-family:sans-serif}}
                img,video{{display:block;max-width:94%;max-height:65vh;margin:18px auto;border-radius:8px}}
                a{{display:inline-block;background:#174838;color:white;padding:14px 34px;border-radius:32px;text-decoration:none}}</style>
                <h2>화양연화</h2><{tag} src="/{key}">{end}
                <a download href="/{key}?save">{label} 저장</a><p>발급 후 15분 안에 저장해 주세요.</p></html>"""
                return self.reply(html.encode(),'text/html; charset=utf-8')
            if name!=key:return self.reply(b'',status=404)
            stream=(folder/key).open('rb')
        with stream:
            length=os.fstat(stream.fileno()).st_size
            start,last=0,length-1
            match=re.fullmatch(r'bytes=(\d*)-(\d*)',self.headers.get('Range',''))
            if match:
                left,right=match.groups()
                if left:
                    start=int(left)
                    if right:last=min(last,int(right))
                elif right:start=max(0,length-int(right))
                if start>last:return self.reply(b'',status=416)
            self.send_response(206 if match else 200)
            self.send_header('Content-Type',kind)
            self.send_header('Cache-Control','no-store')
            self.send_header('Accept-Ranges','bytes')
            self.send_header('X-Content-Type-Options','nosniff')
            if self.path.endswith('?save'):
                self.send_header('Content-Disposition','attachment; filename="flower.'+types[kind]+'"')
            if match:self.send_header('Content-Range',f'bytes {start}-{last}/{length}')
            remaining=last-start+1
            self.send_header('Content-Length',str(remaining))
            self.end_headers()
            stream.seek(start)
            while remaining:
                data=stream.read(min(remaining,65536))
                if not data:break
                self.wfile.write(data)
                remaining-=len(data)
    def operator(self):
        return self.server.server_address[0]=='127.0.0.1' or ('booth='+token) in self.headers.get('Cookie','').split('; ')
    def do_POST(self):
        if ip=='127.0.0.1':return self.reply(b'',status=503)
        if self.path!='/share' or not self.operator():
            return self.reply(b'',status=403)
        kind=self.headers.get_content_type()
        if kind not in types:return self.reply(b'',status=415)
        try:size=int(self.headers.get('Content-Length','0'))
        except ValueError:return self.reply(b'',status=400)
        limit=8000000 if kind=='image/jpeg' else 96000000
        if not 0<size<=limit:return self.reply(b'',status=413)
        key=secrets.token_urlsafe(20)+'.'+types[kind]
        path=folder/key
        try:
            with path.open('xb') as f:
                while size:
                    block=self.rfile.read(min(size,65536))
                    if not block:raise OSError()
                    f.write(block)
                    size-=len(block)
        except OSError:
            path.unlink(missing_ok=True)
            return self.reply(b'',status=507)
        url=f'http://{ip}:{port}/view/{key}'
        svg=qrcode.make(url,image_factory=SvgPathImage).to_string().decode()
        with lock:photos[key]=(time.monotonic()+900,kind)
        self.reply(json.dumps(dict(url=url,svg=svg)).encode(),'application/json')
class Server(ThreadingHTTPServer):
    def service_actions(self):
        with lock:
            for k in list(photos):
                if photos[k][0]<=time.monotonic():
                    try:(folder/k).unlink(missing_ok=True)
                    except PermissionError:continue
                    del photos[k]
def run():
    print(f'PC http://localhost:{port}',flush=True)
    if lan:
        http=Server((ip,port),Handler)
        threading.Thread(target=http.serve_forever,daemon=True).start()
        origin=f'http://{ip}:{port}'
        if os.getenv('BOOTH_CERT'):
            context=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            context.load_cert_chain(os.environ['BOOTH_CERT'],os.environ['BOOTH_KEY'])
            https=Server((ip,port+1),Handler)
            https.socket=context.wrap_socket(https.socket,server_side=True)
            threading.Thread(target=https.serve_forever,daemon=True).start()
            origin=f'https://{ip}:{port+1}'
        link=f'{origin}/booth/{token}'
        print('iPad (운영자 전용)',link,flush=True)
        qr=qrcode.QRCode(border=4)
        qr.add_data(link)
        try:
            qr.print_ascii(invert=True)
        except UnicodeError:
            pass
    Server(('127.0.0.1',port),Handler).serve_forever()
if __name__=='__main__':
    run()
