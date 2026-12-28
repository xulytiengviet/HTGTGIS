import {dataset} from '../studio/data.js'
import {setup} from './runtime.mjs'
import {writeFileSync} from 'node:fs'
const [file='study.zip',s='42173',n='1',mode='native']=process.argv.slice(2)
if(![1,2].includes(Number(n))||Number(s)!==(Number(s)>>>0)||!['native','js'].includes(mode))throw Error('generate.mjs OUTPUT.zip SEED 1|2 native|js')
await setup(mode==='native')
const blob=await dataset({seed:Number(s)},Number(n),s=>process.stdout.write('\r'+s))
writeFileSync(file,Buffer.from(await blob.arrayBuffer()),{flag:'wx'})
console.log('\n'+file,blob.size)
