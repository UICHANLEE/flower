const $=s=>document.querySelector(s),c=$('canvas'),g=c.getContext('2d'),v=$('video'),out=$('output')
const icons={camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v11H2V8Q2 6 3 6 M16 12.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.1',clock:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 1h4m-2 7v5l3 2M19 6l2-2',flip:'M12 2v20M8 5L2 19h6zM16 5l6 14h-6z',photo:'M3 3h18v18H3zM3 17l5-5 4 4 5-6 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0'}
for(let b of document.querySelectorAll('[data-i]'))b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[b.dataset.i]+'"/></svg>')
let photos=[],marks=[],selected,frame='#134b3b',step=0,delay=3,mirror=true,drag
function draw(){
 g.fillStyle=frame;g.fillRect(0,0,600,1800);g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<4;i++){
 let y=34+i*396
 g.fillStyle='#f8f5e9';g.fillRect(34,y,532,370)
 if(photos[i])g.drawImage(photos[i],34,y,532,370)
 else{g.fillStyle='#969e91';g.font='78px brush';g.fillText('0'+(i+1),300,y+185)}
 }
 g.fillStyle=['#ffd2cb','#ffe2a1','#ede5ce'].includes(frame)?'#174838':'#fff8dd'
 g.font='94px brush';g.fillText('화양연화',300,1666)
 g.font='bold 24px Arial';g.fillText('2027. 01. 21 — 01. 23',300,1752)
 for(let x of [92,508]){
 g.save();g.translate(x,1675)
 for(let i=0;i<7;i++){g.rotate(.898);g.fillStyle='#fff5db';g.beginPath();g.ellipse(0,23,11,20,0,0,7);g.fill()}
 g.fillStyle='#ffb63f';g.beginPath();g.arc(0,0,14,0,7);g.fill();g.restore()}
 for(let m of marks){
 g.save();g.translate(m.x,m.y);g.rotate(m.a);g.font=m.s+'px brush, sans-serif';g.strokeStyle='white';g.lineWidth=m.s*.09;g.lineJoin='round';g.fillStyle='#d64741'
 g.strokeText(m.t,0,0);g.fillText(m.t,0,0)
 m.w=Math.max(m.s,g.measureText(m.t).width)
 if(m===selected&&step===1){g.strokeStyle='#eb9254';g.lineWidth=4;g.setLineDash([10,6]);g.strokeRect(-m.w/2,-m.s/2,m.w,m.s)}
 g.restore()}
}
function show(n){
 step=n;document.body.className=n===1?'editing':''
 document.querySelectorAll('section').forEach((s,i)=>s.hidden=i!==n)
 document.querySelectorAll('nav span').forEach((s,i)=>s.classList.toggle('active',i===n))
 $('#qr').replaceChildren();$('#info').textContent='QR로 공유하면 사진이 이 컴퓨터에 15분 동안 임시 보관돼요.'
 draw();window.scrollTo(0,0)
}
const manual=!window.isSecureContext||!navigator.mediaDevices?.getUserMedia
if(manual){
 $('#timer').hidden=$('#flip').hidden=true
 $('#start').lastChild.nodeValue='한 장씩 촬영'
 $('#on').lastChild.nodeValue='기본 카메라 열기'
}
show(0);document.fonts.load('94px brush').then(draw)
$('#help').onclick=()=>$('dialog').showModal()
$('#close').onclick=()=>$('dialog').close()
function stop(){v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null;$('#on').hidden=false}
async function camera(){
 if(v.srcObject?.active&&v.videoWidth)return
 stop()
 v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:1920}},audio:false})
 await v.play();$('#on').hidden=true
}
function busy(state){document.querySelectorAll('#shoot button').forEach(b=>b.disabled=state)}
function action(fn){return async event=>{busy(true);try{await fn(event)}catch(e){stop();alert('촬영 또는 사진 읽기에 실패했어요. 카메라 권한을 확인하거나 다른 사진을 불러와 주세요.')}finally{busy(false);out.value=''}}}
$('#on').onclick=action(camera)
$('#timer').onclick=()=>{$('#timer').lastChild.nodeValue=(delay=delay===3?5:delay===5?10:3)+'초'}
$('#flip').onclick=()=>{mirror=!mirror;v.style.transform=mirror?'scaleX(-1)':'none';$('#flip').setAttribute('aria-pressed',mirror)}
function add(src,w,h){
 let p=document.createElement('canvas');p.width=1064;p.height=740
 let ctx=p.getContext('2d'),scale=Math.max(p.width/w,p.height/h)
 ctx.translate(532,370);if(src===v&&mirror)ctx.scale(-1,1)
 ctx.drawImage(src,-w*scale/2,-h*scale/2,w*scale,h*scale);photos.push(p);draw()
 if(photos.length===4){stop();show(1)}
}
$('#start').onclick=action(async()=>{
 await camera()
 while(photos.length<4){
 for(let i=delay;i;i--){out.value=i;await new Promise(r=>setTimeout(r,1000))}
 if(!v.srcObject?.active)throw Error()
 add(v,v.videoWidth,v.videoHeight);$('#view').animate([{opacity:.2},{opacity:1}],250)
 }
})
$('#upload').onclick=()=>$('#files').click()
if(manual)$('#on').onclick=$('#start').onclick=()=>$('#native').click()
$('#native').onchange=$('#files').onchange=action(async event=>{
 let list=[...event.target.files].slice(0,4-photos.length);event.target.value=''
 for(let f of list){let img=new Image()
  img.src=URL.createObjectURL(f)
  try{await img.decode();add(img,img.naturalWidth,img.naturalHeight)}
  finally{URL.revokeObjectURL(img.src)}}
})
function button(parent,t,fn){let b=document.createElement('button');b.textContent=t;b.onclick=fn;$(parent).append(b);return b}
for(let color of [frame,'#ffd2cb','#ffe2a1','#ede5ce','#524268','#262626']){
 let b=button('#colors','',()=>{frame=color;draw()});b.style.background=color;b.title=color
}
function select(m){selected=m;if(m)$('#size').value=m.s;draw()}
for(let t of '🌼 🌷 🌸 🍀 🌿 🦋 ❤️ 💕 ⭐ ✨ 🌈 ☀️ 🕊️ 🙏 🫶 😇 👑 ✝️ 아멘 은혜 사랑해 축복해 화양연화 ♡'.split(' ')){
 button('#stickers',t,()=>{let m={t,x:300,y:240+marks.length%4*396,s:t.length>2?90:130,a:0};marks.push(m);select(m)})
}
function point(e){let r=c.getBoundingClientRect();return [(e.clientX-r.left)*600/r.width,(e.clientY-r.top)*1800/r.height]}
c.onpointerdown=e=>{
 if(step!==1)return
 let [x,y]=point(e),m=[...marks].reverse().find(m=>{let dx=x-m.x,dy=y-m.y,u=Math.cos(m.a),v=Math.sin(m.a);return Math.abs(dx*u+dy*v)<m.w/2&&Math.abs(dy*u-dx*v)<m.s/2})
 select(m);if(m){drag=[x-m.x,y-m.y];c.setPointerCapture(e.pointerId)}
}
c.onpointermove=e=>{if(drag&&selected){let [x,y]=point(e);selected.x=Math.min(600,Math.max(0,x-drag[0]));selected.y=Math.min(1800,Math.max(0,y-drag[1]));draw()}}
c.onlostpointercapture=()=>drag=null
$('#size').oninput=e=>{if(selected)selected.s=+e.target.value;draw()}
$('#rotate').onclick=()=>{if(selected)selected.a+=Math.PI/12;draw()}
$('#del').onclick=()=>{marks=marks.filter(m=>m!==selected);select(null)}
$('#again').onclick=$('#reset').onclick=()=>{if(confirm('현재 사진을 지우고 처음부터 시작할까요?')){photos=[];marks=[];selected=null;frame='#134b3b';show(0)}}
$('#done').onclick=()=>show(2)
$('#back').onclick=()=>show(1)
$('#print').onclick=()=>window.print()
function download(){let a=document.createElement('a');a.download='화양연화.jpg';a.href=c.toDataURL('image/jpeg',.96);a.click()}
$('#make').onclick=async()=>{
 try{
 let blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.96))
 let res=await fetch('/share',{method:'POST',body:blob})
 if(!res.ok)throw Error()
 let {svg,url}=await res.json()
 if(step!==2)return
 $('#qr').innerHTML=svg
 $('#info').textContent='같은 Wi-Fi에서 QR을 스캔하고 사진을 길게 눌러 저장하세요. 15분간 유효해요.'
 }catch{$('#info').textContent='휴대폰 공유를 위해 행사장 Wi-Fi 주소로 서버를 설정해 주세요. (BOOTH_IP)'}
}

function picture(){
 const bytes=atob(c.toDataURL('image/jpeg',.96).split(',')[1])
 return new File([Uint8Array.from(bytes,x=>x.charCodeAt(0))],'화양연화.jpg',{type:'image/jpeg'})
}
$('#save').onclick=async()=>{
 const files=[picture()]
 if(navigator.canShare?.({files})){
  try{await navigator.share({files});return}
  catch(error){if(error.name==='AbortError')return}
 }
 download()
}
window.addEventListener('pagehide',stop)
