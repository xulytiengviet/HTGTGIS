import {setup} from './runtime.mjs'
import {render,partitions,yolo} from '../studio/data.js'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]
if(!dir)throw Error('node engine/validate.mjs EXTRACTED_DIR')
await setup()
const read=path=>readFileSync(join(dir,path))
const {rows,distribution}=JSON.parse(read('manifest.json'))
assert(rows.length>0&&rows.length<=180)
let max=0
const records=[]
for(const r of rows){
 const {id,parent_id,subset,group_id,splits,...expected}=r
 assert(/^vn\d{5}$/.test(id))
 const {record,image,maskFile}=await render(r.config)
 assert.deepEqual(JSON.parse(JSON.stringify(record)),expected)
 for(const [name,blob] of [['images/'+id+'.jpg',image],['masks/'+id+'.png',maskFile]]){
  assert(read(name).equals(Buffer.from(await blob.arrayBuffer())),name)
 }
 for(const key of ['plate','chars'])assert.equal(read(key+'/'+id+'.txt').toString(),yolo(record,key))
 max=Math.max(max,record.round_trip_px)
 records.push({...record,id,parent_id,subset})
}
if(rows.length>1){
 assert.deepEqual(partitions(records),distribution)
 assert.deepEqual(JSON.parse(JSON.stringify(records)),rows)
 for(const mode of ['unseen-plate','unseen-condition'])for(const part of ['train','validation','test']){
   const lines=records.filter(r=>r.splits[mode]===part).map(r=>'images/'+r.id+'.jpg')
   assert.equal(read(mode+'/'+part+'.txt').toString(),lines.join('\n'))
 }
}
console.log({verified:rows.length,maxRoundTripPx:max,distribution})
