import assert from 'node:assert/strict'
import test from 'node:test'
import {setup} from '../engine/runtime.mjs'
import {canvas,render} from '../studio/data.js'
import {lookup,prefixes,mapDrawing} from '../studio/gis.js'
import {regions} from '../studio/regions.js'
import {scan} from '../studio/scan.js'
await setup(false)
test('34 geometries, 80 unique local codes, 2 archipelagos',()=>{
 assert.equal(regions.length,34)
 assert.equal(new Set(Object.values(prefixes).flat()).size,80)
 const svg=mapDrawing()
 for(const [key,name,x,y,path] of regions){
  assert(path.startsWith('M')&&Number.isFinite(x+y))
  assert(svg.includes('data-key="'+key+'"'))
  for(const code of prefixes[key])assert.equal(lookup(String(code)).name,name)
 }
 assert(svg.includes('Hoàng Sa')&&svg.includes('Trường Sa'))
})
test('lookup special cases and historical names',()=>{
 assert.equal(lookup('71-B1\n123.45').name,'Vĩnh Long')
 assert.equal(lookup('71-B1 123.45').old,'Bến Tre')
 assert.equal(lookup('84').old,'Trà Vinh')
 assert.equal(lookup('64').name,'Vĩnh Long')
 assert.equal(lookup('61A-123.45').name,'TP. Hồ Chí Minh')
 assert.equal(lookup('30g-1234').name,'Hà Nội')
 assert.equal(lookup('80A-000.01').key,'central')
 for(const s of ['','A71','7I','7','13','00','999','29NG12345','12ABC12345','01','QA-1234'])assert.equal(lookup(s),null)
})
test('automatic scan uses image pixels alone',async()=>{
 const cfg={scene:1,seed:42173,text:'71B112345',light:0,color:0,scale:1,blur:0,block:0,glare:0,lens:0,dust:.3,boost:.78,camera:0,edge:false}
 for(const [scene,text,province] of [[1,'71B112345','vinhlong'],[6,'51G12345','tphcm'],[5,'30G12345','hanoi']]){
   const {img}=await render({...cfg,scene,text})
   const r=scan(img)
   assert.equal(lookup(r.text).key,province)
 }
})
test('flat scans abstain',()=>{
 const c=canvas();c.fillStyle='#ccc';c.fillRect(0,0,512,384)
 assert.equal(scan(c),null)
})
