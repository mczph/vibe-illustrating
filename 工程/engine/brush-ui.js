// Shared by the picker and the active brush. Presets stay immutable.
function setTool(name){
  tool=name;view.style.cursor=name==='pan'?'grab':'crosshair'
  $('toolname').textContent={pen:'画笔',pan:'平移',erase:'橡皮',pick:'取色',lasso:'套索',box:'矩形',oval:'椭圆',line:'直线'}[name]
  $('areaTools').hidden=!shapeTools.includes(name)
  if(name==='erase'&&presets[$('preset').value].mode!=='destination-out')choose('eraser',false)
  if((name==='pen'||name==='line')&&presets[$('preset').value].mode==='destination-out')choose('ink',false)
  for(const b of document.querySelectorAll('[data-tool]'))b.classList.toggle('active',b.dataset.tool===name)
}
document.querySelectorAll('[data-tool]').forEach(n=>n.onclick=()=>setTool(n.dataset.tool))
const params=[
  ['stability','防抖',0,100,35],['flow','流量',1,100,100],['spacing','间距',1,350,12],
  ['aspect','笔尖扁圆',4,100,100],['grain','颗粒',0,100,0],['scatter','散布',0,400,0],
  ['sizeJitter','大小变化',0,95,0],['spin','角度变化',0,100,0],['mix','混色量',0,100,0]
]
let overrides={}
for(const [id,label,min,max,initial] of params){
  const row=el('label','row',label),v=el('output'),n=el('input')
  n.id=id;n.type='range';n.min=min;n.max=max;n.value=initial;n.setAttribute('aria-label',label)
  v.id=id+'V';row.append(v);$('params').append(row,n)
  n.oninput=()=>{if(id!=='stability')overrides[id]=n.value/100;brushPreview()}
}
function choose(id,switchTool=true){
  $('preset').value=id;overrides={}
  const b={hardness:1,...presets[id]}
  $('diam').value=catalog[id].size
  $('hard').value=100*(Array.isArray(b.hardness)?b.hardness[0]:b.hardness)
  for(const [key,,,,initial] of params)if(key!=='stability'){
    const value=b[key]
    $(key).value=value==null?initial:Math.round(100*(Array.isArray(value)?value[0]:value))
  }
  brushPreview()
  if(switchTool)setTool(b.mode==='destination-out'?'erase':'pen')
}
function sampleTip(canvas,id,w,ink,props={},amount=1){
  const c=canvas.getContext('2d')
  c.clearRect(0,0,360,86)
  const b=presets[id]
  if(b.mode==='destination-out'||b.carry){
    c.fillStyle=b.carry?'#d98288':'#8591ab'
    c.fillRect(0,0,b.carry?120:360,86)
  }
  const e=C.init({events:[{id:'preview.'+id,d:'M24 55 C112 -23 211 111 335 28',
    w:Math.min(w,56),col:ink,a:1}]}).events[0]
  e.brush={pressure:1,hardness:1,angle:0,jitter:0,grain:0,spacing:.12,aspect:1,mode:'source-over',follow:true,...b,...props}
  paint(c,e,1)
  canvas.style.opacity=amount
}
function brushPreview(){
  const id=$('preset').value
  $('hex').textContent=$('paint').value.toUpperCase()
  $('brushNote').textContent=catalog[id].usage
  for(const k of ['diam','amount','hard','expand','feather',...params.map(p=>p[0])])
    $(k+'V').value=$(k).value+(['diam','expand','feather'].includes(k)?' px':'%')
  sampleTip($('dab'),id,+$('diam').value,$('paint').value.slice(1),overrides,$('amount').value/100)
}
$('preset').onchange=()=>choose($('preset').value)
$('resetBrush').onclick=()=>choose($('preset').value)
$('swap').onclick=()=>{const tmp=$('paint').value;$('paint').value=$('paint2').value;$('paint2').value=tmp;brushPreview()}
for(const id of ['paint','amount','diam','hard','expand','feather'])$(id).oninput=()=>{
  if(id==='hard')overrides.hardness=$('hard').value/100
  brushPreview()
}
function brushCards(group=-1){
  $('cards').replaceChildren()
  Array.from($('filters').children).forEach((n,i)=>n.classList.toggle('active',i===group+1))
  collection.forEach(([,entries],ix)=>{
    if(group!==-1&&group!==ix)return
    for(const [id,name,usage,size] of entries){
      const btn=el('button'),label=el('div','row'),can=el('canvas')
      can.width=360;can.height=86
      btn.dataset.preset=id
      label.append(el('b','grow',name),el('span','mono',id))
      btn.append(label,can,el('small','',usage))
      btn.classList.toggle('active',id===$('preset').value)
      btn.onclick=()=>{choose(id);$('library').close()}
      $('cards').append(btn)
      sampleTip(can,id,Math.min(40,Math.max(10,size)),['ffe7c5','ffb3a9','b9caff','96edda'][ix])
    }
  })
  $('library').scrollTop=0
}
;['全部',...collection.map(v=>v[0])].forEach((name,i)=>{
  const b=el('button','',name);b.onclick=()=>brushCards(i-1);$('filters').append(b)
})
$('brushMenu').onclick=()=>{brushCards();$('library').showModal()}
$('closeLibrary').onclick=()=>$('library').close()
$('saveBrush').onclick=()=>{
  const brush={format:'code-art/brush-1',preset:$('preset').value,overrides,diam:+$('diam').value,amount:+$('amount').value,stability:+$('stability').value}
  save(new Blob([JSON.stringify(brush,null,2)],{type:'application/json'}),'.'+brush.preset+'.brush.json')
}
$('loadBrush').onclick=()=>$('brushFile').click()
$('brushFile').onchange=async()=>{
  const f=$('brushFile').files[0];if(!f)return
  try{
    const b=JSON.parse(await f.text())
    if(b.format!=='code-art/brush-1'||!Object.hasOwn(presets,b.preset)||![b.diam,b.amount,b.stability].every(Number.isFinite))throw Error()
    const next={}
    for(const [k,v] of Object.entries(b.overrides)){
      const spec=k==='hardness'?['','',0,100]:params.find(x=>x[0]===k)
      if(!spec||!Number.isFinite(v)||v*100<spec[2]-.01||v*100>spec[3]+.01)throw Error()
      next[k]=v
    }
    choose(b.preset)
    for(const k of ['diam','amount','stability'])$(k).value=b[k]
    overrides=next
    for(const [k,v] of Object.entries(next))$(k==='hardness'?'hard':k).value=v*100
    brushPreview();message('已载入 '+catalog[b.preset].name)
  }catch{message('需要有效的 Code Art 笔刷 JSON')}
  finally{$('brushFile').value=''}
}
const outline=el('canvas','selection')
function setMask(d){
  maskPath=d;$('selectionTools').hidden=!d;outline.remove()
  if(!d)return
  outline.width=r.w;outline.height=r.h
  const c=C.ctx(outline);c.setTransform(r.sx,0,0,r.sy,0,0);c.lineWidth=1.5/r.sx
  const path=new C.P(d)
  c.strokeStyle='#243042';c.stroke(path);c.setLineDash([5/r.sx,5/r.sx]);c.strokeStyle='#fff';c.stroke(path)
  surface.append(outline)
}
$('clearMask').onclick=()=>setMask(null)
function shape(points,name){
  const [x,y]=points[0],[X,Y]=points.at(-1)
  if(name==='lasso')return tools.path(points,+$('stability').value/100,true)
  if(name==='oval')return tools.ellipse((x+X)/2,(y+Y)/2,Math.abs(X-x)/2,Math.abs(Y-y)/2)
  return tools.path([[x,y],[X,y],[X,Y],[x,Y]],0,true)
}
function addPoint(point,e){
  if(e.pointerType==='pen'&&$('pressure').checked)point.push(e.pressure)
  return point
}
function startMark(x,y,e){
  const preset=$('preset').value
  if(getLayer().lockAlpha&&presets[preset].mode==='destination-out'&&!shapeTools.includes(tool)){
    message('请先解除锁透明，再擦除');return
  }
  drag={points:[addPoint([x,y],e)],preset,tool}
}
view.onpointermove=e=>{
  if(!drag)return
  if(drag.pan){ox=e.clientX-drag.x;oy=e.clientY-drag.y;place();return}
  const p=addPoint(position(e),e),q=drag.points.at(-1)
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<.7||drag.points.length>=2000)return
  drag.points.push(p)
  const c=C.ctx(overlay)
  c.setTransform(r.sx,0,0,r.sy,0,0);c.lineCap='round';c.lineWidth=+$('diam').value
  c.strokeStyle=drag.tool==='erase'?'#aaaaaa':$('paint').value;c.globalAlpha=.55
  if(shapeTools.includes(drag.tool)||drag.tool==='line'){
    c.clearRect(0,0,scene.width,scene.height)
    if(drag.tool!=='line'){
      const path=new C.P(shape(drag.points,drag.tool));c.fillStyle=$('paint').value;c.fill(path)
      c.lineWidth=1/zoom;c.strokeStyle='#a4ffe9';c.stroke(path);return
    }
  }
  const u=drag.tool==='line'?drag.points[0]:q
  c.beginPath();c.moveTo(u[0],u[1]);c.lineTo(p[0],p[1]);c.stroke()
}
function finish(commit){
  const state=drag;drag=null;overlay.width=r.w
  if(!commit||!state||state.pan)return
  const {points,tool:name,preset}=state,stability=+$('stability').value/100
  const area=shapeTools.includes(name)
  if(area&&points.length<(name==='lasso'?3:2))return
  if(['box','oval'].includes(name)&&(points[0][0]===points.at(-1)[0]||points[0][1]===points.at(-1)[1]))return
  if(area&&$('fillStyle').value==='mask'){setMask(shape(points,name));setTool('pen');return}
  const base={layer:selected,col:$('paint').value.slice(1),opacity:$('amount').value/100,lockAlpha:!!getLayer().lockAlpha}
  if(maskPath)base.clip=maskPath
  function make(pts){
    const id='mark.'+unique()
    if(!area){
      const sample=name==='line'?[pts[0],pts.at(-1)]:pts
      return tools.stroke({...base,id,preset,points:sample,stability,w:+$('diam').value,brush:{...overrides}})
    }
    const xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]),x=Math.min(...xs),X=Math.max(...xs),y=Math.min(...ys),Y=Math.max(...ys)
    const pair=[base.col,$('paint2').value.slice(1)]
    const gradient={vertical:[x,y,x,Y],horizontal:[x,y,X,y],radial:[(x+X)/2,(y+Y)/2,Math.max(1,X-x,Y-y)/2,null]}[$('fillStyle').value]
    return tools.fill({...base,id,d:shape(pts,name),col:gradient?[...gradient,...pair]:base.col,
      expand:+$('expand').value,feather:+$('feather').value})
  }
  const marks=[make(points)]
  if($('symmetry').checked)marks.push(make(points.map(([x,...rest])=>[scene.width-x,...rest])))
  const next={...scene,strokes:scene.strokes.concat(marks)}
  try{r.update(next)}catch(err){message(err.message);return}
  remember();scene=next;draw(scene.strokes.length)
}
