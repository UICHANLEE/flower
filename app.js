const $=s=>document.querySelector(s),c=$('canvas'),g=c.getContext('2d'),v=$('video'),out=$('output')
const icons={camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v11H2V8Q2 6 3 6 M16 12.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.1',clock:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 1h4m-2 7v5l3 2M19 6l2-2',flip:'M12 2v20M8 5L2 19h6zM16 5l6 14h-6z',photo:'M3 3h18v18H3zM3 17l5-5 4 4 5-6 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0'}
for(let b of document.querySelectorAll('[data-i]'))b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[b.dataset.i]+'"/></svg>')
let photos=[],marks=[],selected,frame=0,step=0,delay=3,mirror=true,drag
let picks=[],count=4,movie=null,recorder,revision=0,movieURL
const art=new Image()
art.onload=draw
art.src='frames.png'
const themes=['들꽃 숲','벚꽃 노을','겨울 별밤']
function draw(){
 const width=count===6?1200:600
 if(c.width!==width)c.width=width
 document.body.classList.toggle('wide',count===6)
 $('#paper').textContent='@page{size:'+width/300+'in 6in;margin:0}'
 const patterned=typeof frame==="number"
 g.fillStyle=patterned?"#134b3b":frame;g.fillRect(0,0,width,1800);g.textAlign='center';g.textBaseline='middle'
 if(patterned&&art.naturalWidth){
  const third=art.naturalWidth/3
  g.drawImage(art,frame*third+3,0,third-6,art.naturalHeight,0,0,width,1800)
  const shade=g.createLinearGradient(0,1570,0,1800)
  shade.addColorStop(0,'transparent')
  shade.addColorStop(.42,['#082d23e6','#6b2e39db','#071833e6'][frame])
  g.fillStyle=shade;g.fillRect(0,1570,width,230)
 }
 for(let i=0;i<count;i++){
  const x=count===6?46+i%2*576:34
  const y=count===4?34+i*396:92+Math.floor(i/(count===6?2:1))*510
  g.fillStyle='#fff9ed';g.fillRect(x-6,y-6,544,382)
  g.fillStyle='#f8f5e9';g.fillRect(x,y,532,370)
  const photo=photos[picks[i]]
  if(photo)g.drawImage(photo,x,y,532,370)
  else{g.fillStyle='#969e91';g.font='78px brush';g.fillText('0'+(i+1),x+266,y+185)}
  if(count!==4){
   g.fillStyle='#fff9ed';g.fillRect(x,y+369,532,51)
   g.fillStyle='#365545';g.font='36px brush';g.fillText('—  0'+(i+1)+'  —',x+266,y+392)
  }
 }
 g.save();g.translate((width-600)/2,0)
 g.fillStyle=['#ffd2cb','#ffe2a1','#ede5ce'].includes(frame)?'#174838':'#fff8dd'
 g.font='94px brush';g.fillText('화양연화',300,1666)
 g.font='bold 24px Arial';g.fillText('2027. 01. 21 — 01. 23',300,1752)
 if(patterned){
  g.save()
  g.strokeStyle='#ffe7a4';g.lineWidth=5;g.lineCap='round'
  for(let x of [86,514]){
   g.beginPath();g.moveTo(x,1640);g.lineTo(x,1710);g.moveTo(x-20,1663);g.lineTo(x+20,1663);g.stroke()
  }
  g.restore()
 }else for(let x of [92,508]){
 g.save();g.translate(x,1675)
 for(let i=0;i<7;i++){g.rotate(.898);g.fillStyle='#fff5db';g.beginPath();g.ellipse(0,23,11,20,0,0,7);g.fill()}
 g.fillStyle='#ffb63f';g.beginPath();g.arc(0,0,14,0,7);g.fill();g.restore()}
 g.restore()
 for(let m of marks){
 g.save();g.translate(m.x,m.y);g.rotate(m.a);g.font=m.s+'px brush, sans-serif';g.strokeStyle='white';g.lineWidth=m.s*.09;g.lineJoin='round';g.fillStyle='#d64741'
 if(m.img){
  m.w=m.s;g.drawImage(m.img,-m.s/2,-m.s/2,m.s,m.s)
 }else{
 g.strokeText(m.t,0,0);g.fillText(m.t,0,0)
 m.w=Math.max(m.s,g.measureText(m.t).width)
 }
 if(m===selected&&step===1){g.strokeStyle='#eb9254';g.lineWidth=4;g.setLineDash([10,6]);g.strokeRect(-m.w/2,-m.s/2,m.w,m.s)}
 g.restore()}
}
function show(n){
 revision++
 step=n
 document.body.className=['shooting','editing','sharing','picking'][n]
 if(n===0)updateShots()
 if(n===3)renderPicks()
 const index=[0,2,3,1][n]
 document.querySelectorAll('section').forEach((s,i)=>s.hidden=i!==index)
 document.querySelectorAll('nav span').forEach((s,i)=>s.classList.toggle('active',i===index))
 $('#qr').replaceChildren()
 draw();window.scrollTo(0,0)
}
function updateShots(){
 $('#counter').textContent=photos.length+' / 8'
 const shots=$('#shots')
 shots.replaceChildren()
 for(let i=0;i<8;i++){
  const slot=document.createElement('div')
  if(photos[i])slot.append(photos[i])
  else slot.textContent='0'+(i+1)
  shots.append(slot)
 }
}
function renderPicks(){
 $('#grid').replaceChildren()
 photos.forEach((photo,i)=>{
  const tile=button('#grid','',()=>{
   if(picks.includes(i))picks=picks.filter(k=>k!==i)
   else if(picks.length<count)picks.push(i)
   updatePicks()
  })
  tile.append(photo)
  tile.setAttribute('aria-label',(i+1)+'번 사진')
 })
 updatePicks()
}
function updatePicks(){
 Array.from($('#grid').children).forEach((tile,i)=>{
  tile.dataset.order=picks.indexOf(i)+1
  tile.setAttribute('aria-pressed',picks.includes(i))
 })
 for(const b of $('#counts').children)b.setAttribute('aria-pressed',+b.value===count)
 $('#next').disabled=picks.length!==count
 $('#next').textContent='꾸미기  '+picks.length+' / '+count
}
for(const n of [3,4,6]){
 const b=button('#counts',n+'컷',()=>{
  if(n===count)return
  count=n;picks=picks.slice(0,n);marks=[];select(null);updatePicks()
 })
 b.value=n
}
$('#next').onclick=()=>show(1)
const manual=!window.isSecureContext||!navigator.mediaDevices?.getUserMedia
if(manual){
 $('#timer').hidden=$('#flip').hidden=true
 $('#start').lastChild.nodeValue='한 장씩 촬영'
 $('#on').lastChild.nodeValue='기본 카메라 열기'
}
const record=$('#record')
record.disabled=manual||!window.MediaRecorder
record.checked=!record.disabled
function notice(){
 $('#notice').textContent=record.checked?'선택하지 않은 장면도 무음 영상에 담겨요. 완료 시 사진과 영상을 15분간 서버에 저장해요.':'사진만 15분간 서버에 저장해요. 영상은 실시간 카메라 연속 촬영에서만 지원해요.'
}
record.onchange=notice
notice()
show(0);document.fonts.load('94px brush').then(draw)
$('#help').onclick=()=>$('dialog').showModal()
$('#close').onclick=()=>$('dialog').close()
function startMovie(){
 if(!record.checked)return
 try{
  const type=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
  const r=new MediaRecorder(v.srcObject,{...(type?{mimeType:type}:{}),videoBitsPerSecond:2500000})
  const chunks=[]
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  const ready=new Promise(resolve=>{
   r.onstop=()=>resolve(chunks.length?new Blob(chunks,{type:(r.mimeType||chunks[0].type).split(';')[0]}):null)
   r.onerror=()=>resolve(null)
  })
  r.start(1000);recorder={r,ready}
  $('#counter').classList.add('live')
 }catch{record.checked=false;notice();alert('영상 녹화를 지원하지 않아 사진만 촬영합니다.')}
}
async function finishMovie(){
 const active=recorder
 recorder=null
 $('#counter').classList.remove('live')
 if(!active)return
 if(active.r.state!=='inactive')active.r.stop()
 movie=await Promise.race([active.ready,new Promise(resolve=>setTimeout(()=>resolve(null),8000))])
 if(!movie)alert('영상 녹화에 실패했어요. 사진은 계속 사용할 수 있어요.')
}
function stop(){v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null;$('#on').hidden=false}
async function camera(){
 if(v.srcObject?.active&&v.videoWidth)return
 stop()
 v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:1920}},audio:false})
 await v.play();$('#on').hidden=true
}
function busy(state){document.querySelectorAll('#shoot button').forEach(b=>b.disabled=state)}
function action(fn){return async event=>{busy(true);record.disabled=true
 try{
  await fn(event)
  if(photos.length===8){await finishMovie();stop();show(3)}
 }catch(e){await finishMovie();movie=null;stop();alert('촬영 또는 사진 읽기에 실패했어요. 카메라 권한을 확인하거나 다른 사진을 불러와 주세요.')}finally{busy(false);record.disabled=manual||!window.MediaRecorder;out.value=''}}}
