import {canvas,homography,at} from './data.js'
import {readCrop,reference} from './ocr.js'
type Point=[number,number]
type Component={left:number,right:number,top:number,bottom:number,n:number,quad:Point[]}
// Four-connected components and extremal corners. Consumes the working bit plane.
function components(bits:Uint8Array,w:number,h:number,min:number){
 const stack=new Int32Array(w*h),out:Component[]=[]
 for(let i=0;i<bits.length;i++){
  if(!bits[i])continue
  let end=1,l=w,r=0,t=h,b=0,n=0
  stack[0]=i;bits[i]=0
  const quad:Point[]=[[w,h],[0,h],[0,0],[w,0]]
  function add(j:number){if(bits[j]){bits[j]=0;stack[end++]=j}}
  while(end){
   const k=stack[--end],x=k%w,y=Math.floor(k/w);n++
   if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
   if(x+y<quad[0][0]+quad[0][1])quad[0]=[x,y]
   if(x-y>quad[1][0]-quad[1][1])quad[1]=[x+1,y]
   if(x+y>quad[2][0]+quad[2][1])quad[2]=[x+1,y+1]
   if(y-x>quad[3][1]-quad[3][0])quad[3]=[x,y+1]
   if(x)add(k-1);if(x+1<w)add(k+1);if(y)add(k-w);if(y+1<h)add(k+w)
  }
  if(n>=min)out.push({left:l,right:r+1,top:t,bottom:b+1,n,quad})
 }
 return out
}
function locate(ctx:CanvasRenderingContext2D){
 const {width:W,height:H}=ctx.canvas,s=Math.min(1,960/Math.max(W,H))
 const w=Math.round(W*s),h=Math.round(H*s),c=canvas(w,h)
 c.drawImage(ctx.canvas,0,0,w,h)
 const p=c.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h)
 const candidates:Component[]=[]
 for(const level of [175,118,-1]){
  for(let i=0;i<w*h;i++){
   const a=p[4*i],b=p[4*i+1],c=p[4*i+2]
   mask[i]=Number(level>0?a+b>2*level&&Math.abs(a-b)<85:(c>100&&c>a*1.6&&c>b*1.35)||(a>108&&a>b*2&&a>c*1.7))
  }
  for(const z of components(mask,w,h,130)){
   const a=z.right-z.left,b=z.bottom-z.top
   if(a<42||b<14||a/b<.86||a/b>6.4||z.n/(a*b)<.24||z.n/(a*b)>.96)continue
   if(z.quad.some(([x,y],i)=>Math.hypot(x-z.quad[(i+1)%4][0],y-z.quad[(i+1)%4][1])<10))continue
   candidates.push(z)
  }
 }
 const picks:Point[][]=[]
 for(const z of candidates.sort((a,b)=>b.n-a.n)){
  let q=z.quad.map(([x,y])=>[x*W/w,y*H/h] as Point)
  if(!picks.some(other=>other.every(([x,y],i)=>Math.hypot(x-q[i][0],y-q[i][1])<3)))picks.push(q)
  if(picks.length>=7)break
 }
 if(W/H>=.95&&W/H<=6.4)picks.push([[0,0],[W,0],[W,H],[0,H]])
 return picks
}
function expand(q:Point[],k:number){
 const x=q.reduce((s,p)=>s+p[0],0)/4,y=q.reduce((s,p)=>s+p[1],0)/4
 return q.map(([a,b])=>[x+(a-x)*k,y+(b-y)*k] as Point)
}
const fonts:number[][][]=[]
function digitTemplates(){
 if(fonts.length)return fonts
 for(let d=0;d<10;d++){
  const digit=String(d),shapes=[reference(digit)]
  for(const font of ['bold 80px Arial','80px sans-serif','bold 80px monospace']){
   const c=canvas(100,110);c.font=font;c.fillText(digit,10,85)
   const a=c.getImageData(0,0,100,110).data
   let l=100,r=0,t=110,b=0
   for(let i=0;i<11000;i++)if(a[i*4+3]>=128){l=Math.min(l,i%100);r=Math.max(r,i%100+1);t=Math.min(t,Math.floor(i/100));b=Math.max(b,Math.floor(i/100)+1)}
   if(r>l)shapes.push(Array.from({length:576},(_,i)=>Number(a[4*(100*Math.floor(t+(Math.floor(i/18)+.5)*(b-t)/32)+Math.floor(l+(i%18+.5)*(r-l)/18))+3]>=128)))
  }
  fonts.push(shapes)
 }
 return fonts
}
// Fallback for clean scans with variable glyph spacing. Do not force a full transcript.
function readPrefix(ctx:CanvasRenderingContext2D,q:Point[],wide:boolean,data:Uint8ClampedArray){
 const H=homography(q),w=360,h=wide?90:210,{width,height}=ctx.canvas
 const gray=new Uint8Array(w*h)
 for(let i=0;i<w*h;i++){
  const [x,y]=at(H,[(i%w+.5)/w,(Math.floor(i/w)+.5)/h])
  const k=4*(Math.floor(y)*width+Math.floor(x))
  gray[i]=x>=0&&x<width&&y>=0&&y<height?(data[k]+data[k+1]*2+data[k+2])/4:128
 }
 const sorted=gray.slice().sort(),lo=sorted[Math.floor(w*h*.08)],hi=sorted[Math.floor(w*h*.92)]
 if(hi-lo<55)return
 const mid=(lo+hi)/2,dark=sorted[Math.floor(w*h*.56)]>mid
 const plane=gray.map(x=>Number(dark?x<mid:x>mid))
 const all=components(plane.slice(),w,h,70).filter(c=>{
  let H=c.bottom-c.top,W=c.right-c.left
  return c.top<h*.4&&H>h*(wide?.32:.19)&&H<h*(wide?.97:.54)&&W/H>.15&&W/H<1.18&&c.n/(W*H)>.1
 }).sort((a,b)=>a.left-b.left)
 if(all.length<(wide?6:3)||all.length>(wide?10:5)||all[0].left>w*.3)return
 const [a,b]=all
 if(Math.abs(a.top-b.top)+Math.abs(a.bottom-b.bottom)>h*.15||b.left-a.right>w*.12)return
 let text='',fit=1
 for(const c of [a,b]){
  const bits=Array.from({length:576},(_,i)=>plane[Math.floor(c.top+(Math.floor(i/18)+.5)*(c.bottom-c.top)/32)*w+Math.floor(c.left+(i%18+.5)*(c.right-c.left)/18)])
  const scores=digitTemplates().map((templates,d)=>({d,fit:Math.max(...templates.map(v=>1-v.reduce((s,x,i)=>s+Math.abs(x-bits[i]),0)/576))})).sort((a,b)=>b.fit-a.fit)
  if(scores[0].fit-scores[1].fit<.025)return
  text+=scores[0].d;fit=Math.min(fit,scores[0].fit)
 }
 if(fit>=.81)return {text,similarity:fit,prefixFit:fit}
}
export function scan(ctx:CanvasRenderingContext2D,manual?:Point[],layout=-1){
 let best:any=null,partial:any=null
 const data=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data
 const qs=manual?[manual]:locate(ctx)
 for(const q of qs){
  const length=(i:number,j:number)=>Math.hypot(q[i][0]-q[j][0],q[i][1]-q[j][1])
  const ratio=(length(0,1)+length(2,3))/(length(1,2)+length(3,0))
  if(!Number.isFinite(ratio)||ratio<.68||ratio>7)continue
  try{
   const formats=layout>=0?[layout]:ratio>2.65?[0]:[1,2]
   for(const k of manual?[1]:[1,1.05]){
    const points=expand(q,k)
    for(const fmt of formats){
     const r=readCrop(ctx,points,fmt,data)
     if(r.prefixFit>=.76&&r.similarity>=.74&&(!best||r.similarity>best.similarity))best={...r,points,fmt}
    }
   }
   if(!best){
    const p=readPrefix(ctx,q,ratio>2.65,data)
    if(p&&(!partial||p.similarity>partial.similarity))partial={...p,points:q,fmt:-1}
   }
  }catch(e){if(manual)throw e}
 }
 return best||partial
}

