'use strict'
const $=id=>document.getElementById(id), el=(tag,cls,txt)=>{
  const node=document.createElement(tag);node.className=cls||'';if(txt!=null)node.textContent=txt;return node
}
const icons={
 line:'M4 20 20 4 M5 19h.1 M19 5h.1',box:'M3 5h18v14H3Z',oval:'M2 12a10 8 0 1 0 20 0 10 8 0 1 0-20 0',
 lasso:'M7 18C-5 9 8 1 16 5S22 18 11 18Q3 19 6 14C9 10 15 22 6 22',
 undo:'M9 5 3 11l6 6 M4 11h10a6 6 0 0 1 6 6v2',redo:'M15 5l6 6-6 6 M20 11H10a6 6 0 0 0-6 6v2',
 pen:'M14 5l5 5 M3 21l6-1L21 8a3.5 3.5 0 0 0-5-5L4 15Z M4 15l5 5',
 erase:'M3 13l10-10 8 8-10 10H8l-5-5Z M8 8l8 8 M11 21h10',
 pick:'M15 5l4 4 M13 7l4 4L7 21H3v-4Z M14 6l3-3a3 3 0 0 1 4 4l-3 3 M11 5l8 8',
 pan:'M7 13V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-2c-3 0-4-2-6-5l-3-5q1-3 5 1Z',
 play:'M6 3 21 12 6 21Z',pause:'M8 4v16M16 4v16',prev:'M15 5 8 12l7 7',next:'M9 5l7 7-7 7',end:'M5 5l10 7-10 7Z M19 5v14',
 eye:'M2 12Q12-3 22 12 12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',off:'M3 3l18 18 M3 10l-1 2q5 7 12 6M9 6q7-2 13 6l-3 3',
 plus:'M5 12h14M12 5v14',stack:'M12 3 2 8l10 5 10-5Z M2 12l10 5 10-5 M2 16l10 5 10-5'
}
function icon(node,name){node.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(n=>icon(n,n.dataset.i))
const {Renderer}=modules.get('./renderer'), {presets,paint}=modules.get('./brushes'),C=modules.get('../core')
const {blends}=modules.get('./scene'),view=$('viewport'),surface=$('surface')
const {collection,catalog}=modules.get('./library'),tools=modules.get('./tools')
for(const [name,entries] of collection){
  const group=el('optgroup');group.label=name
  for(const [id,label] of entries)group.append(new Option(label,id))
  $('preset').append(group)
}
let maskPath=null,shapeTools=['lasso','oval','box']
let scene,r,frame,step,selected,doc,tool='pan',timer,zoom=1,ox=0,oy=0,flip=false,gray=false
let rows=[],playing=false,space=false,drag=null,currentTime=0,activePan=false
const sessions=new Map(), overlay=el('canvas')
const references=new Map()
function showReference(){
  const ref=references.get(doc)
  $('refTools').hidden=!ref
  if(!ref)return
  $('refAlpha').value=ref.alpha
  $('refV').value=ref.alpha+'%'
  ref.img.style.opacity=ref.on?ref.alpha/100:0
  icon($('refToggle'),ref.on?'eye':'off')
  surface.insertBefore(ref.img,overlay)
}
$('refOpen').onclick=()=>$('refFile').click()
$('refFile').onchange=async()=>{
  const file=$('refFile').files[0];if(!file)return
  const img=new Image(),url=URL.createObjectURL(file)
  try{
    if(!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error('支持 PNG、JPG、WebP')
    img.src=url;await img.decode()
    const key=unique(),next=clone(examples.blank),k=Math.min(1,4096/Math.max(img.naturalWidth,img.naturalHeight))
    next.name=file.name.replace(/\.[^.]+$/,'').slice(0,100)||'未命名'
    next.width=Math.max(1,Math.round(img.naturalWidth*k));next.height=Math.max(1,Math.round(img.naturalHeight*k))
    Object.assign(img.style,{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'})
    references.set(key,{img,on:true,alpha:38})
    openDoc(key,next);$('doc').add(new Option(next.name,key));$('doc').value=key
    setTool('pen');$('paint').value='#35314f';brushPreview()
    message('已新建空白画布 · 参考图仅用于对照')
  }catch(e){message(e.message)}
  finally{URL.revokeObjectURL(url);$('refFile').value=''}
}
$('refToggle').onclick=()=>{const ref=references.get(doc);ref.on=!ref.on;showReference()}
$('refAlpha').oninput=()=>{const ref=references.get(doc);ref.alpha=+$('refAlpha').value;ref.on=true;showReference()}
let undo=[],redo=[],startEdit,animation
const message=text=>{clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=text;timer=setTimeout(()=>$('notice').hidden=true,3200)}
const clone=structuredClone
const getLayer=()=>scene.layers.find(l=>l.id===selected)
const unique=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)
function history(){
  $('undo').disabled=undo.length===0;$('redo').disabled=redo.length===0
}
function remember(data=JSON.stringify(scene)){
  undo.push(data);if(undo.length>32)undo.shift();redo=[];history()
}
function restore(from,to){
  if(!from.length)return
  stop();to.push(JSON.stringify(scene));scene=JSON.parse(from.pop())
  if(!getLayer())selected=scene.layers.at(-1).id
  r.update(scene);frame=null;build();draw(scene.strokes.length)
}
$('undo').onclick=()=>restore(undo,redo)
$('redo').onclick=()=>restore(redo,undo)
function control(n,change){
  n.oninput=()=>{stop();startEdit??=JSON.stringify(scene);change();r.update(scene);draw(step)}
  n.onchange=()=>{if(startEdit){remember(startEdit);startEdit=null}}
}
let focusTimer,detailCanvas,detailArea
function clearDetail(){
  clearTimeout(focusTimer);detailCanvas?.remove();detailCanvas=null
}
function queueDetail(){
  clearDetail()

  if(playing||drag||zoom<=r.scale*1.15)return
  focusTimer=setTimeout(()=>{
    // Repaint the complete visible rectangle, including margins around the selected area.
    const left=-ox/zoom,right=(view.clientWidth-ox)/zoom
    const x=Math.max(0,Math.floor(flip?scene.width-right:left)-4)
    const y=Math.max(0,Math.floor(-oy/zoom)-4)
    const w=Math.min(scene.width,Math.ceil(flip?scene.width-left:right)+4)-x
    const h=Math.min(scene.height,Math.ceil((view.clientHeight-oy)/zoom)+4)-y
    if(w<1||h<1)return
    detailArea=[x,y,w,h]
    const k=Math.min(5,zoom*(devicePixelRatio||1),Math.sqrt(3000000/(w*h)))
    if(k<=r.scale)return
    const canvas=r.detail(detailArea,k,step)
    Object.assign(canvas.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
    surface.insertBefore(canvas,references.get(doc)?.img||overlay);detailCanvas=canvas
    $('status').textContent='局部重绘 · '+$('regions').value+'  '+canvas.width+' × '+canvas.height
  },240)
}
function place(){
  surface.style.width=scene.width+'px';surface.style.height=scene.height+'px'
  surface.style.transform='translate('+(ox+(flip?scene.width*zoom:0))+'px,'+oy+'px) scale('+(flip?-zoom:zoom)+','+zoom+')'
  surface.style.filter=gray?'grayscale(1)':'none'
  $('zoom').textContent=Math.round(zoom*100)+'%'
  queueDetail()
}
function fit(region){
  const [x,y,w,h]=region||[0,0,scene.width,scene.height]
  zoom=Math.max(.01,Math.min((view.clientWidth-42)/w,(view.clientHeight-34)/h))
  ox=view.clientWidth/2-(flip?scene.width-x-w/2:x+w/2)*zoom
  oy=view.clientHeight/2-(y+h/2)*zoom;place()
}
function scaleBy(by,x=view.clientWidth/2,y=view.clientHeight/2){
  const z=Math.min(16,Math.max(.015,zoom*by));ox=x-(x-ox)*z/zoom;oy=y-(y-oy)*z/zoom;zoom=z;place()
}
$('zoomIn').onclick=()=>scaleBy(1.25);$('zoomOut').onclick=()=>scaleBy(.8)
$('fit').onclick=()=>{$('regions').value='';fit()}
$('regions').onchange=()=>fit(scene.structure?.regions?.[$('regions').value])
$('gray').onclick=()=>{gray=!gray;$('gray').classList.toggle('active',gray);place()}
$('mirror').onclick=()=>{flip=!flip;ox=view.clientWidth-ox-zoom*scene.width;$('mirror').classList.toggle('active',flip);place()}
view.onwheel=e=>{e.preventDefault();const b=view.getBoundingClientRect();scaleBy(Math.exp(-e.deltaY*.0012),e.clientX-b.left,e.clientY-b.top)}
new ResizeObserver(()=>{if(scene)fit()}).observe(view)
function select(id){
  selected=id
  for(const o of rows)o.row.classList.toggle('selected',o.id===selected)
  if(frame)properties()
}
function properties(){
  const ix=scene.layers.findIndex(l=>l.id===selected),l=frame.layers[ix]
  if(!l)return
  $('mode').value=l.mode;$('opacity').value=Math.round(l.alpha*100);$('opacityV').textContent=$('opacity').value+'%'
  $('layerName').textContent=l.name;$('layerID').textContent=l.id
  $('markCount').textContent=r.model.byLayer[ix].length+' 笔'
  $('lock').classList.toggle('active',!!getLayer().lockAlpha)
  if($('clipTo').dataset.for!==selected){
    $('clipTo').replaceChildren(new Option('不剪贴',''))
    for(let j=ix-1;j>=0;j--){
      const base=scene.layers[j]
      $('clipTo').add(new Option('↳ '+base.name,base.id))
    }
    $('clipTo').dataset.for=selected
  }
  for(const key of ['hue','saturation','lightness','contrast']){
    const value=getLayer().adjust?.[key]||0
    $(key).value=value;$(key+'V').value=value+(key==='hue'?'°':'%')
  }
  $('clipTo').disabled=ix===0
  $('clipTo').value=getLayer().clipTo||''
}

const folders=new Map(),closed=new Set()
function groupHeader(name,list){
  const row=el('div','group'),eye=el('button','icon'),fold=el('button','folder')
  eye.title='整组显隐 · '+name
  fold.title='展开或收起 · '+name
  row.append(eye,fold);list.append(row)
  const members=scene.layers.filter(l=>l.group===name)
  const groupKey=doc+'|'+name
  const update=()=>{
    fold.textContent=(closed.has(groupKey)?'▸  ':'▾  ')+name+'   '+members.length
    for(const o of rows)if(scene.layers[o.j].group===name)o.row.hidden=closed.has(groupKey)
  }
  fold.onclick=()=>{if(closed.has(groupKey))closed.delete(groupKey);else closed.add(groupKey);update()}
  eye.onclick=()=>{
    stop(); remember()
    const any=frame.layers.some(l=>l.group===name&&l.show)
    const recover=members.some(l=>Object.hasOwn(l,'groupBefore'))
    for(const l of members){
      if(any){l.groupBefore=l.visible??null;l.visible=false}
      else if(recover){
        if(l.groupBefore==null)delete l.visible
        else l.visible=l.groupBefore
        delete l.groupBefore
      }else l.visible=true
    }
    r.update(scene);draw(step)
  }
  folders.set(name,{eye,update})
}
function goToMark(){
 const e=scene.strokes[step-1];if(!e)return
 const o=rows.find(o=>o.id===e.layer),name=scene.layers[o.j].group
 closed.delete(doc+'|'+name);folders.get(name).update();select(e.layer)
 o.row.scrollIntoView({block:'nearest'})
}
$('stepName').onclick=$('readout').onclick=goToMark
$('readout').title='定位到当前笔迹的图层'
function build(){
  folders.clear()
  delete $('clipTo').dataset.for
  $('count').textContent=scene.layers.length
  $('size').textContent=scene.width+' × '+scene.height+'   /   RGB'
  $('scrub').max=scene.strokes.length
  const list=$('layerlist');list.replaceChildren();rows=[]
  let group
  for(let j=scene.layers.length-1;j>=0;j--){
    const l=scene.layers[j]
    if(l.group!==group)groupHeader(group=l.group,list)
    const row=el('div','layer'),eye=el('button','icon'),thumb=el('canvas'),text=el('span','name',(l.clipTo?'↳ ':'')+l.name)
    thumb.width=90;thumb.height=64;thumb.style.width='45px';thumb.style.height='32px'
    eye.title='显隐 · '+l.name
    eye.onclick=event=>{event.stopPropagation();stop();remember();l.visible=!frame.layers[j].show;r.update(scene);draw(step)}
    row.onclick=()=>select(l.id);row.title=l.id;row.append(eye,thumb,text);list.append(row)
    rows.push({id:l.id,j,row,eye,thumb})
  }
  for(const f of folders.values())f.update()
  select(selected)
  $('regions').replaceChildren(new Option('局部检查',''))
  for(const key of Object.keys(scene.structure?.regions||{}))$('regions').add(new Option(key,key))
  const palette=Object.entries(scene.palette||{})
  $('swatches').replaceChildren()
  if(palette.length){
    $('palTitle').textContent='作品色板'
    $('hint').textContent='点色块调整作品配色，关联图层会同步更新。'
    for(const [key,val] of palette){
      const n=el('input');n.type='color';n.title=key;n.value='#'+val.replace('#','').slice(0,6)
      control(n,()=>scene.palette[key]=n.value.slice(1)+val.replace('#','').slice(6))
      $('swatches').append(n)
    }
  }else{
    $('palTitle').textContent='取样色'
    $('hint').textContent='点击取样色设为画笔前景色。'
    const colors=[...new Set(scene.strokes.map(e=>e.col).filter(c=>typeof c==='string'&&c.length===6))]
    for(let i=0;i<Math.min(15,colors.length);i++){
      const n=el('button'),c='#'+colors[Math.floor(i*colors.length/15)]
      n.style.background=c;n.title=c;n.onclick=()=>{$('paint').value=c;brushPreview()};$('swatches').append(n)
    }
  }
  $('lights').hidden=!scene.lights?.length;$('lightlist').replaceChildren()
  for(const l of scene.lights||[]){
    const n=el('input'),label=el('label','row',l.rim?'轮廓光':'主光'),v=el('output')
    n.type='range';n.value=l.strength*100;v.value=n.value+'%';label.append(v);$('lightlist').append(label,n)
    control(n,()=>{l.strength=n.value/100;v.value=n.value+'%'})
  }
  history()
}
function draw(n,partial=0){
  step=Math.max(0,Math.min(scene.strokes.length,n))
  frame=r.render(step,partial)
  $('scrub').value=step;$('readout').textContent=step+' / '+scene.strokes.length
  const evt=scene.strokes[step-1]
  $('stepName').textContent=evt?evt.k+'  ·  '+evt.id:'空白画布'
  for(const [name,f] of folders){
    const on=frame.layers.some(l=>l.group===name&&l.show)
    if(on!==f.on){icon(f.eye,on?'eye':'off');f.on=on}
  }
  const b=frame.dirty
  $('status').textContent=b?'重绘 '+frame.redrawn.length+' 层  ·  合成 '+(b[2]-b[0])+' × '+(b[3]-b[1]):'画面已缓存'
  for(const o of rows){
    const l=frame.layers[o.j]
    if(o.show!==l.show){icon(o.eye,l.show?'eye':'off');o.show=l.show;o.row.style.opacity=l.show?'1':'.5'}
    if(o.last===l.bitmap)continue
    o.last=l.bitmap
    const c=o.thumb.getContext('2d');c.clearRect(0,0,90,64)
    if(l.bitmap){
      const w=l.bitmap.width,h=l.bitmap.height,k=Math.min(88/w,62/h)
      c.drawImage(l.bitmap,(90-w*k)/2,(64-h*k)/2,w*k,h*k)
    }
  }
  properties()
  queueDetail()
}
function openDoc(key,data){
  const prior=sessions.get(key)
  const next=data||prior?.scene||clone(examples[key])
  const scale=Math.min(1,1250/Math.max(next.width,next.height))
  const renderer=new Renderer(next,scale)
  if(doc)sessions.set(doc,{scene,selected,undo,redo})
  stop();doc=key;scene=next;r=renderer;frame=null;startEdit=null
  undo=prior?.undo||[];redo=prior?.redo||[]
  selected=prior?.selected||scene.layers.at(-1).id
  overlay.width=r.w;overlay.height=r.h;surface.replaceChildren(r.flat,overlay)
  setMask(null);showReference();build();fit();draw(scene.strokes.length)
  $('doc').value=key
  if(key==='blank'){$('paint').value='#35314f';brushPreview();setTool('pen')}
}
$('doc').onchange=()=>openDoc($('doc').value)
$('open').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file)return
  try{
    if(file.size>15000000)throw Error('工程超过 15 MB，请使用命令行')
    const next=JSON.parse(await file.text()),id=unique()
    openDoc(id,next);$('doc').add(new Option(next.name,id));$('doc').value=id
  }catch(e){message('打开失败 · '+e.message)}
  $('file').value=''
}
function save(blob,ext){
  const a=el('a');a.href=URL.createObjectURL(blob);a.download=scene.name+ext;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('save').onclick=()=>save(new Blob([JSON.stringify(scene)],{type:'application/json'}),'.json')
$('png').onclick=()=>exportImage(false)
$('psd').onclick=()=>exportImage(true)
function exportImage(layered){
  stop()
  draw(step)
  const scale=Number($('ratio').value)
  try{
    const size=scene.width*scene.height*scale*scale
    const budget=r.boxes.reduce((sum,b)=>sum+(b?(b[2]-b[0])*(b[3]-b[1]):0),0)*(scale/r.scale)**2
    if(size>24000000||budget>155000000)throw Error('此倍率占用较大，请改用命令行导出')
    const out=new Renderer(scene,scale).render(step)
    if(layered){
      const documentFor=modules.get('./psd').documentFor
      const bytes=agPsd.writePsd(documentFor(out),{generateThumbnail:false})
      save(new Blob([bytes],{type:'image/vnd.adobe.photoshop'}),'.psd')
      return
    }
    out.canvas.toBlob(blob=>blob?save(blob,'.png'):message('当前浏览器无法编码此尺寸'))
  }catch(e){message(e.message)}
}
control($('opacity'),()=>getLayer().opacity=$('opacity').value/100)
for(const [key,name] of [['hue','色相'],['saturation','饱和度'],['lightness','明度'],['contrast','对比度']]){
  const label=el('label','row',name),v=el('output'),n=el('input')
  n.id=key;n.type='range';n.max=key==='hue'?180:100;n.min=-n.max;n.setAttribute('aria-label',name)
  v.id=key+'V';label.append(v);$('adjustList').append(label,n)
  control(n,()=>{(getLayer().adjust??={})[key]=+n.value})
}
$('resetColor').onclick=()=>{stop();remember();delete getLayer().adjust;r.update(scene);draw(step)}
$('lock').onclick=()=>{
  remember();getLayer().lockAlpha=!getLayer().lockAlpha;properties()
  message(getLayer().lockAlpha?'后续笔迹仅修改已有颜色':'透明区域已解锁')
}
$('clipTo').onchange=()=>{
  stop();remember()
  if($('clipTo').value)getLayer().clipTo=$('clipTo').value
  else delete getLayer().clipTo
  r.update(scene);build();draw(step)
}
$('mode').onchange=()=>{stop();remember();getLayer().mode=$('mode').value;r.update(scene);draw(step)}
$('add').onclick=()=>{
  stop();remember();const id='paint.'+unique().slice(0,8)
  scene.layers.push({id,group:'自由绘制',name:'画层 '+(scene.layers.length+1)})
  selected=id;r.update(scene);frame=null;build();draw(scene.strokes.length);$('layerlist').scrollTop=0;setTool('pen')
}
function stop(){cancelAnimationFrame(animation);playing=false;icon($('play'),'play')}
function seek(n){stop();draw(n)}
$('scrub').oninput=()=>seek(+$('scrub').value)
$('prev').onclick=()=>seek(step-1);$('next').onclick=()=>seek(step+1);$('end').onclick=()=>seek(scene.strokes.length)
$('play').onclick=()=>{
  if(playing){stop();draw(step);return}
  if(!scene.strokes.length)return
  clearDetail()
  if(step===scene.strokes.length)draw(0)
  currentTime=r.model.commands[step].start
  let last=performance.now();playing=true;icon($('play'),'pause')
  function tick(now){
    if(!playing)return
    currentTime+=Math.min(.25,(now-last)/1000)*parseFloat($('speed').value);last=now
    const es=r.model.commands
    let n=step;while(n<es.length&&es[n].end<=currentTime)n++
    if(n>=es.length){seek(n);return}
    draw(n,C.fraction(es[n],currentTime))
    animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick)
}
blends.forEach((id,j)=>$('mode').add(new Option(['正常','正片叠底','滤色','叠加','柔光'][j],id)))
/*TOOL_UI*/
function position(e){
  const b=view.getBoundingClientRect(), x=(e.clientX-b.left-ox)/zoom,y=(e.clientY-b.top-oy)/zoom
  return [flip?scene.width-x:x,y].map(v=>Math.round(v*10)/10)
}
view.onpointerdown=e=>{
  if(drag||e.button===2)return
  const [x,y]=position(e)
  if(space||tool==='pan'||e.button===1){
    drag={pan:true,x:e.clientX-ox,y:e.clientY-oy};view.setPointerCapture(e.pointerId);activePan=true;return
  }
  if(x<0||y<0||x>=scene.width||y>=scene.height)return
  if(tool==='pick'){
    const [a,b,w,h]=detailArea||[]
    const ref=references.get(doc)
    if(ref?.on&&ref.alpha){
      const sample=C.canvas(1,1),ctx=C.ctx(sample)
      ctx.drawImage(ref.img,-Math.floor(x),-Math.floor(y),scene.width,scene.height)
      const rgb=ctx.getImageData(0,0,1,1).data.slice(0,3)
      $('paint').value='#'+Array.from(rgb,v=>v.toString(16).padStart(2,'0')).join('')
      brushPreview();setTool('pen');return
    }
    const close=detailCanvas&&x>=a&&x<a+w&&y>=b&&y<b+h
    const pixel=close?C.ctx(detailCanvas).getImageData((x-a)*detailCanvas.width/w,(y-b)*detailCanvas.height/h,1,1).data:
      C.ctx(r.flat).getImageData(x*r.sx,y*r.sy,1,1).data
    $('paint').value='#'+Array.from(pixel.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('')
    brushPreview();setTool('pen');return
  }
  if(step!==scene.strokes.length||playing){message('先回到成稿再绘制');return}
  if(!frame.layers.find(l=>l.id===selected).show){message('请先显示选中的图层');return}
  view.setPointerCapture(e.pointerId)
  startMark(x,y,e)
}
view.onpointerup=e=>{if(drag&&!drag.pan&&e.pointerType!=='pen')view.onpointermove(e);finish(true);queueDetail()}
view.onpointercancel=()=>finish(false)
$('toolMenu').onclick=()=>$('left').classList.toggle('show')
$('layerMenu').onclick=()=>$('right').classList.toggle('show')
document.addEventListener('keydown',e=>{
  if($('library').open)return
  if(e.ctrlKey||e.metaKey){
    if(e.key.toLowerCase()==='d'&&maskPath){e.preventDefault();setMask(null);return}
    const action={z:e.shiftKey?'redo':'undo',y:'redo',s:'save'}[e.key.toLowerCase()]
    if(action){e.preventDefault();$(action).click()}return
  }
  if(e.key==='Escape'){finish(false);$('left').classList.remove('show');$('right').classList.remove('show')}
  if(e.target.matches('input,select'))return
  if(e.code==='Space'){e.preventDefault();if(!e.repeat){space=true;activePan=false}}
  if(e.key.toLowerCase()==='x')$('swap').click()
  const name={l:'lasso',b:'pen',i:'pick',h:'pan',e:'erase'}[e.key.toLowerCase()]
  if(name)setTool(name)
  if(e.key==='ArrowLeft')seek(step-1)
  if(e.key==='ArrowRight')seek(step+1)
})
window.onkeyup=e=>{if(e.code==='Space'&&space){space=false;if(!activePan)$('play').click()}}
window.onblur=()=>{space=false;finish(false)}
for(const [key,art] of Object.entries(examples))$('doc').add(new Option(art.name,key))
choose('ink',false);openDoc($('doc').value);setTool('pan');brushPreview()
