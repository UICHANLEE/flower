from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
import ssl, ipaddress
import time,secrets,threading,os,json,mimetypes,pathlib,qrcode
from qrcode.image.svg import SvgPathImage
port=int(os.getenv('PORT','8000'))
ip=os.getenv('BOOTH_IP','127.0.0.1')
lan=ip!='127.0.0.1'
if lan and (not ipaddress.IPv4Address(ip).is_private or ipaddress.IPv4Address(ip).is_unspecified):
    raise ValueError('Use the specific private Wi-Fi IPv4 address')
token=secrets.token_urlsafe(32)
photos={}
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
        if self.operator() and name in ('index.html','scene.png','frames.png','poster.png','brush.ttf','app.js','style.css'):
            if not pathlib.Path(__file__).with_name(name).is_file():
                return self.reply(b'',status=404)
            return self.reply(pathlib.Path(__file__).with_name(name).read_bytes(),mimetypes.guess_type(name)[0])
        with lock:entry=photos.get(name)
        if entry and entry[0]>time.monotonic():return self.reply(entry[1],'image/jpeg')
        self.reply(b'Expired or unavailable',status=404)
    def operator(self):
        return self.server.server_address[0]=='127.0.0.1' or ('booth='+token) in self.headers.get('Cookie','').split('; ')
    def do_POST(self):
        if ip=='127.0.0.1':return self.reply(b'',status=503)
        if self.path!='/share' or not self.operator() or self.headers.get('Content-Type')!='image/jpeg':
            return self.reply(b'',status=403)
        size=int(self.headers.get('Content-Length','0'))
        if not 0<size<=8000000:return self.reply(b'',status=413)
        data=self.rfile.read(size)
        key=secrets.token_urlsafe(20)+'.jpg'
        url=f'http://{ip}:{port}/{key}'
        svg=qrcode.make(url,image_factory=SvgPathImage).to_string().decode()
        with lock:photos[key]=(time.monotonic()+900,data)
        self.reply(json.dumps(dict(url=url,svg=svg)).encode(),'application/json')
class Server(ThreadingHTTPServer):
    def service_actions(self):
        with lock:
            for k in list(photos):
                if photos[k][0]<=time.monotonic():del photos[k]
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
