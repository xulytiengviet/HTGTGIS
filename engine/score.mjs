import {evaluate} from '../studio/score.js'
import {readFileSync,realpathSync,statSync} from 'node:fs'
import {dirname,resolve,sep} from 'node:path'
import {createHash} from 'node:crypto'
const [m,p,protocol,gate]=process.argv.slice(2)
const read=f=>JSON.parse(readFileSync(f,'utf8'))
if(!m||!p)throw Error('node engine/score.mjs manifest.json predictions.json [unseen-plate|unseen-condition] [gate.json]')
const manifest=read(m)
const result=evaluate(manifest,read(p),protocol,gate?read(gate):undefined)
if(gate){
 const base=dirname(realpathSync(m))
 for(const r of manifest.rows){
   const file=realpathSync(resolve(base,r.image))
   if(!file.startsWith(base+sep)||!statSync(file).isFile()||statSync(file).size>16*1024*1024)throw Error('Invalid local crop')
   if(createHash('sha256').update(readFileSync(file)).digest('hex')!==r.sha256.image)throw Error('Real crop SHA-256 mismatch')
 }
}
console.log(JSON.stringify(result,null,2))
if(result.gate==='FAIL')process.exitCode=1
