// Distance-sampled dabs. The random stream belongs to one stroke, never to the frame.
const C = require('../core')
const tips=require('./tips')
const {extra}=require('./library')
const presets = {
  pencil: { hardness:.65, flow:.3, grain:.42, jitter:.12, spacing:.15 },
  ink:    { hardness:.98, flow:.93, pressure:[.08,.8,1,.7,.02] },
  flat:   { hardness:1, flow:1, spacing:.08 },
  skin:   { hardness:.1, flow:.16, pressure:[.3,1,1,.4] },
  air:    { hardness:0, flow:.11 },
  silk:   { hardness:[.32,.86,.38,.12], flow:.33, aspect:.56, pressure:[.05,1,.8,.02] },
  hair:   { hardness:[.8,.95,.4], flow:.72, pressure:[.08,.92,1,.55,.01] },
  dry:    { hardness:.84, flow:.42, grain:.8, jitter:.24, spacing:.21, aspect:.38 },
  blend:  { hardness:.23, flow:.19, mix:.68 },
  glow:   { hardness:0, flow:.18, mode:'screen' },
  eraser: { hardness:.63, flow:.9, mode:'destination-out' },
  ...extra
}
function sample(v,t){
  if(!Array.isArray(v)) return v
  const u=t*(v.length-1), i=Math.floor(u)
  return v[i]+((v[i+1]??v[i])-v[i])*(u-i)
}
function seedFor(id){
  let n=2166136261
  for(const c of id) n=Math.imul(n^c.charCodeAt(0),16777619)
  return n>>>0
}
function paint(ctx,e,progress){
  const b=e.brush, path=e.pts, length=e.len
  if(progress<=0 || !e.a) return
  let seed=b.seed??seedFor(e.id)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  ctx.save()
  if(e.clip) ctx.clip(new C.P(e.clip))
  ctx.globalCompositeOperation=e.lockAlpha?'source-atop':b.mode
  const base=e.col.match(/../g).map(v=>parseInt(v,16))
  let i=1, carried=base, lastPick=-Infinity, wet=!b.carry
  for(let s=0;s<=length*progress;){
    while(i<path.length-1 && path[i][2]<s) i++
    const [u,v,start]=path[i-1], [x,y,end]=path[i]||path[0]
    const t=length?s/length:0, p=(s-start)/(end-start||1)
    const force=e.force?sample(e.force,t):1
    const radius=Math.max(.025,e.w*.5*sample(b.pressure,t)*force)
    const r=b.sizeJitter?radius*(1-random()*b.sizeJitter):radius
    const spread=radius*(b.jitter+(b.scatter||0))
    const X=u+(x-u)*p+(random()-.5)*spread
    const Y=v+(y-v)*p+(random()-.5)*spread
    const h=sample(b.hardness,t)
    if(b.mix && s-lastPick>=Math.max(1,r*.45)){
      const m=ctx.getTransform()
      const px=ctx.getImageData(Math.floor(m.a*X+m.e),Math.floor(m.d*Y+m.f),1,1).data
      if(b.carry){
        // First pigmented contact loads the brush. Empty canvas does not add foreground colour.
        if(px[3]){
          const weight=wet?(1-b.carry)*px[3]/255:1
          carried=carried.map((a,j)=>Math.round(a+(px[j]-a)*weight))
          wet=true
        }
      }else carried=base.map((a,j)=>Math.round(a+(px[j]-a)*b.mix*px[3]/255))
      lastPick=s
    }
    ctx.save()
    ctx.translate(X,Y)
    ctx.rotate(b.angle+(b.follow?Math.atan2(y-v,x-u):0)+(b.spin?(random()-.5)*2*Math.PI*b.spin:0))
    ctx.scale(r,r*b.aspect)
    const value=b.tone?1+b.tone*(random()*2-1):1
    const rgb=(b.tone?carried.map(x=>Math.min(255,Math.round(x*value))):carried).join(',')
    ctx.globalAlpha=wet?e.a*sample(b.flow,t)*(1-b.grain*random()):0
    if(h>=.999) ctx.fillStyle='rgb('+rgb+')'
    else {
      const g=ctx.createRadialGradient(0,0,h,0,0,1)
      for(const [stop,a] of [[0,1],[.32,.66],[.75,.12],[1,0]])
        g.addColorStop(stop,'rgba('+rgb+','+a+')')
      ctx.fillStyle=g
    }
    ctx.beginPath()
    tips[b.tip||"round"](ctx,random)
    ctx.fill()
    ctx.restore()
    s+=Math.max(.25,2*radius*b.spacing)
  }
  ctx.restore()
}
module.exports={presets,sample,paint,seedFor}
