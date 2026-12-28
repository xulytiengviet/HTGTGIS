import {loadAssets,canvas,render,format,background,randomText,display,norm,dataset} from './data.js'
import {readCrop} from './ocr.js'
import {evaluate} from './score.js'
const $=(id:string):any=>document.getElementById(id)!
const icons:Record<string,string>={
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',frame:'M3 5h18v14H3zM3 9h18M8 5v4',
 scan:'M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M2 12h20m-14 4h8',chart:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
 tune:'M3 6h4m4 0h10M3 18h10m4 0h4M7 4h4v4H7zM13 16h4v4h-4zM3 12h12m4 0h2M15 10h4v4h-4z',
 sun:'M12 7a5 5 0 1 0 .01 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 moon:'M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z',sunset:'M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2m14 0 2-2',
 down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',upload:'M12 16V3M7 8l5-5 5 5M4 16v5h16v-5',
 check:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 zoom:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3'}
document.querySelectorAll<HTMLElement>('[data-i]').forEach(el=>el.innerHTML='<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.i!]+'"/></svg>')
let timer=0
function notify(s:any){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=String(s.message||s);timer=window.setTimeout(()=>$('toast').hidden=true,4400)}
function popup(title:string,content:string,big=false){
 $('modal').className=big?'big':'';$('modalTitle').textContent=title;$('body').innerHTML=content
 $('modal').showModal()
}
$('close').onclick=()=>$('modal').close()
const tabs:any={synth:['Mô phỏng biển số','Tạo ảnh, kiểm tra nhãn và xuất dữ liệu huấn luyện.'],recognize:['Nhận diện biển số','Đọc ảnh của bạn hoặc kiểm tra ngay trên mẫu tổng hợp.'],score:['Đánh giá mô hình','So sánh lỗi theo bố cục, ánh sáng, kích thước và màu biển.']}
function tab(key:string){
 for(const k in tabs)$(k).hidden=k!==key
 for(const el of $('nav').children){el.removeAttribute('aria-current');if(el.dataset.tab===key)el.setAttribute('aria-current','page')}
 $('actions').hidden=key!=='synth';$('title').textContent=tabs[key][0];$('subtitle').textContent=tabs[key][1]
}
for(const el of $('nav').children)el.onclick=()=>tab(el.dataset.tab)
const base={scene:6,seed:42173,text:'51G12345',light:0,color:0,scale:1,blur:0,block:0,glare:0,lens:0,dust:.3,boost:.78,camera:0,edge:false}
let cfg:any={...base},last:any,mode=1,revision=0
function buttons(id:string,i:number){[...$(id).children].forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',String(i===j))})}
function group(id:string,cb:(i:number)=>void){[...$(id).children].forEach((el,i)=>el.onclick=()=>{buttons(id,i);cb(i)})}
function line(c:CanvasRenderingContext2D,points:number[][],closed=true,color='#30ffd0'){
 c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath()
 c.strokeStyle=color;c.lineWidth=1.9;c.stroke()
 for(const [x,y] of points){c.fillStyle=color;c.fillRect(x-3,y-3,6,6)}
}
function overlay(){
 if(!last)return
 const ctx=$('preview').getContext('2d'),r=last.record
 ctx.drawImage(last.img.canvas,0,0)
 if(mode===1)line(ctx,r.plate.box_polygon)
 if(mode===2){
  ctx.strokeStyle='#33ffce';ctx.lineWidth=1.3
  for(const ch of r.characters)if(ch.box_visible){const [x,y,r,b]=ch.box_visible;ctx.strokeRect(x,y,r-x,b-y)}
 }
 if(mode===3){
   ctx.fillStyle='#0a1422dd';ctx.fillRect(0,0,512,384)
   const a=ctx.getImageData(0,0,512,384)
   last.mask.forEach((n:number,i:number)=>{if(n)a.data.set([55+n*20,244-n%3*31,145+n%4*34,255],4*i)})
   ctx.putImageData(a,0,0)
 }
}
async function update(){
 let id=++revision
 last=null
 try{
  const a=await render({...cfg})
  if(id!==revision)return
  last=a;$('preview').style.aspectRatio=cfg.scale<1||cfg.edge||Math.min(...a.record.plate.box_polygon.map(p=>p[1]))<54||Math.max(...a.record.plate.box_polygon.map(p=>p[1]))>330?'4/3':'';overlay()
  const r=a.record
  $('full').textContent=r.transcript_full;$('visible').textContent=r.transcript_visible.length+' / '+r.characters.length
  $('ratio').textContent=(100*r.plate.occlusion_ratio).toFixed(1)+'%';$('cam').textContent='CAM '+String(cfg.scene+1).padStart(2,'0')
 }catch(e){if(id===revision){notify(e);$('full').textContent='—';$('visible').textContent='—';$('ratio').textContent='—';$('preview').getContext('2d').clearRect(0,0,512,384)}}
}
group('modes',i=>{mode=i;overlay()});group('colors',i=>{cfg.color=i;update()});group('lights',i=>{cfg.light=i;update()})
const sliders:any[]=[['scale','Tỉ lệ ảnh',10,100],['blur','Mờ chuyển động',0,10],['block','Che khuất',0,100],['glare','Chói sáng',0,100],['boost','Tăng phản quang',0,120],['dust','Bụi bề mặt',0,100],['lens','Méo ống kính',0,10]]
sliders.forEach(([key,name,min,max],i)=>{
 const label=document.createElement('label');label.className='slider'
 label.innerHTML=name+'<span id="v'+key+'"></span><input type="range" id="'+key+'" min="'+min+'" max="'+max+'">'
 $(i<3?'sliders':'extra').append(label)
 $(key).oninput=()=>{cfg[key]=Number($(key).value)/(key==='blur'?1:100);paint();update()}
})
function paint(){
 for(const [k,,min,max] of sliders){
  const n=Math.round(cfg[k]*(k==='blur'?1:100))
  $(k).value=n;$('v'+k).textContent=(k==='blur'?n+' px':n+'%')
  const pct=100*(n-min)/(max-min)
  $(k).style.background='linear-gradient(to right,#008579 '+pct+'%,#e0e8eb '+pct+'%)'
 }
}
function sync(){
 $('fmt').selectedIndex=format(cfg.scene);$('camera').selectedIndex=cfg.camera;$('edge').checked=cfg.edge;$('seed').value=cfg.seed
 $('text').value=display(cfg.text,format(cfg.scene)).replace('\n',' ')
 buttons('lights',cfg.light);buttons('colors',cfg.color);buttons('thumbs',cfg.scene);paint()
 $('sceneNo').textContent=(cfg.scene+1)+' / 24'
 const b=$('thumbs').children[cfg.scene];$('thumbs').scrollLeft=b.offsetLeft-$('thumbs').children[0].offsetLeft-$('thumbs').clientWidth/2+b.clientWidth/2
 return update()
}
function scene(i:number){
 const f=format(i)
 if(f!==format(cfg.scene))cfg.text=randomText(cfg.seed,f)
 cfg.scene=i;sync()
}
$('prev').onclick=()=>scene((cfg.scene+23)%24);$('next').onclick=()=>scene((cfg.scene+1)%24)
$('fmt').onchange=()=>scene([4,5,0][$('fmt').selectedIndex])
$('text').onchange=()=>{cfg.text=norm($('text').value);update()}
$('camera').onchange=()=>{cfg.camera=$('camera').selectedIndex;update()}
$('edge').onchange=()=>{cfg.edge=$('edge').checked;update()}
$('seed').onchange=()=>{cfg.seed=Number($('seed').value)>>>0;sync()}
$('random').onclick=()=>{cfg.seed=crypto.getRandomValues(new Uint32Array(1))[0];cfg.text=randomText(cfg.seed,format(cfg.scene));sync()}
$('reset').onclick=()=>{cfg={...base};mode=1;buttons('modes',1);sync()}
$('zoom').onclick=()=>{popup('Khung hình đầy đủ','<canvas width="512" height="384" id="large"></canvas>',true);$('large').getContext('2d').drawImage($('preview'),0,0)}
$('check').onclick=async()=>{
 if(!last)return notify('Hãy kiểm tra cấu hình mẫu.')
 const r=last.record,s=(await render(r.config)).record
 const ok=r.sha256.image===s.sha256.image&&r.sha256.mask===s.sha256.mask
 popup('Kiểm định mẫu','<h2>'+(ok?'Khớp ảnh và mặt nạ':'Sai khác khi dựng lại')+'</h2><p>Sai số chiếu ngược tối đa '+s.round_trip_px.toExponential(2)+' px. Ngưỡng 0,05 px.</p><pre id="json"></pre>')
 $('json').textContent=JSON.stringify(r,null,2)
}
function save(blob:Blob,name:string){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('export').onclick=()=>{
 if(!last)return notify('Hãy kiểm tra cấu hình mẫu.')
 const c={...cfg}
 popup('Xuất gói ZIP','<label>Phạm vi<select id="batch"><option>Mẫu hiện tại</option><option>Lô 90 ảnh · 24 cảnh</option><option>Lô 180 ảnh · 24 cảnh</option></select></label><p id="policy"></p><button class="primary wide" id="download">Tải dữ liệu</button><p id="progress" role="status"></p>')
 $('batch').onchange=()=>$('policy').textContent=$('batch').selectedIndex?'Lô tự lấy mẫu theo seed, thay đổi màu, ánh sáng và camera. Gồm hai cách chia tập. Ảnh cùng biển ở điều kiện mới chỉ dùng để kiểm tra độ bền.':'Ảnh JPEG, mặt nạ PNG, nhãn YOLO và manifest. Mẫu đơn không chia tập.'
 $('batch').onchange()
 $('download').onclick=async()=>{
  const progress=$('progress'),btn=$('download'),batch=$('batch');btn.disabled=batch.disabled=true
  try{const blob=await dataset(c,batch.selectedIndex,s=>progress.textContent=s);save(blob,'HTGTGIS-'+c.seed+'.zip');progress.textContent='Đã tạo gói ZIP.'}
  catch(e:any){progress.textContent=e.message}finally{btn.disabled=batch.disabled=false}
 }
}


let input:any=null,points:any[]=[],boxes:any[]=[]
function drawInput(){
 if(!input)return
 const c=$('source'),ctx=c.getContext('2d')
 c.width=input.canvas.width;c.height=input.canvas.height;c.hidden=false;$('empty').hidden=true
 ctx.drawImage(input.canvas,0,0);line(ctx,points,points.length===4)
 for(const [x,y,w,h] of boxes){ctx.strokeStyle='#38ffba';ctx.lineWidth=3;ctx.strokeRect(x,y,w,h)}
}
function method(){
 const server=$('method').selectedIndex
 $('recfmtLabel').hidden=!!server
 $('help').textContent=server?'EasyOCR tự tìm nhiều biển qua Flask trên máy này. Ảnh chỉ gửi tới /api/studio của máy chủ cục bộ.':'Chọn 4 góc biển theo chiều kim đồng hồ, bắt đầu từ góc trên trái. Bộ so khớp thử nghiệm dùng phông Barlow và cần ảnh rõ.'
 $('results').textContent=''
}
$('method').onchange=method;method()
$('source').onclick=(e:MouseEvent)=>{
 if($('method').selectedIndex)return
 if(points.length>=4)points=[]
 const r=$('source').getBoundingClientRect()
 points.push([(e.clientX-r.left)*input.canvas.width/r.width,(e.clientY-r.top)*input.canvas.height/r.height])
 boxes=[];drawInput();$('results').textContent='Đã chọn '+points.length+'/4 góc.'
}
$('clear').onclick=()=>{points=[];boxes=[];drawInput();$('results').textContent=''}
function sample(){
 if(!last)return notify('Mẫu chưa sẵn sàng.')
 input=last.img;points=last.record.plate.box_polygon.slice();boxes=[];$('recfmt').selectedIndex=format(cfg.scene)
 $('method').selectedIndex=0;method();drawInput()
}
$('sample').onclick=sample
$('testocr').onclick=()=>{if(!last)return;tab('recognize');sample();$('read').click();window.scrollTo(0,0)}
async function openFile(f:File){
 try{
  if(!f||f.size>12*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error('Chọn JPEG, PNG hoặc WebP tối đa 12 MB.')
  const b=await createImageBitmap(f),scale=Math.min(1,2400/Math.max(b.width,b.height))
  input=canvas(Math.max(1,Math.round(b.width*scale)),Math.max(1,Math.round(b.height*scale)))
  input.drawImage(b,0,0,input.canvas.width,input.canvas.height);b.close()
  $('clear').click()
 }catch(e){notify(e)}
}
$('choose').onclick=()=>$('file').click();$('file').onchange=()=>openFile($('file').files[0])
$('drop').ondragover=(e:DragEvent)=>e.preventDefault()
$('drop').ondrop=(e:DragEvent)=>{e.preventDefault();openFile(e.dataTransfer!.files[0])}
$('read').onclick=async()=>{
 if(!input)return notify('Hãy chọn ảnh trước.')
 const result=$('results');result.textContent='Đang đọc…';$('read').disabled=true
 try{
  if($('method').selectedIndex===0){
   if(points.length!==4)throw Error('Cần chọn đủ 4 góc biển.')
   const r=readCrop(input,points,$('recfmt').selectedIndex)
   if(r.similarity<.64)throw Error('Chưa đủ rõ. Hãy chọn lại 4 góc hoặc thử EasyOCR.')
   result.innerHTML='<b></b><p></p>';result.firstChild.textContent=r.text
   result.lastChild.textContent='Độ tương đồng mẫu '+(100*r.similarity).toFixed(1)+'%. Đây là chỉ số so khớp hình dạng ký tự.'
  }else{
   if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))throw Error('Hãy chạy python app.py và mở http://127.0.0.1:5000/studio/ để dùng EasyOCR.')
   let file=await new Promise<Blob>(resolve=>input.canvas.toBlob(resolve,'image/png')),form=new FormData()
   form.append('file',file,'frame.png')
   const source=input,response=await fetch('/api/studio',{method:'POST',body:form,redirect:'error'})
   if(!response.ok)throw Error('Không đọc được ảnh. Kiểm tra máy chủ Flask và EasyOCR.')
   const data=await response.json()
   if(input!==source)return
   boxes=data.plates.map((p:any)=>p.bbox);drawInput()
   result.textContent=data.plates.map((p:any)=>p.plate+' · '+Math.round(p.confidence*100)+'%   (OCR gốc '+p.raw+')').join('\n')||'Không tìm thấy biển số.'
  }
 }catch(e:any){result.textContent=e.message}finally{$('read').disabled=false}
}
async function json(id:string){let file=$(id).files[0];if(!file||file.size>32e6)throw Error('Chọn tệp JSON dưới 32 MB.');return JSON.parse(await file.text())}
$('runScore').onclick=async()=>{
 try{$('report').textContent=JSON.stringify(evaluate(await json('refs'),await json('pred'),$('protocol').value),null,2)}
 catch(e:any){$('report').textContent=e.message}
}
$('example').onclick=async()=>{
 try{let rows=(await json('refs')).rows.filter((r:any)=>r.splits?.[$('protocol').value]==='test')
 if(!rows.length)throw Error('Manifest chưa có tập test.')
 save(new Blob([JSON.stringify(rows.map((r:any)=>({id:r.id,text:'',detections:[]})),null,2)]),'predictions.json')}catch(e){notify(e)}
}
async function init(){
 await loadAssets()
 for(let i=0;i<24;i++){
  const btn=document.createElement('button'),c=canvas(),thumb=canvas(148,108);background(c,i)
  thumb.drawImage(c.canvas,0,0,148,108);btn.append(thumb.canvas);btn.setAttribute('aria-label','Bối cảnh '+(i+1));btn.onclick=()=>scene(i)
  $('thumbs').append(btn)
 }
 buttons('modes',1);await sync()
}
init().catch(notify)
