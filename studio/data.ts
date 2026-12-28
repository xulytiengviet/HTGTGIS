// Mount calibration adapted from thtcsec/vn-lpr at 0e9d980 (MIT).
import {raster, motion} from './kernel.js'
type Pt = [number,number]
export type Config = {scene:number, seed:number, text:string, color:number, light:number, scale:number,
  blur:number, block:number, glare:number, lens:number, dust:number, boost:number, camera:number, edge:boolean}
export const mounts: Pt[][] = [
    [[160, 131], [384, 131], [386, 288], [159, 289]],
    [[149, 135], [300, 166], [264, 313], [111, 274]],
    [[151, 116], [382, 151], [352, 312], [112, 274]],
    [[142, 157], [275, 192], [237, 324], [102, 278]],
    [[78, 181], [435, 181], [434, 248], [78, 250]],
    [[144, 145], [384, 146], [385, 248], [143, 247]],
    [[81, 217], [469, 123], [466, 195], [84, 312]],
    [[129, 116], [398, 117], [398, 242], [128, 241]],
    [[206, 210], [329, 187], [350, 291], [225, 315]],
    [[174, 184], [292, 169], [274, 295], [149, 298]],
    [[139, 166], [254, 154], [248, 279], [127, 280]],
    [[186, 185], [324, 184], [327, 299], [184, 301]],
    [[238, 220], [435, 212], [431, 260], [234, 281]],
    [[155, 214], [364, 214], [364, 265], [155, 265]],
    [[234, 202], [357, 182], [364, 254], [242, 287]],
    [[190, 179], [330, 179], [330, 254], [190, 254]],
    [[220, 145], [338, 142], [342, 244], [221, 246]],
    [[191, 239], [320, 239], [317, 345], [191, 345]],
    [[160, 165], [273, 159], [265, 262], [151, 261]],
    [[147, 160], [252, 159], [240, 259], [133, 254]],
    [[170, 212], [421, 180], [415, 236], [170, 289]],
    [[141, 224], [383, 224], [378, 269], [144, 269]],
    [[265, 169], [384, 166], [391, 222], [273, 235]],
    [[249, 151], [371, 149], [373, 209], [251, 221]],
]

