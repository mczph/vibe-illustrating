const C=require('../core')
const {paint}=require('./brushes')
const {compile,check}=require('./scene')
function union(a,b){
  if(!a||!b)return a||b
  return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]
}
function bounds(e,sx,sy,W,H,dx=0,dy=0){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  const extend=(x,y,rx=0,ry=rx)=>{
    left=Math.min(left,x-rx);top=Math.min(top,y-ry)
    right=Math.max(right,x+rx);bottom=Math.max(bottom,y+ry)
  }
  if(e.dot)extend(...e.dot)
  else if(e.dots) for(const [x,y,r] of e.dots)extend(x,y,r)
  else {
    const coords=e.d.match(/-?\d*\.?\d+/g).map(Number)
    for(let i=0;i<coords.length;i+=2)extend(coords[i],coords[i+1])
  }
  const margin=(e.expand||0)+(e.blur||0)*5+(e.w||0)*Math.max(1+(e.brush?.scatter||0)/2,...(e.press||[]))
  const b=[Math.max(0,Math.floor((left-margin)*sx+dx)-3),Math.max(0,Math.floor((top-margin)*sy+dy)-3),
    Math.min(W,Math.ceil((right+margin)*sx+dx)+3),Math.min(H,Math.ceil((bottom+margin)*sy+dy)+3)]
  return b[2]>b[0]&&b[3]>b[1]?b:null
}
function applyCommand(c,e,t){
  if(t<=0||e.opacity===0||(e.k==='选区'&&t<.81))return
  if(e.lockAlpha&&(e.k==='擦除'||e.brush?.mode==='destination-out'))return
  // Isolate the stroke before applying overall opacity. Flow still accumulates inside it.
  const isolate=(e.opacity??1)<1||e.expand>0
  if(isolate){
    const target=c.canvas, m=c.getTransform(), b=e.brush
    const box=bounds(e,m.a,m.d,target.width,target.height,m.e,m.f)
    if(!box)return
    const [x,y,right,bottom]=box
    const stage=C.canvas(right-x,bottom-y), ink=C.ctx(stage)
    const readsBack=!!b?.mix
    if(readsBack)ink.drawImage(target,-x,-y)
    ink.setTransform(m.a,0,0,m.d,m.e-x,m.f-y)
    const alpha=(e.opacity??1)*(e.expand?e.a:1)
    const pass={...e,lockAlpha:readsBack&&e.lockAlpha,a:e.expand?1:e.a}
    if(b&&!readsBack)pass.brush={...b,mode:'source-over'}
    if(e.k==='擦除')pass.k='画笔'
    drawDirect(ink,pass,t)
    c.save();c.setTransform(1,0,0,1,0,0)
    c.globalCompositeOperation=readsBack?'source-over':e.lockAlpha?'source-atop':e.k==='擦除'?'destination-out':b?.mode||'source-over'
    if(readsBack){
      // The working bitmap already contains the old paint. Crossfade premultiplied values.
      c.globalCompositeOperation='destination-out';c.globalAlpha=alpha;c.fillStyle='#000';c.fillRect(x,y,stage.width,stage.height)
      c.globalCompositeOperation='lighter'
    }
    c.globalAlpha=alpha;c.drawImage(stage,x,y);c.restore()
    stage.width=1
    return
  }
  drawDirect(c,e,t)
}
// Fixed, coordinate-addressable paper. Generates only a fresh translucent
// pigment field. No readback from the painting and no external resources.
function paper(c,e){
  const m=c.getTransform(),w=c.canvas.width,h=c.canvas.height
  const grain=C.canvas(w,h),gc=C.ctx(grain),px=gc.createImageData(w,h),p=px.data
  const seed=e.paper.seed|0,gain=Math.min(18,Math.max(0,+e.paper.strength||0))
  const noise=(x,y)=>{
    let n=Math.imul(x+seed,0x65d200ce)^Math.imul(y-seed,0x9e3779b1)
    n=Math.imul(n^(n>>>16),0x85ebca6b)
    return ((n^(n>>>13))&65535)/32768-1
  }
  for(let y=0,k=0;y<h;y++){
    const Y=Math.floor((y-m.f+.5)*2/m.d)
    for(let x=0;x<w;x++,k+=4){
      const X=Math.floor((x-m.e+.5)*2/m.a)
      const v=noise(X,Y)*.74+noise(X>>1,Y>>1)*.52+noise(X>>2,Y>>2)*.17
      const warm=noise(X+43,Y-215)
      p[k]=v>0?255:49+warm*32
      p[k+1]=v>0?248:38
      p[k+2]=v>0?234-warm*18:54-warm*25
      p[k+3]=Math.round(gain*Math.abs(v))
    }
  }
  gc.putImageData(px,0,0)
  c.save()
  if(e.clip)c.clip(new C.P(e.clip))
  if(e.lockAlpha)c.globalCompositeOperation='source-atop'
  c.clip(new C.P(e.d));c.globalAlpha=e.a
  c.setTransform(1,0,0,1,0,0);c.drawImage(grain,0,0);c.restore()
  grain.width=1
}
function drawDirect(c,e,t){
  if(e.paper && e.k==='选区'){paper(c,e);return}
  if(e.k==='笔触'){paint(c,e,t);return}
  c.save()
  if(e.lockAlpha)c.globalCompositeOperation='source-atop'
  if(e.expand&&t>=.81){
    // Expand first under the fill; the width is measured on each side of the boundary.
    c.save()
    if(e.clip)c.clip(new C.P(e.clip))
    if(e.blur)c.filter='blur('+e.blur*c.getTransform().a+'px)'
    c.strokeStyle=C.gradient(c,e.col);c.lineWidth=e.expand*2;c.lineJoin='round'
    c.globalAlpha=e.a;c.stroke(new C.P(e.d));c.restore()
  }
  C.draw(c,e,t)
  c.restore()
}
function maskBitmap(bitmap,x,y,source){
  const c=C.ctx(bitmap)
  c.save();c.setTransform(1,0,0,1,0,0)
  if(!source?.bitmap)c.clearRect(0,0,bitmap.width,bitmap.height)
  else{
    c.globalCompositeOperation='destination-in'
    c.drawImage(source.bitmap,source.box[0]-x,source.box[1]-y)
  }
  c.restore()
}
class Renderer {
  constructor(scene,scale=1,options={}){
    this.scale=scale
    this.full=!!options.fullLayers
    this.cache=new Map()
    this.update(scene)
  }
  update(scene){
    const model=compile(scene)
    const w=Math.round(scene.width*this.scale),h=Math.round(scene.height*this.scale)
    check(w>0&&h>0&&w*h<=80000000&&w<=16384&&h<=16384,'输出画幅超出限制')
    if(this.design!==scene.width+'x'+scene.height){
      this.design=scene.width+'x'+scene.height
      this.w=w;this.h=h;this.sx=w/scene.width;this.sy=h/scene.height
      this.flat=C.canvas(w,h);this.cache.clear();this.layout=null
    }
    const layout=JSON.stringify([model.background,model.layers.map(l=>l.id)])
    if(this.layout!==layout)this.reset=true
    this.layout=layout
    this.scene=scene;this.model=model
    this.boxes=model.byLayer.map(list=>list.reduce((r,i)=>union(r,bounds(model.commands[i],this.sx,this.sy,w,h)),null))
    return this
  }
  // Render an inspection crop at a new scale directly from paths, with a blur guard band.
  detail(region,scale=2,count=this.model.commands.length){
    const [x,y,w,h]=region
    check(region.length===4&&region.every(Number.isFinite)&&x>=0&&y>=0&&w>0&&h>0&&
      x+w<=this.scene.width&&y+h<=this.scene.height,'检查范围越界')
    const W=Math.round(w*scale),H=Math.round(h*scale)
    check(Number.isInteger(count)&&count>=0&&count<=this.model.commands.length&&
      Number.isFinite(scale)&&scale>0&&W>0&&H>0&&W*H<=16000000,'检查尺寸或进度错误')
    const out=C.canvas(W,H), c=C.ctx(out), sx=W/w,sy=H/h
    const {commands,background,layers,byLayer}=this.model
    if(background){c.fillStyle='#'+background;c.fillRect(0,0,W,H)}
    const states=layers.map(()=>({show:true,alpha:1}))
    for(let i=0;i<count;i++){
      const e=commands[i],st=states[e.l]
      if(e.show!=null)st.show=e.show
      if(e.alpha!=null)st.alpha=e.alpha
    }
    const keep=new Set(layers.map(l=>l.clipTo).filter(Boolean)),sources=new Map()
    for(const [j,l] of layers.entries()){
      const visible=(l.visible??states[j].show)&&(!l.clipTo||sources.get(l.clipTo)?.show)
      if(!visible&&!keep.has(l.id))continue
      const box=this.boxes[j]
      if(!box||box[2]<x*this.sx||box[0]>(x+w)*this.sx||box[3]<y*this.sy||box[1]>(y+h)*this.sy)continue
      const list=byLayer[j].filter(i=>i<count)
      if(!list.length)continue
      const pad=Math.min(512,Math.ceil(list.reduce((v,i)=>Math.max(v,commands[i].blur||0),0)*4*sx)+2)
      const bitmap=C.canvas(W+2*pad,H+2*pad),b=C.ctx(bitmap)
      b.setTransform(sx,0,0,sy,pad-x*sx,pad-y*sy)
      for(const i of list)applyCommand(b,commands[i],1)
      if(l.clipTo)maskBitmap(bitmap,-pad,-pad,sources.get(l.clipTo))
      if(visible){
        c.globalAlpha=l.opacity??states[j].alpha
        c.globalCompositeOperation=l.mode||'source-over'
        c.drawImage(bitmap,-pad,-pad)
      }
      if(keep.has(l.id))sources.set(l.id,{bitmap,box:[-pad,-pad],show:visible})
      else bitmap.width=1
    }
    return out
  }
  at(seconds){
    const es=this.model.commands
    let lo=0,hi=es.length
    while(lo<hi){const mid=(lo+hi)>>1;if(es[mid].end<=seconds)lo=mid+1;else hi=mid}
    return this.render(lo,lo<es.length?C.fraction(es[lo],seconds):0)
  }
  render(count=this.model.commands.length,partial=0){
    const {layers,keys,commands,byLayer,background}=this.model
    check(Number.isInteger(count)&&count>=0&&count<=commands.length&&partial>=0&&partial<=1,'进度越界')
    const states=layers.map(l=>({show:true,alpha:1}))
    for(let i=0;i<count;i++){
      const e=commands[i],state=states[e.l]
      if(e.show!=null)state.show=e.show
      if(e.alpha!=null)state.alpha=e.alpha
    }
    const frame=[0,0,this.w,this.h], next=new Map(),redrawn=[]
    let dirty=this.reset?frame:null
    const rendered=layers.map((l,j)=>{
      const source=next.get(l.clipTo)
      const show=(l.visible??states[j].show)&&(!source||source.show), alpha=l.opacity??states[j].alpha
      const mode=l.mode||'source-over'
      const list=byLayer[j].filter(i=>i<count||(i===count&&partial>0))
      const box=this.full?frame:this.boxes[j]
      const old=this.cache.get(l.id)
      const key=list.map(i=>keys[i]).join('\n')+(list.at(-1)===count?'@'+partial:'')
      const changed=!old||old.clipTo!==l.clipTo||old.sourceBitmap!==source?.bitmap||old.key!==key||String(old.box)!==String(box)
      let bitmap=old?.bitmap
      if(changed){
        bitmap=null
        if(box&&list.length){
          const [x,y,r,b]=box
          bitmap=C.canvas(r-x,b-y)
          const c=C.ctx(bitmap)
          c.setTransform(this.sx,0,0,this.sy,-x,-y)
          for(const i of list){
            const e=commands[i],t=i===count?partial:1
            applyCommand(c,e,t)
          }
          if(l.clipTo)maskBitmap(bitmap,x,y,source)
          redrawn.push(l.id)
        }
      }
      if(changed||old.show!==show||old.alpha!==alpha||old.mode!==mode)
        dirty=union(dirty,union(old?.box,box))
      const rendered={...l,key,bitmap,box,show,alpha,mode,sourceBitmap:source?.bitmap}
      next.set(l.id,rendered)
      return rendered
    })
    if(dirty){
      // Compositing must include clean layers above and below every changed pixel.
      const [x,y,r,b]=dirty,c=C.ctx(this.flat)
      c.save();c.beginPath();c.rect(x,y,r-x,b-y);c.clip()
      c.clearRect(x,y,r-x,b-y)
      if(background){c.fillStyle='#'+background;c.fillRect(x,y,r-x,b-y)}
      for(const l of rendered){
        if(!l.show||!l.bitmap||l.alpha===0)continue
        const [a,d,u,v]=l.box
        if(a>=r||u<=x||d>=b||v<=y)continue
        c.globalAlpha=l.alpha;c.globalCompositeOperation=l.mode
        c.drawImage(l.bitmap,a,d)
      }
      c.restore()
    }
    this.cache=next;this.reset=false
    return {canvas:this.flat,layers:rendered,redrawn,dirty,count,background}
  }
}
module.exports={Renderer}