$('#on').onclick=action(camera)
$('#timer').onclick=()=>{$('#timer').lastChild.nodeValue=(delay=delay===3?5:delay===5?10:3)+'초'}
$('#flip').onclick=()=>{mirror=!mirror;v.style.transform=mirror?'scaleX(-1)':'none';$('#flip').setAttribute('aria-pressed',mirror)}
function add(src,w,h){
 let p=document.createElement('canvas');p.width=1064;p.height=740
 let ctx=p.getContext('2d'),scale=Math.max(p.width/w,p.height/h)
 ctx.translate(532,370);if(src===v&&mirror)ctx.scale(-1,1)
 ctx.drawImage(src,-w*scale/2,-h*scale/2,w*scale,h*scale);photos.push(p);updateShots();draw()

}
$('#start').onclick=action(async()=>{
 await camera()
 startMovie()
 while(photos.length<8){
 for(let i=delay;i;i--){out.value=i;await new Promise(r=>setTimeout(r,1000))}
 if(!v.srcObject?.active)throw Error()
 add(v,v.videoWidth,v.videoHeight);$('#view').animate([{opacity:.2},{opacity:1}],250)
 }
})
$('#upload').onclick=()=>$('#files').click()
if(manual)$('#on').onclick=$('#start').onclick=()=>$('#native').click()
$('#native').onchange=$('#files').onchange=action(async event=>{
 let list=[...event.target.files].slice(0,8-photos.length);event.target.value=''
 if(list.length&&record.checked){record.checked=false;notice()}
 for(let f of list){let img=new Image()
  img.src=URL.createObjectURL(f)
  try{await img.decode();add(img,img.naturalWidth,img.naturalHeight)}
  finally{URL.revokeObjectURL(img.src)}}
})
function button(parent,t,fn){let b=document.createElement('button');b.textContent=t;b.onclick=fn;$(parent).append(b);return b}
function tab(stickers){
 $('#tools').hidden=!stickers
 $('#palette').hidden=stickers
 $('#deco').setAttribute('aria-pressed',stickers)
 $('#themes').setAttribute('aria-pressed',!stickers)
 if(!stickers)select(null)
}
$('#themes').onclick=()=>tab(false)
$('#deco').onclick=()=>tab(true)
function choose(value){
 frame=value
 for(const b of document.querySelectorAll('#palette button'))b.setAttribute('aria-pressed',b.dataset.frame===String(value))
 draw()
}
themes.forEach((name,i)=>{
 let b=button('#patterns',name,()=>choose(i))
 b.dataset.frame=i
 b.style.backgroundPosition=(i*50)+'% center'
})
for(let color of ['#134b3b','#ffd2cb','#ffe2a1','#ede5ce','#524268','#262626']){
 let b=button('#colors','',()=>choose(color))
 b.dataset.frame=color;b.style.background=color
 b.setAttribute('aria-label',['숲색','살구','햇살','크림','보라','먹색'][$('#colors').childElementCount-1])
}
choose(0)
function select(m){selected=m;if(m)$('#size').value=m.s;draw()}
const packs={
 '꽃밭':'cherry_blossom tulip blossom rose sunflower bouquet hibiscus lotus four_leaf_clover herb butterfly dove',
 '사랑':'pink_heart two_hearts sparkling_heart heart_with_ribbon love_letter ribbon crown party_popper balloon camera_with_flash heart_decoration wrapped_gift',
 '하늘':'sparkles glowing_star rainbow crescent_moon sun cloud snowflake shooting_star milky_way ringed_planet latin_cross church',
 '친구':'teddy_bear rabbit_face cat_face dog_face panda unicorn penguin hamster strawberry cherries shortcake fire',
 '기호':'🌼 🌷 🌸 🍀 🌿 🦋 ❤️ 💕 ⭐ ✨ 🌈 ☀️ 🕊️ 🙏 🫶 😇 👑 ✝️',
 '손글씨':'아멘 은혜 사랑해 축복해 화양연화 ♡ 할렐루야 함께라서 행복해 감사해 겨울수련회 2027'
}
function stamp(t,img){
 const m={t,img,x:c.width/2,y:240+marks.length%4*396,s:img?160:Math.min(110,440/t.length),a:0}
 marks.push(m);select(m)
}
function group(name){
 for(const b of $('#groups').children)b.setAttribute('aria-pressed',b.textContent===name)
 $('#stickers').replaceChildren()
 for(const t of packs[name].split(' ')){
  if(name==='손글씨'||name==='기호'){button('#stickers',t,()=>stamp(t));continue}
  const img=new Image()
  const b=button('#stickers','',()=>stamp(t,img))
  b.disabled=true;img.onload=()=>b.disabled=false;img.alt=t.replaceAll('_',' ')
  img.src='stickers/'+t+'.png';b.append(img)
 }
}
for(const name in packs)button('#groups',name,()=>group(name))
group('꽃밭')
function point(e){let r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*1800/r.height]}
c.onpointerdown=e=>{
 if(step!==1)return
 let [x,y]=point(e),m=[...marks].reverse().find(m=>{let dx=x-m.x,dy=y-m.y,u=Math.cos(m.a),v=Math.sin(m.a);return Math.abs(dx*u+dy*v)<m.w/2&&Math.abs(dy*u-dx*v)<m.s/2})
 if(m)tab(true);select(m);if(m){drag=[x-m.x,y-m.y];c.setPointerCapture(e.pointerId)}
}
c.onpointermove=e=>{if(drag&&selected){let [x,y]=point(e);selected.x=Math.min(c.width,Math.max(0,x-drag[0]));selected.y=Math.min(1800,Math.max(0,y-drag[1]));draw()}}
c.onlostpointercapture=()=>drag=null
$('#size').oninput=e=>{if(selected)selected.s=+e.target.value;draw()}
$('#rotate').onclick=()=>{if(selected)selected.a+=Math.PI/12;draw()}
$('#del').onclick=()=>{marks=marks.filter(m=>m!==selected);select(null)}
$('#again').onclick=()=>show(3)
$('#retake').onclick=$('#reset').onclick=()=>{
 if(!confirm('현재 작업을 지우고 처음부터 시작할까요? 이미 발급한 QR은 만료까지 유지돼요.'))return
 photos=[];picks=[];count=4;marks=[];selected=null;movie=null
 URL.revokeObjectURL(movieURL);$('#movieSave').removeAttribute('href')
 record.checked=!record.disabled;notice();$('#grid').replaceChildren();tab(false);choose(0);show(0)
}
$('#done').onclick=()=>{show(2);publish()}
$('#back').onclick=()=>show(1)
$('#print').onclick=()=>window.print()
function download(){let a=document.createElement('a');a.download='화양연화.jpg';a.href=c.toDataURL('image/jpeg',.96);a.click()}
async function publish(){
 const id=++revision
 $('#movieSave').hidden=!movie
 if(movie){
  URL.revokeObjectURL(movieURL);movieURL=URL.createObjectURL(movie)
  $('#movieSave').href=movieURL
  $('#movieSave').download='화양연화.'+(movie.type==='video/mp4'?'mp4':'webm')
 }
 $('#make').disabled=true
 $('#qr').replaceChildren()
 $('#info').textContent='완료된 QR은 같은 Wi-Fi에서 스캔하세요. 발급 후 15분 동안 유효해요.'
 const files=[['사진',picture()]]
 if(movie)files.push(['영상',movie])
 await Promise.all(files.map(async ([label,blob])=>{
  const card=document.createElement('div')
  $('#qr').append(card);card.textContent=label+' 전송 중…'
  try{
   const res=await fetch('/share',{method:'POST',body:blob})
   if(!res.ok)throw Error(String(res.status))
   const {svg}=await res.json()
   if(id!==revision)return
   card.textContent=label+' QR'
   card.insertAdjacentHTML('beforeend',svg)
   setTimeout(()=>{card.textContent=label+' QR 만료'},900000)
  }catch(e){card.textContent=label+' · '+({'503':'서버 Wi-Fi 주소 설정 필요','413':'파일 크기 초과','415':'지원하지 않는 형식'}[e.message]||'전송 실패 · 다시 시도해 주세요')}
 }))
 if(id===revision)$('#make').disabled=false
}
$('#make').onclick=publish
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
