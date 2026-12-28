// One annotated plate per crop. Prediction candidates ranked by detection confidence.
type Box=[number,number,number,number]
type Candidate={box:Box,score:number,text:string}
type Prediction={id:string,text:string,detections?:Candidate[]}
type Gate={minGroups:number,minExact:number,minE2E:number,minMAP:number,maxCER:number}
function assert(ok:unknown,msg:string){if(!ok)throw Error(msg)}
function iou(a:Box,b:Box){
 let w=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))
 let h=Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
 return w*h/((a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-w*h)
}
function boxOK(a:any){return Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[2]>a[0]&&a[3]>a[1]}
function edits(a:string,b:string,hist:Map<string,number>){
 let n=a.length,m=b.length
 let d=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>i+j))
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)
  d[i][j]=Math.min(1+d[i-1][j],1+d[i][j-1],d[i-1][j-1]+Number(a[i-1]!==b[j-1]))
 let i=n,j=m
 while(i||j){
  let k:string
  if(i&&j&&d[i][j]===d[i-1][j-1]+Number(a[i-1]!==b[j-1]))k=i+':'+a[--i]+'→'+b[--j]
  else if(i&&d[i][j]===d[i-1][j]+1)k=i+':'+a[--i]+'→∅'
  else k=(i+1)+':∅→'+b[--j]
  hist.set(k,(hist.get(k)||0)+1)
 }
 return d[n][m]
}
function ap(rows:any[],t:number){
 const all=rows.flatMap(r=>r.det.map((v:Candidate)=>({...v,id:r.id,iou:iou(r.box,v.box)}))).sort((a,b)=>b.score-a.score)
 const hits=new Set(),pr=all.map((p,i)=>{
  if(p.iou>=t)hits.add(p.id)
  return [hits.size/rows.length,hits.size/(i+1)]
 })
 let s=0
 for(let j=0;j<=100;j++){let best=0;for(const [r,p] of pr)if(r>=j/100)best=Math.max(best,p);s+=best}
 return s/101
}
export function evaluate(man:any,pred:Prediction[],protocol='unseen-plate',gate?:Gate){
 assert(['unseen-plate','unseen-condition'].includes(protocol),'Sai giao thức')
 assert(man.domain==='synthetic'||man.domain==='real','Thiếu nguồn dữ liệu')
 const real=man.domain==='real',seen=new Set(),owners=new Map(),tests:any[]=[]
 if(real)assert(man.authorized===true&&man.license?.trim()&&man.source?.trim()&&man.version?.trim(),'Thiếu giấy phép hoặc nguồn dữ liệu')
 for(const r of man.rows){
  const part=r.splits?.[protocol],id=r.id
  assert(typeof id==='string'&&id&&!seen.has(id)&&['train','validation','test'].includes(part),'ID hoặc split sai')
  seen.add(id)
  assert(!real||r.synthetic===false,'Không dùng ảnh synthetic cho cổng dữ liệu thật')
  assert(typeof r.transcript_full==='string'&&/^[A-Z0-9]{1,32}$/.test(r.transcript_full),'Nhãn phải là A–Z, 0–9')
  const fields=protocol==='unseen-plate'?['group_id','transcript_full','scene_id','parent_id','asset_id']:['light']
  for(const key of fields){
   if(!r[key]&&['asset_id','parent_id'].includes(key)&&real)continue
   const k=key+'='+r[key]
   assert(typeof r[key]==='string'&&r[key].trim()&&(!owners.has(k)||owners.get(k)===part),'Rò rỉ hoặc thiếu nhóm '+key)
   owners.set(k,part)
  }
  const hash=r.sha256?.image
  assert(/^[a-f0-9]{64}$/.test(hash)&&!owners.has(hash),'Ảnh trùng hoặc thiếu SHA-256');owners.set(hash,part)
  if(part==='test')tests.push(r)
 }
 if(protocol==='unseen-condition'){
  const tr=new Set(man.rows.filter((r:any)=>r.splits[protocol]==='train').map((r:any)=>r.transcript_full))
  assert(tests.every(r=>tr.has(r.transcript_full)),'Test phải có cùng biển với train')
 }
 const by=new Map(pred.map(p=>[p.id,p]))
 assert(tests.length&&by.size===pred.length&&by.size===tests.length&&tests.every(r=>by.has(r.id)),'Mỗi ID test cần đúng một dự đoán')
 const hist=new Map(),buckets=new Map<string,any[]>()
 const detection=pred.every(p=>Array.isArray(p.detections))
 assert(detection||pred.every(p=>p.detections===undefined),'Thiếu danh sách phát hiện')
 const rows=tests.map(r=>{
  let p=by.get(r.id)!,ref=r.transcript_full,box=r.plate.box_visible,det=p.detections??[]
  assert(typeof p.text==='string'&&p.text.length<=128,'Dự đoán không hợp lệ')
  if(detection)assert(boxOK(box)&&det.every(d=>boxOK(d.box)&&Number.isFinite(d.score)&&d.score>=0&&d.score<=1&&typeof d.text==='string'),'Hộp hoặc điểm sai')
  const top=det.slice().sort((a,b)=>b.score-a.score)[0]
  const result={id:r.id,box,det,n:ref.length,e:edits(ref,p.text,hist),exact:p.text===ref,end:!!top&&iou(top.box,box)>=.5&&top.text===ref}
  for(const key of ['format','color','scale_bucket','subset','condition_tags']){
   for(const v of [r[key]??'unknown'].flat()){
    const k=key+'/'+v;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k)!.push(result)
   }
  }
  return result
 })
 function summarize(rs:any[]){
  let n=rs.length,chars=rs.reduce((s,r)=>s+r.n,0)
  return {n,chars,exact:rs.filter(r=>r.exact).length/n,cer:rs.reduce((s,r)=>s+r.e,0)/chars,
    end_to_end:detection?rs.filter(r=>r.end).length/n:null}
 }
 const map=detection?Array.from({length:10},(_,i)=>ap(rows,(50+i*5)/100)).reduce((a,b)=>a+b)/10:null
 const summary=summarize(rows),groups=new Set(tests.map(r=>r.group_id)).size
 let status='NOT_EVALUATED'
 if(gate){
  assert(real&&protocol==='unseen-plate','Cổng nghiệm thu chỉ dùng ảnh thật với biển chưa thấy')
  assert(Number.isInteger(gate.minGroups)&&gate.minGroups>0&&[gate.minExact,gate.minE2E,gate.minMAP,gate.maxCER].every(n=>Number.isFinite(n)&&n>=0&&n<=1),'Ngưỡng không hợp lệ')
  status=groups>=gate.minGroups&&map!==null&&map>=gate.minMAP&&summary.end_to_end!==null&&summary.end_to_end>=gate.minE2E&&summary.exact>=gate.minExact&&summary.cer<=gate.maxCER?'PASS':'FAIL'
 }
 return {domain:man.domain,protocol,...summary,groups,AP50:detection?ap(rows,.5):null,mAP50_95:map,
    gate:status,confusion:Object.fromEntries(hist),strata:Object.fromEntries([...buckets].map(([k,v])=>[k,summarize(v)]))}
}
