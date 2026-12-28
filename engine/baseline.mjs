// Oracle crop experiment: no detector, known orientation, layout and four corners.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {setup} from './runtime.mjs'
import {canvas} from '../studio/data.js'
import {readCrop} from '../studio/ocr.js'
const [folder,protocol='unseen-plate']=process.argv.slice(2)
if(!['unseen-plate','unseen-condition'].includes(protocol))throw Error('Unknown protocol')
await setup(false)
const {rows,domain}=JSON.parse(readFileSync(resolve(folder,'manifest.json'),'utf8'))
if(domain!=='synthetic')throw Error('Only synthetic studies are supported')
const out=[]
for(const r of rows.filter(x=>x.splits[protocol]==='test')){
 if(!/^vn\d{5}$/.test(r.id))throw Error('Invalid ID')
 const img=await createImageBitmap(new Blob([readFileSync(resolve(folder,'images',r.id+'.jpg'))]))
 const ctx=canvas()
 ctx.drawImage(img,0,0)
 const fmt=['car-single','car-double','motorcycle'].indexOf(r.format)
 const {text,similarity}=readCrop(ctx,r.plate.box_polygon,fmt)
 out.push({id:r.id,text:similarity>=.64?text:'',similarity})
}
console.log(JSON.stringify(out,null,2))
