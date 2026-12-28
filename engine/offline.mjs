// Bundle for double-click use. Local assets only. Run node build.mjs first.
import {readFileSync,writeFileSync} from 'node:fs'
import {Script} from 'node:vm'
const get=p=>readFileSync('studio/'+p,'utf8')
const uri=(p,mime)=>'data:'+mime+';base64,'+readFileSync('studio/assets/'+p).toString('base64')
const css=get('style.css').replace('assets/BarlowCondensed-SemiBold.ttf',uri('BarlowCondensed-SemiBold.ttf','font/ttf'))
const imgs=[0,1,2].map(i=>uri(i+'.webp','image/webp'))
let script='const atlasData='+JSON.stringify(imgs)+';\n'
for(const name of ['kernel','data','score','ocr','regions','gis','scan','app']){
 let s=get(name+'.js').replace("'assets/'+i+'.webp'",'atlasData[i]')
 const keys=[...s.matchAll(/export\s+(?:async\s+)?(?:const|let|function)\s+(\w+)/g)].map(m=>m[1])
 s=s.replace(/import\s+(\{[^}]*\})\s+from\s+['"]\.\/(\w+)\.js['"]/g,'const $1=module_$2;').replace(/export /g,'')
 script+='const module_'+name+'=(()=>{\n'+s+'\nreturn {'+keys.join(',')+'}})();\n'
}
new Script(script)
const notices=['LICENSE-vn-lpr.txt','OFL.txt','ATTRIBUTION.md','MAP-NOTICE.md'].map(n=>get('assets/'+n)).join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;')
const html=get('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="app.js"></script>','')
 .replace('</main>',()=>'<details><summary>Bản quyền và nguồn tài nguyên</summary><pre>'+notices+'</pre></details></main>')
 .replace('</body>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script></body>')
if(!script.includes('im.src=atlasData[i]'))throw Error('Missing embedded atlas')
writeFileSync('HTGTGIS-GIS.html',html)
