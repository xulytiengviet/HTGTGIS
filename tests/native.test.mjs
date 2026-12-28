import assert from 'node:assert/strict'
import test from 'node:test'
import {setup,nativeFrame} from '../engine/runtime.mjs'
import {render,useNative,valid,schedule,format,partitions} from '../studio/data.js'
import {readCrop} from '../studio/ocr.js'
await setup()
const config={scene:6,seed:42173,text:'51G12345',light:0,color:0,scale:1,blur:0,block:0,glare:0,lens:0,dust:.3,boost:.78,camera:0,edge:false}
test('recognize independent pixels on a known crop',async()=>{
 const {img,record}=await render(config)
 assert.equal(readCrop(img,record.plate.box_polygon,0).text,config.text)
})
test('native and browser math agree on warped, clipped, blurred masks and pixels',async()=>{
 const c={...config,seed:4294967295,light:2,lens:.1,edge:true,block:.42,blur:5,camera:1,glare:.62}
 const a=await render(c)
 useNative(null)
 const b=await render(c)
 useNative(nativeFrame)
 assert.deepEqual(a.record,b.record)
 assert(a.record.plate.truncated)
 assert(a.record.round_trip_px<.05)
 assert(a.record.transcript_visible.length<8)
})
test('occlusion leaves full transcript and geometry, removes visible labels',async()=>{
 const r=(await render({...config,block:1})).record
 assert.equal(r.transcript_full,config.text);assert.equal(r.transcript_visible,'')
 assert.equal(r.plate.box_visible,null);assert.equal(r.plate.occlusion_ratio,1)
})
test('all planned strings satisfy research grammar, including close pairs',()=>{
 for(const s of [42173,1,0,4294967295]){
  const items=schedule(s,2)
  assert.equal(items.length,180)
  for(const {config:c} of items)assert(valid(c.text,format(c.scene)))
 }
 assert(!valid('51O12345',0));assert(!valid('51G00000',0))
})
test('near duplicate union is transitive across parent and scene',()=>{
 const rows=[0,1,2,9,20,40].map((v,i)=>({id:i,scene_id:i,asset_id:i,parent_id:i,transcript_full:i,
  phash:'1'.repeat(v)+'0'.repeat(64-v),sha256:{image:i},light:'day',condition_tags:[]}))
 rows[2].scene_id=3
 partitions(rows)
 assert.equal(rows[0].group_id,rows[3].group_id)
 assert.equal(new Set(rows.map(r=>r.splits['unseen-plate'])).size,3)
})