export const plates=['white','yellow','blue','red'], lights=['day','dusk','night']
export const formats=['car-single','car-double','motorcycle']
export const library:HTMLImageElement[]=[]
export const canvas=(w=512,h=384)=>{
 const el=document.createElement('canvas');el.width=w;el.height=h
 return el.getContext('2d',{willReadFrequently:true})!
}
export const format=(scene:number)=>scene%8<4?2:scene%2
export const alphabet='0123456789ABCDEFGHKLMNPSTUVXYZ'
export const norm=(text:string)=>text.replace(/[\s.\-]/g,'').toUpperCase()
export function valid(s:string,f:number){
 const re=f===2?/^[1-9]\d[ABCDEFGHKLMNPSTUVXYZ][1-9ABCDEFGHKLMNPSTUVXYZ]\d{4,5}$/:/^[1-9]\d[ABCDEFGHKLMNPSTUVXYZ]\d{4,5}$/
 return re.test(s)&&Number(s.slice(f===2?4:3))!==0
}
export function display(s:string,f:number) {
 let n=f===2?4:3,tail=s.slice(n)
 return (f===2?s.slice(0,2)+'-'+s.slice(2,4):s.slice(0,3))+(f?'\n':'-')+(tail.length===5?tail.slice(0,3)+'.'+tail.slice(3):tail)
}
export function rng(seed:number){let a=seed>>>0;return ()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296)}
export function randomText(seed:number,f:number,old=false){
 const rand=rng(seed^0x35a7d8)
 const draw=(a:string)=>a[Math.floor(rand()*a.length)]
 const head=['29','30','43','51','59','64','65','71','92'][Math.floor(rand()*9)]
 return head+draw(alphabet.slice(10))+(f===2?draw(alphabet.slice(1)):'')+String(1+Math.floor(rand()*(old?9998:99998))).padStart(old?4:5,'0')
}
export function loadAssets(){
 return Promise.all([document.fonts.load('600 90px Plate'),...[0,1,2].map(i=>{
  const im=library[i]=new Image();im.src='assets/'+i+'.webp';return im.decode()
 })])
}
export function homography(q:Pt[]){
 const [[a,b],[c,d],[e,f],[g,h]]=q
 const dx=c-e,dy=d-f,ex=g-e,ey=h-f,s=a-c+e-g,t=b-d+f-h,det=dx*ey-ex*dy
 if(Math.abs(det)<1e-6)throw Error('Bốn góc không hợp lệ')
 const u=(s*ey-ex*t)/det,v=(dx*t-s*dy)/det
 return [c-a+c*u,g-a+g*v,a,d-b+d*u,h-b+h*v,b,u,v,1]
}
export function inverse([a,b,c,d,e,f,g,h,i]:number[]){
 return [e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d]
}
export function at(m:number[],[x,y]:Pt):Pt{
 let z=m[6]*x+m[7]*y+m[8];return [(m[0]*x+m[1]*y+m[2])/z,(m[3]*x+m[4]*y+m[5])/z]
}
function corners(x:number,y:number,w:number,h:number):Pt[]{return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}
function rect(xs:number[],ys:number[]){return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}
const fills=['#f6f5ed','#ffcf26','#174b9e','#ad2424']
export function faceOf(text:string,f:number,color:number){
 const height=f?420:158, face=canvas(720,height), label=canvas(720,height),ids=new Uint8Array(720*height)
 const glyphs:{char:string,row:number,source:Pt[]}[]=[]
 const ink=color>1?'#fffef5':'#14171b'
 face.fillStyle=fills[color];face.fillRect(0,0,720,height);face.strokeStyle=ink;face.lineWidth=5
 face.beginPath();face.roundRect(6,6,708,height-12,12);face.stroke()
 for(const x of [23,697]){
   face.fillStyle='#79776e';face.beginPath();face.arc(x,20,7,0,7);face.fill();face.fillStyle='#dedbc9';face.fillRect(x-4,17,7,2)
 }
 display(text,f).split('\n').forEach((line,row)=>{
   const sizes=[...line].map(c=>c==='.'?.36:c==='-'?.62:1)
   let unit=(f&&row===0?525:640)/sizes.reduce((a,b)=>a+b)
   let x=f&&row===0?97:40, y=f?30+row*187:23, h=f?164:112
   for(let j=0;j<line.length;j++){
    let ch=line[j], w=sizes[j]*unit
    for(const ctx of [face,label]){
      ctx.font='600 180px Plate'
      const metrics=ctx.measureText(ch),width=metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight
      ctx.save();ctx.translate(x+w*.08,y+h*(ch==='.'?.84:ch==='-'?.43:0))
      ctx.scale(w*.84/Math.max(width,1),h*(ch==='.'?.16:ch==='-'?.13:1)/Math.max(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent,1))
      const paint=(fill:string,shift:number)=>{ctx.fillStyle=fill;ctx.fillText(ch,metrics.actualBoundingBoxLeft+shift,metrics.actualBoundingBoxAscent+shift)}
      if(ctx===face){paint('#00000066',2);paint('#ffffffac',-1);paint(ink,0)}
      else if(alphabet.includes(ch))paint('#fff',0)
      ctx.restore()
    }
    if(alphabet.includes(ch)){
     let left=Math.floor(x),top=y-3,W=Math.ceil(w)+1,H=h+6,buf=label.getImageData(left,top,W,H).data
     let l=720,t=height,r=0,b=0
     for(let i=0;i<W*H;i++)if(buf[4*i+3]>=128){
      let X=left+i%W,Y=top+Math.floor(i/W);ids[Y*720+X]=glyphs.length+1
      l=Math.min(l,X);t=Math.min(t,Y);r=Math.max(r,X+1);b=Math.max(b,Y+1)
     }
     if(!r)throw Error('Không kết xuất được ký tự')
     glyphs.push({char:ch,row,source:corners(l/720,t/height,(r-l)/720,(b-t)/height)})
    }
    x+=w
   }
 })
 return {face,ids,glyphs,height}
}
export function background(ctx:CanvasRenderingContext2D,scene:number){
 const tile=scene%8
 ctx.drawImage(library[Math.floor(scene/8)],512*(tile%2),384*Math.floor(tile/2),512,384,0,0,512,384)
}
export const toBlob=(ctx:CanvasRenderingContext2D,type='image/png',q=1)=>new Promise<Blob>((ok,no)=>ctx.canvas.toBlob(b=>b?ok(b):no(Error('Lỗi mã hóa')),type,q))
export async function sha(blob:Blob){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
}
// Low-frequency DCT of the clean crop. No augmented pixels enter grouping.
export function fingerprint(face:CanvasRenderingContext2D){
 let c=canvas(32,16);c.drawImage(face.canvas,0,0,32,16)
 let a=c.getImageData(0,0,32,16).data,b:number[]=[]
 for(let v=0;v<8;v++)for(let u=0;u<8;u++){
  let sum=0
  for(let y=0;y<16;y++)for(let x=0;x<32;x++)
   sum+=a[(y*32+x)*4+1]*Math.cos(Math.PI*(x+.5)*u/32)*Math.cos(Math.PI*(y+.5)*v/16)
  b.push(sum)
 }
 const mid=[...b].sort((x,y)=>x-y)[32]
 return b.map(x=>+(x>mid)).join('')
}
export let nativeFrame:any=null
export function useNative(fn:any){nativeFrame=fn}
export async function render(cfg:Config){
 const {scene,seed,text,color,light,scale,blur,block,glare,lens,dust,boost,camera,edge}=cfg
 const fmt=format(scene)
 if(!valid(text,fmt))throw Error(fmt===2?'Xe máy cần 2 số, sê-ri 2 ký tự và 4–5 số cuối.':'Ô tô cần 2 số, 1 chữ và 4–5 số cuối.')
 const {face,ids,glyphs,height}=faceOf(text,fmt,color),bg=canvas(),img=canvas(),seg=canvas()
 const source=canvas();background(source,scene)
 const rand=rng(seed),x=edge?-scale*mounts[scene][0][0]-6-lens*250-blur*.6:(512-512*scale)*rand(),y=(384-384*scale)*rand()
 bg.fillStyle='#716e69';bg.fillRect(0,0,512,384)
 // A distant camera is simulated by extending a defocused surround.
 bg.filter='blur(19px)';bg.drawImage(source.canvas,-42,-42,596,468);bg.filter='none'
 if(scale<1||edge){
  // Blend the distant inset into defocused context without altering the registered mount.
  source.globalCompositeOperation='destination-in'
  for(const [w,h] of [[512,0],[0,384]]){
   const gradient=source.createLinearGradient(0,0,w,h)
   gradient.addColorStop(0,'transparent');gradient.addColorStop(.11,'black')
   gradient.addColorStop(.93,'black');gradient.addColorStop(1,'transparent')
   source.fillStyle=gradient;source.fillRect(0,0,512,384)
  }
 }
 bg.drawImage(source.canvas,x,y,scale*512,scale*384)
 const quad=mounts[scene].map(([a,b])=>[a*scale+x,b*scale+y] as Pt)
 const H=homography(quad),m=inverse(H),skew=blur*.003,slope=[0,.45,-.36][camera]
 const distort=([a,b]:Pt):Pt=>{
   let X=a-256,Y=b-192
   for(let i=0;i<14;i++){let z=1+lens*(X*X+Y*Y)/102400;Y=(b-192)/z;X=(a-256-skew*Y)/z}
   return [X+256,Y+192]
 }
 const undo=([a,b]:Pt):Pt=>{
  let X=a-256,Y=b-192,z=1+lens*(X*X+Y*Y)/102400
  return at(m,[256+X*z+skew*Y,192+Y*z])
 }
 let err=0
 const project=(points:Pt[])=>points.map(p=>{
  const q=distort(at(H,p)),u=undo(q)
  err=Math.max(err,Math.hypot((p[0]-u[0])*720,(p[1]-u[1])*height));return q
 })
 const N=512*384,full=new Uint8Array(N),mask=new Uint8Array(N),cover=new Uint8Array(N)
 let photo=img.createImageData(512,384),ms=seg.createImageData(512,384)
 const buffers=[bg.getImageData(0,0,512,384).data,face.getImageData(0,0,720,height).data,ids,photo.data,full,mask,cover,m,height,[0,.53,1][light],boost,glare,block,lens,skew,dust,seed] as const
 if(nativeFrame)nativeFrame(...buffers,blur,slope)
 else raster(...buffers)
 if(blur&&!nativeFrame){const src=photo.data;photo=img.createImageData(512,384);motion(src,photo.data,blur,slope)}
 img.putImageData(photo,0,0)
 const jpeg=[.94,.72,.48][camera],image=await toBlob(img,'image/jpeg',jpeg)
 const bitmap=await createImageBitmap(image);img.drawImage(bitmap,0,0);bitmap.close()
 const regions=Array.from({length:text.length+1},()=>({n:0,v:0,b:[512,384,0,0]}))
 function add(id:number,i:number){
   const r=regions[id],x=i%512,y=Math.floor(i/512);r.v++
   if(x<r.b[0])r.b[0]=x;if(y<r.b[1])r.b[1]=y;if(x>=r.b[2])r.b[2]=x+1;if(y>=r.b[3])r.b[3]=y+1
 }
 for(let i=0;i<N;i++){
  if(cover[i])regions[0].n++;if(cover[i]===2)add(0,i)
  if(full[i])regions[full[i]].n++;if(mask[i])add(mask[i],i)
  ms.data[i*4]=ms.data[i*4+1]=ms.data[i*4+2]=mask[i];ms.data[i*4+3]=255
 }
 seg.putImageData(ms,0,0)
 const boxes=(source:Pt[],i:number)=>{
  const p=project(source),r=regions[i]
  return {box_source:source,box_polygon:p,box_aabb:rect(p.map(v=>v[0]),p.map(v=>v[1])),box_visible:r.v?r.b:null,
    pixels:r.n,visible_pixels:r.v,occlusion_ratio:r.n?1-r.v/r.n:null,truncated:p.some(([x,y])=>x<0||y<0||x>512||y>384)}
 }
 const plate=boxes(corners(0,0,1,1),0)
 const characters=glyphs.map(({char,row,source},i)=>({char,row,ordinal:i+1,...boxes(source,i+1)}))
 if(!Number.isFinite(err)||err>.05)throw Error('Sai số chiếu ngược vượt 0,05 px')
 const maskFile=await toBlob(seg),tags=[lights[light],['phone','dashcam','cctv'][camera],'jpeg','emboss']
 if(blur)tags.push('motion','rolling');if(lens)tags.push('barrel','chromatic')
 if(block)tags.push('occlusion');if(glare)tags.push('glare');if(dust)tags.push('dust');if(light&&boost)tags.push('retroreflective_boost')
 const width=plate.box_aabb[2]-plate.box_aabb[0]
 const record={schema:'htgtgis-1',synthetic:true,config:{...cfg},scene_id:'tile-'+scene,asset_id:'tile-'+scene,
   camera_id:camera,format:formats[fmt],color:plates[color],condition_tags:tags,light:lights[light],
   scale_bucket:width<61?'small':width<161?'medium':'large',width:512,height:384,
   transcript_full:text,transcript_visible:characters.filter(g=>g.visible_pixels).map(g=>g.char).join(''),
   grammar:'research-v1',plate,characters,H,lens,skew,round_trip_px:err,phash:fingerprint(face),
   sha256:{image:await sha(image),mask:await sha(maskFile)}}
 return {record,image,maskFile,img,mask}
}


