import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {library,useNative} from '../studio/data.js'
const {createCanvas,loadImage,GlobalFonts}=createRequire(import.meta.url)('@napi-rs/canvas')
const asset=f=>fileURLToPath(new URL('../studio/assets/'+f,import.meta.url))
const binary=fileURLToPath(new URL('./raster'+(process.platform==='win32'?'.exe':''),import.meta.url))
export function nativeFrame(bg,face,ids,out,full,mask,cover,m,...params){
 const header=Buffer.from(new Float64Array([...m,...params]).buffer)
 const input=Buffer.concat([header,Buffer.from(bg.buffer),Buffer.from(face.buffer),Buffer.from(ids.buffer)])
 const res=spawnSync(binary,[],{input,maxBuffer:4*1024*1024})
 if(res.status!==0||res.stdout.length!==512*384*7)throw Error('Native raster failed. Run npm run native. '+(res.error||res.status))
 let i=0
 for(const dest of [out,full,mask,cover]){
   dest.set(res.stdout.subarray(i,i+dest.length));i+=dest.length
 }
}
export async function setup(native=true){
 if(!GlobalFonts.registerFromPath(asset('BarlowCondensed-SemiBold.ttf'),'Plate'))throw Error('Missing font')
 globalThis.document={createElement:()=>createCanvas(512,384)}
 globalThis.createImageBitmap=async blob=>{const bitmap=await loadImage(Buffer.from(await blob.arrayBuffer()));bitmap.close=()=>{};return bitmap}
 for(let i=0;i<3;i++)library[i]=await loadImage(asset(i+'.webp'))
 useNative(native?nativeFrame:null)
}
