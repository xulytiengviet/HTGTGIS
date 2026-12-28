import assert from 'node:assert/strict'
import test from 'node:test'
import {evaluate} from '../studio/score.js'
const box=[0,0,100,100]
const row={id:'a',scene_id:'s',parent_id:'p',asset_id:'b',group_id:'g',transcript_full:'51G12345',
 sha256:{image:'a'.repeat(64)},plate:{box_visible:box},splits:{'unseen-plate':'test'},light:'night',condition_tags:['night','wet']}
const man={domain:'synthetic',rows:[row]},gate={minGroups:1,minExact:.95,maxCER:.01,minE2E:.9,minMAP:.85}
const pred=[{id:'a',text:'51G12345',detections:[{box,score:.99,text:'51G12345'}]}]
test('perfect prediction and no synthetic acceptance',()=>{
 const v=evaluate(man,pred)
 assert.equal(v.exact,1);assert.equal(v.mAP50_95,1);assert.equal(v.end_to_end,1)
 assert.throws(()=>evaluate(man,pred,'unseen-plate',gate))
})
test('Levenshtein alignment and missing detector',()=>{
 const v=evaluate(man,[{id:'a',text:'51G1245'}])
 assert.equal(v.cer,.125);assert.equal(v.confusion['6:3→∅'],1)
 assert.equal(v.strata['condition_tags/wet'].exact,0);assert.equal(v.mAP50_95,null)
})
test('high-score false positive decreases AP and spoils end-to-end',()=>{
 const v=evaluate(man,[{...pred[0],detections:[{score:1,box:[0,0,2,2],text:'51G12345'},...pred[0].detections]}])
 assert.equal(v.mAP50_95,.5);assert.equal(v.end_to_end,0)
})
test('fail closed on missing predictions, duplicate leakage and incomplete real data',()=>{
 assert.throws(()=>evaluate(man,[]))
 assert.throws(()=>evaluate({...man,rows:[row,{...row,id:'b',splits:{'unseen-plate':'train'}}]},pred))
 assert.throws(()=>evaluate({...man,domain:'real'},pred))
 const fixture={domain:'real',license:'unit-test',source:'fixture',version:'1',authorized:true,rows:[{...row,synthetic:false}]}
 assert.equal(evaluate(fixture,pred,'unseen-plate',gate).gate,'PASS')
 assert.equal(evaluate(fixture,pred,'unseen-plate',{...gate,minGroups:5}).gate,'FAIL')
})