export function partitions(rows:any[]){
 const roots=rows.map((_,i)=>i), seen=new Map<string,number>(), hashes=new Map<string,number>()
 const root=(i:number):number=>roots[i]===i?i:roots[i]=root(roots[i])
 function join(a:number,b:number){roots[root(a)]=root(b)}
 const images=new Set()
 rows.forEach((r,i)=>{
  if(images.has(r.sha256.image))throw Error("Ảnh trùng "+r.id)
  images.add(r.sha256.image)
  for(const key of ['asset_id','scene_id','parent_id','transcript_full']){
    const k=key+'='+r[key];if(seen.has(k))join(i,seen.get(k)!);else seen.set(k,i)
  }
  const s=r.phash
  if(hashes.has(s))join(i,hashes.get(s)!)
  else {
   for(const [t,j] of hashes){
     let d=0;for(let k=0;k<64&&d<=3;k++)if(s[k]!==t[k])d++
     if(d<=3)join(i,j)
   }
   hashes.set(s,i)
  }
 })
 const groups=new Map<number,any[]>()
 rows.forEach((r,i)=>{let k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k)!.push(r)})
 if(groups.size<3)throw Error('Cần ít nhất 3 nhóm độc lập để chia tập.')
 const names=['train','validation','test'],weights=[.66,.17,.17]
 const counts=[new Map(),new Map(),new Map()],total=new Map()
 function tally(records:any[]){
  const result=new Map()
  for(const r of records)for(const k of ['all',r.format,r.color,r.scale_bucket,...r.condition_tags])
    result.set(k,1+(result.get(k)||0))
  return result
 }
 for(const [k,v] of tally(rows))total.set(k,v)
 const ordered=[...groups].sort((a,b)=>b[1].length-a[1].length)
 ordered.forEach(([g,rs],i)=>{
  let dist=tally(rs),empty=counts.filter(c=>!c.size).length
  let cost=counts.map((c,j)=>{
    if(ordered.length-i===empty&&c.size)return Infinity
    let s=0
    for(const [k,v] of dist){
      let target=total.get(k)*weights[j],a=(c.get(k)||0)-target
      s+=(2*a*v+v*v)/target
    }
    return s
  })
  const j=cost.indexOf(Math.min(...cost))
  for(const [k,v] of dist)counts[j].set(k,(counts[j].get(k)||0)+v)
  for(const r of rs){
    r.group_id='g'+g;r.splits={'unseen-plate':names[j],'unseen-condition':names[lights.indexOf(r.light)]}
  }
 })
 return counts.map((a,i)=>({partition:names[i],...Object.fromEntries(a)}))
}
export function schedule(seed:number,cycles=1){
 let out:any[]=[]
 for(let cycle=0;cycle<cycles;cycle++)for(let scene=0;scene<24;scene++){
  const k=scene+cycle*24,f=format(scene),s=(seed+7919*k)>>>0
  const text=randomText(s,f,cycle%2===1)
  const width=Math.max(...mounts[scene].map(p=>p[0]))-Math.min(...mounts[scene].map(p=>p[0]))
  const band=(scene%4+Math.floor(scene/8)+cycle)%3
  const scale=scene%4===0?1:band===0?(34+(s%25))/width:band===1?.75:1
  for(let pair=0;pair<(scene%4===0?2:1);pair++)for(let light=0;light<3;light++){
    const suffix=String((Number(text.at(-1))+1)%10)
    let alt=text.slice(0,-1)+suffix
    if(!valid(alt,f))alt=text.slice(0,-1)+'2'
    let q=(Math.floor(scene/2)+Math.floor(scene/8)+cycle+light)%4
    out.push({parent_id:'p'+k+'-'+pair,subset:pair?'valid-close':'valid',
      config:{seed:s,scene,color:(scene%4+Math.floor(scene/8)+cycle)%4,light,text:pair?alt:text,
       scale,blur:[0,2,4,1][q],block:q===3&&scene%4!==0?.18:0,glare:q===1?.72:0,lens:.04*(k%3),
       dust:k%2,boost:.77,camera:(k+light)%3,edge:k%11===2}})
  }
 }
 return out
}
export function yolo(r:any,mode:string){
 let lines:string[]=[]
 for(const g of mode==='plate'?[r.plate]:r.characters){
   if(!g.box_visible)continue
   const [a,b,c,d]=g.box_visible
   lines.push([mode==='plate'?0:alphabet.indexOf(g.char),(a+c)/1024,(b+d)/768,(c-a)/512,(d-b)/384].join(' '))
 }
 return lines.join('\n')
}
// STORE-only ZIP, UTF-8 file names. The batch limit keeps sizes below ZIP32.
export async function archive(files:Map<string,Blob>){
 const parts:BlobPart[]=[],directory:BlobPart[]=[]
 let offset=0,ds=0
 const table=Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);return n})
 for(const [path,blob] of files){
   let crc=-1
   for(const v of new Uint8Array(await blob.arrayBuffer()))crc=(crc>>>8)^table[(v^crc)&255]
   let name=new TextEncoder().encode(path)
   for(const central of [false,true]){
    let d=new DataView(new ArrayBuffer(central?46:30)),i=0
    function u(n:number){d.setUint16(i,n,true);i+=2}
    function w(n:number){d.setUint32(i,n,true);i+=4}
    w(central?0x02014b50:0x04034b50);if(central)u(20)
    u(20);u(2048);u(0);u(0);u(33);w(~crc);w(blob.size);w(blob.size);u(name.length);u(0)
    if(central){u(0);u(0);u(0);w(0);w(offset);directory.push(d.buffer,name);ds+=46+name.length}
    else parts.push(d.buffer,name,blob)
   }
   offset+=30+name.length+blob.size
 }
 let end=new DataView(new ArrayBuffer(22))
 end.setUint32(0,0x06054b50,true);end.setUint16(8,files.size,true);end.setUint16(10,files.size,true)
 end.setUint32(12,ds,true);end.setUint32(16,offset,true)
 return new Blob([...parts,...directory,end.buffer],{type:'application/zip'})
}
export async function dataset(cfg:Config,cycles:number,progress:(s:string)=>void){
 const jobs=cycles?schedule(cfg.seed,cycles):[{parent_id:'sample',subset:'valid',config:cfg}]
 let files=new Map<string,Blob>(),rows:any[]=[]
 for(const [i,j] of jobs.entries()){
  progress('Đang dựng '+(i+1)+' / '+jobs.length)
  let a=await render(j.config),id='vn'+String(i).padStart(5,'0')
  let r={...a.record,id,parent_id:j.parent_id,subset:j.subset}
  rows.push(r)
  files.set('images/'+id+'.jpg',a.image);files.set('masks/'+id+'.png',a.maskFile)
  for(const key of ['plate','chars'])files.set(key+'/'+id+'.txt',new Blob([yolo(r,key)]))
 }
 const distribution=cycles?partitions(rows):[]
 const manifest={domain:'synthetic',schema:'htgtgis-1',seed:cfg.seed,classes:[...alphabet],distribution,rows}
 files.set('manifest.json',new Blob([JSON.stringify(manifest,null,2)]))
 files.set('LICENSE-vn-lpr.txt',new Blob([upstreamLicense]))
 for(const mode of ['unseen-plate','unseen-condition'])if(cycles)
  for(const part of ['train','validation','test'])files.set(mode+'/'+part+'.txt',new Blob([rows.filter(r=>r.splits[mode]===part).map(r=>'images/'+r.id+'.jpg').join('\n')]))
 progress('Đang đóng gói…')
 return archive(files)
}


const upstreamLicense='MIT License\n\nCopyright (c) 2026 thtcsec\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n\n'
