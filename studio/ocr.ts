import {alphabet,at,faceOf,homography,valid} from './data.js'
type Pt=[number,number]
const templates=new Map<string,number[]>()
function reference(c:string){
 if(!templates.has(c)){
  const {ids,glyphs,height}=faceOf(c+'1G12345',0,0)
  const [[x,y],,[r,b]]=glyphs[0].source
  const a:number[]=[]
  for(let j=0;j<32;j++)for(let i=0;i<18;i++){
    a.push(ids[Math.floor((y+(b-y)*(j+.5)/32)*height)*720+Math.floor((x+(r-x)*(i+.5)/18)*720)]===1?1:0)
  }
  templates.set(c,a)
 }
 return templates.get(c)!
}
// Local font-template baseline, given plate corners only. Never read the target transcript.
export function readCrop(ctx:CanvasRenderingContext2D,q:Pt[],fmt:number){
 const H=homography(q),{width,height}=ctx.canvas,data=ctx.getImageData(0,0,width,height).data
 function pixel(u:number,v:number){
   const [x,y]=at(H,[u,v])
   if(!Number.isFinite(x+y)||x<0||y<0||x>=width||y>=height)return 127
   let p=4*(Math.floor(y)*width+Math.floor(x))
   return (data[p]+2*data[p+1]+data[p+2])/4
 }
 let best={text:'',similarity:0}
 for(const digits of [5,4]){
  const pattern=(fmt===2?'51G1':'51G')+'5'.repeat(digits)
  const {glyphs}=faceOf(pattern,fmt,0)
  let text='',sum=0
  for(const [index,g] of glyphs.entries()){
   const [[x,y],,[r,b]]=g.source
   const a:number[]=[]
   for(let j=0;j<32;j++)for(let i=0;i<18;i++)
    a.push(pixel(x+(r-x)*(i+.5)/18,y+(b-y)*(j+.5)/32))
   const sorted=a.slice().sort((a,b)=>a-b),low=sorted[28],high=sorted[548]
   const bg=pixel((x+r)/2,y-.029)
   const bits=a.map(v=>+(bg>(low+high)/2?v<(low+high)/2:v>(low+high)/2))
   let error=Infinity,ch='?'
   let allowed=index===2?alphabet.slice(10):fmt===2&&index===3?alphabet.slice(1):alphabet.slice(0,10)
   for(const c of allowed){
     const ref=reference(c)
     let d=0;for(let i=0;i<bits.length;i++)d+=Math.abs(bits[i]-ref[i])
     if(d<error){ch=c;error=d}
   }
   text+=ch;sum+=(1-error/bits.length)*Math.min(1,(high-low)/60)
  }
  const similarity=sum/text.length
  if(similarity>best.similarity&&valid(text,fmt))best={text,similarity}
 }
 return best
}
