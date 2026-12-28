import {regions,islands} from './regions.js'
// Appendix 02, TT 51/2025/TT-BCA. Region keys are not registration prefixes.
export const prefixes:Record<string,number[]>={
 angiang:[67,68],bacninh:[98,99],camau:[69,94],cantho:[65,83,95],caobang:[11],
 danang:[43,92],daklak:[47,78],dienbien:[27],dongnai:[39,60,93],dongthap:[63,66],
 gialai:[77,81],hanoi:[29,30,31,32,33,40],hatinh:[38],haiphong:[15,16,34],
 hungyen:[17,89],khanhhoa:[79,85],laichau:[25],lamdong:[48,49,86],langson:[12],
 laocai:[21,24],nghean:[37],ninhbinh:[18,35,90],phutho:[19,28,88],quangngai:[76,82],
 quangninh:[14],quangtri:[73,74],sonla:[26],tayninh:[62,70],thainguyen:[20,97],
 thanhhoa:[36],hue:[75],tphcm:[41,50,51,52,53,54,55,56,57,58,59,61,72],
 tuyenquang:[22,23],vinhlong:[64,71,84]
}
const former:Record<number,string>={
 17:'Thái Bình',18:'Nam Định',21:'Yên Bái',23:'Hà Giang',28:'Hòa Bình',34:'Hải Dương',
 48:'Đắk Nông',61:'Bình Dương',62:'Long An',63:'Tiền Giang',68:'Kiên Giang',71:'Bến Tre',
 72:'Bà Rịa – Vũng Tàu',73:'Quảng Bình',75:'Thừa Thiên Huế',77:'Bình Định',78:'Phú Yên',
 82:'Kon Tum',83:'Sóc Trăng',84:'Trà Vinh',85:'Ninh Thuận',86:'Bình Thuận',88:'Vĩnh Phúc',
 90:'Hà Nam',92:'Quảng Nam',93:'Bình Phước',94:'Bạc Liêu',95:'Hậu Giang',97:'Bắc Kạn',98:'Bắc Giang'
}
const index=new Map<number,string>()
for(const [key,list] of Object.entries(prefixes))for(const code of list){
 if(index.has(code))throw Error('Trùng đầu số '+code)
 index.set(code,key)
}
export function lookup(text:string){
 const s=text.toUpperCase().replace(/[\s.-]/g,'')
 // Only parse a two-digit prefix or a plausible domestic plate; no I/1, O/0 guesses.
 if(!/^\d{2}(?:[A-Z][A-Z0-9]?\d{4,5})?$/.test(s)||/^\d{2}(NG|NN|QT|CV)\d/.test(s))return null
 const code=Number(s.slice(0,2))
 if(code===80)return {key:'central',code,name:'Cục Cảnh sát giao thông',codes:[80],old:''}
 const key=index.get(code)
 if(!key)return null
 const row=regions.find(r=>r[0]===key)!
 return {key,code,name:row[1] as string,codes:prefixes[key],old:former[code]||''}
}
const ids:Record<string,string>={'phu-quoc':'angiang','con-dao':'tphcm','hoang-sa':'danang','truong-sa':'khanhhoa'}
export function mapDrawing(){
 const land=regions.map(([key,name,,,d])=>'<path fill-rule="evenodd" data-key="'+key+'" d="'+d+'"><title>'+name+' · '+prefixes[key].join(', ')+'</title></path>').join('')
 const sea=Object.entries(islands).map(([name,points])=>'<g data-key="'+ids[name]+'">'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.8"/>').join('')+'</g>').join('')
 return land+sea+'<g class="islandNames"><text x="685" y="548">QĐ. Hoàng Sa</text><text x="722" y="663">QĐ. Trường Sa</text></g>'
}
export function setupGIS(){
 const get=(id:string):any=>document.getElementById(id)!
 const map=get('country'),field=get('plateQuery'),select=get('regionList')
 get('land').innerHTML=mapDrawing()
 for(const [key,name] of [...regions].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'vi'))){
  select.add(new Option(String(name),String(key)))
 }
 let focus='',zoom=false
 function view(){
  const item=regions.find(x=>x[0]===focus)
  get('focusRegion').disabled=!item
  get('focusRegion').textContent=zoom?'Toàn quốc':'Phóng to'
  if(!item||!zoom)map.setAttribute('viewBox','-30 -38 960 1110')
  else {
   const bbox=get('land').querySelector('path[data-key="'+focus+'"]').getBBox()
   let side=Math.max(166,bbox.width+58,bbox.height+58)
   map.setAttribute('viewBox',[bbox.x+(bbox.width-side)/2,bbox.y+(bbox.height-side)/2,side,side].join(' '))
  }
 }
 function show(value:string,byMap=false){
  const item=lookup(value)
  focus=item?.key||'';zoom=false
  if(focus==='central')focus=''
  select.value=focus
  for(const el of get('land').querySelectorAll('[data-key]'))el.classList.toggle('selected',el.dataset.key===focus)
  get('numberBadge').textContent=byMap?'GIS':item?.code||'–'
  get('regionName').textContent=item?.name||(value.trim()?'Chưa xác định':'Tra cứu tỉnh, thành')
  get('regionCodes').textContent=item?(focus?'Các đầu số · '+item.codes.join(' · '):'Mã dùng chung, không gắn với một tỉnh.'):(value.trim()?'Kiểm tra hai chữ số đầu hoặc nhập lại biển dân sự.':'Quét ảnh, nhập đầu số hoặc chọn một vùng trên bản đồ.')
  get('historical').textContent=!byMap&&item?.old?'Trước sắp xếp · '+item.old:''
  get('historical').hidden=!get('historical').textContent
  get('regionHint').textContent=byMap?'ĐANG TRA BẢN ĐỒ':item?'ĐỐI CHIẾU ĐẦU SỐ':'34 TỈNH, THÀNH'
  const row=regions.find(r=>r[0]===focus)
  const marker=get('anchor')
  marker.style.display=row?'':'none'
  if(row)marker.setAttribute('transform','translate('+row[2]+' '+row[3]+')')
  view()
 }
 function explore(key:string){
   if(!prefixes[key]){show(field.value);return}
   show(String(prefixes[key][0]),true)
 }
 map.onclick=(e:MouseEvent)=>{const key=(e.target as Element).closest('[data-key]')?.getAttribute('data-key');if(key)explore(key)}
 select.onchange=()=>explore(select.value)
 get('focusRegion').onclick=()=>{zoom=!zoom;view()}
 get('restoreRegion').onclick=()=>show(field.value)
 field.oninput=()=>{show(field.value);get('evidence').textContent='Tra cứu thủ công · đối chiếu lại với ảnh.'}
 show('')
 return (value:string,info:string)=>{field.value=value;show(value);get('evidence').textContent=info}
}

