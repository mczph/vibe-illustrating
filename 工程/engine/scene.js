const C=require('../core')
const tips=require('./tips')
const {adjustColor}=require('./color')
const {presets}=require('./brushes')
const kinds=['画笔','笔触','擦除','选区','点彩','柔光','散布','显隐','图层浓度','观察','吸管']
const blends=['source-over','multiply','screen','overlay','soft-light']
const own=(object,key)=>object && Object.hasOwn(object,key)
function check(ok,message){ if(!ok) throw Error(message) }
function unit(v){return Number.isFinite(v)&&v>=0&&v<=1}
function vector(v,n){return Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)}
function tag(id){return typeof id==='string' && id.length>0 && id.length<=160}
function path(d,id){
  // core.points accepts explicit absolute M/L/Q/C/Z only. Reject malformed paths before flattening.
  check(typeof d==='string' && d.length<100000 && /^M/.test(d),id+' 路径必须以 M 开头')
  const tokens=d.match(/[MLQCZ]|-?(?:\d+\.?\d*|\.\d+)/g)||[]
  check(tokens.join('')===d.replace(/\s/g,''),id+' 请使用绝对 M L Q C Z，坐标用空格分隔')
  let i=0, distance=0, x=0,y=0
  while(i<tokens.length){
    const op=tokens[i++], n={M:1,L:1,Q:2,C:3,Z:0}[op]
    check(n!=null && (op!=='M'||i===1),id+' 每条路径只允许一个 M，且每段都需写命令')
    for(let j=0;j<n;j++){
      const a=Number(tokens[i++]), b=Number(tokens[i++])
      check(Math.max(Math.abs(a),Math.abs(b))<=65536,id+' 路径坐标无效')
      distance+=Math.hypot(a-x,b-y); x=a;y=b
    }
  }
  check(distance<500000,id+' 路径太长，请拆分')
  return d
}
function color(scene,value){
  if(typeof value==='string' && value.startsWith('$')){
    const key=value.slice(1)
    check(own(scene.palette,key),'未定义色板 '+value)
    value=scene.palette[key]
  }
  check(typeof value==='string' && /^#?[\da-f]{6}([\da-f]{2})?$/i.test(value),'无效颜色 '+value)
  return value.replace(/^#/,'')
}
// Stylised diffuse and edge lighting. Normals and directions live in design coordinates.
function shade(scene,value,normal,material){
  const base=color(scene,value)
  if(!normal) return base
  const rgb=base.slice(0,6).match(/../g).map(c=>parseInt(c,16))
  check(vector(normal,2)&&Math.hypot(...normal)>0,'法线必须非零')
  const response={skin:.7,hair:1.15,fabric:.84,metal:1.4,matte:.55}[material]??1
  for(const light of scene.lights||[]){
    const d=light.direction
    check(vector(d,2)&&Math.hypot(...d)>0&&unit(light.strength),'光源参数错误')
    const w=C.clamp((d[0]*normal[0]+d[1]*normal[1])/(Math.hypot(...d)*Math.hypot(...normal)))
    const tint=color(scene,light.color).match(/../g)
    const a=C.clamp(light.strength*response*(light.rim?w**5:w))
    for(let i=0;i<3;i++)rgb[i]+=(parseInt(tint[i],16)-rgb[i])*a
  }
  return rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')+base.slice(6)
}
function compile(scene){
  check(scene.format==='code-art/1'&&tag(scene.name),'请选择 code-art/1 工程')
  for(const n of [scene.width,scene.height])check(Number.isInteger(n)&&n>0&&n<=16384,'无效画幅')
  check(Array.isArray(scene.layers)&&scene.layers.length&&Array.isArray(scene.strokes),'缺少图层或笔迹')
  for(const value of Object.values(scene.palette||{}))color({},value)
  for(const [name,rect] of Object.entries(scene.structure?.regions||{}))
    check(vector(rect,4)&&rect[0]>=0&&rect[1]>=0&&rect[2]>0&&rect[3]>0&&rect[0]+rect[2]<=scene.width&&rect[1]+rect[3]<=scene.height,'局部草图范围无效 '+name)
  const ids=new Map(), marks=new Set(), masks=new Map(), groups=new Set()
  let previous
  const layers=scene.layers.map((l,i)=>{
    check(tag(l.id)&&!ids.has(l.id)&&tag(l.name)&&tag(l.group),'图层缺少名称或 ID 重复 '+l.id)
    if(l.group!==previous){
      check(!groups.has(l.group),'同组图层必须连续排列 '+l.group)
      groups.add(previous=l.group)
    }
    check(blends.includes(l.mode??'source-over')&&unit(l.opacity??1),'图层混合参数错误 '+l.id)
    if(l.clipTo!=null)check(ids.has(l.clipTo),'剪贴目标必须在当前层下方 '+l.id)
    for(const [key,value] of Object.entries(l.adjust||{}))
      check(['hue','saturation','lightness','contrast'].includes(key)&&Number.isFinite(value)&&Math.abs(value)<=(key==='hue'?180:100),'调色参数错误 '+l.id)
    ids.set(l.id,i)
    return {...l}
  })
  for(const [front,back] of scene.structure?.above||[])
    check(ids.get(front)>ids.get(back),'遮挡顺序错误 '+front+' 应位于 '+back+' 上方')
  function resolve(s,id){
    if(typeof s==='string'&&s.startsWith('@')){
      if(!masks.has(s))masks.set(s,path(scene.paths?.[s.slice(1)],id+' '+s))
      return masks.get(s)
    }
    return path(s,id)
  }
  const commands=scene.strokes.map(o=>{
    const id=o.id, l=ids.get(o.layer)
    check(tag(id)&&!marks.has(id)&&l!=null,'笔迹 ID 重复或图层不存在 '+id)
    marks.add(id)
    const e={...o,l,k:o.k||'笔触',a:o.a??1}
    check(kinds.includes(e.k)&&unit(e.a)&&unit(e.alpha??1)&&Number.isFinite(e.blur??0)&&(e.blur??0)>=0&&(e.blur??0)<=500,id+' 笔迹参数错误')
    if(e.k==='显隐'){check(!e.d&&typeof e.show==='boolean',id);return e}
    if(e.k==='图层浓度'){check(!e.d&&unit(e.alpha),id);return e}
    if(['观察','吸管'].includes(e.k)){check(!e.d,id+' 观察和取色不能包含笔迹');return e}
    if(e.clip)e.clip=resolve(e.clip,id)
    if(e.dot){
      check(vector(e.dot,4)&&e.dot[2]>0&&e.dot[3]>0,id+' 点彩参数错误')
      if(!e.d)e.d='M'+e.dot[0]+' '+e.dot[1]
    }
    if(['点彩','柔光'].includes(e.k))check(e.dot,id+' 缺少 dot')
    if(e.k==='散布')check(Array.isArray(e.dots)&&e.dots.every(p=>vector(p,5)&&p[2]>0&&unit(p[3])&&unit(p[4])),id+' 散布数据无效')
    e.d=resolve(e.d,id)
    const tone=c=>adjustColor(shade(scene,c,e.normal,e.material),layers[l].adjust)
    if(Array.isArray(e.col)){
      check(e.col.length>=6&&e.col.slice(0,3).every(Number.isFinite)&&(e.col[3]===null?e.col[2]>0:Number.isFinite(e.col[3])),id+' 渐变参数错误')
      e.col=e.col.slice(0,4).concat(e.col.slice(4).map(tone))
    }else e.col=tone(e.col??'000000')
    if(['笔触','画笔','擦除'].includes(e.k)){
      check(Number.isFinite(e.w)&&e.w>0&&e.w<=8192,id+' 笔宽无效')
      check(!e.press||vector(e.press,3),id+' 压感参数错误')
    }
    if(e.quill!=null)check(typeof e.quill==='boolean'&&e.k==='画笔',id+' 斜锋只适用于画笔')
    if(e.paper!=null)check(e.k==='选区'&&Number.isInteger(e.paper.seed)&&Number.isFinite(e.paper.strength)&&e.paper.strength>=0&&e.paper.strength<=18,id+' 纸纹需指定整数种子及 0–18 的强度')
    if(e.lockAlpha!=null)check(typeof e.lockAlpha==='boolean',id+' 锁透明参数错误')
    if(e.opacity!=null)check(unit(e.opacity),id+' 整笔不透明度无效')
    if(e.expand!=null)check(e.k==='选区'&&Number.isFinite(e.expand)&&e.expand>=0&&e.expand<=256,id+' 选区扩边错误')
    if(e.force!=null)check(Array.isArray(e.force)&&e.force.length>0&&e.force.every(unit),id+' 笔压采样错误')
    if(e.k==='笔触'){
      const name=e.preset||'ink'
      check(own(presets,name)&&typeof e.col==='string'&&e.col.length===6,id+' 笔刷需要六位纯色与有效预设')
      const b=e.brush={hardness:1,flow:1,pressure:1,jitter:0,grain:0,mix:0,aspect:1,angle:0,follow:true,spacing:.12,mode:'source-over',...presets[name],...e.brush}
      for(const field of ['flow','pressure','hardness']){
        const values=[].concat(b[field])
        check(values.length>0&&values.every(unit),id+' 曲线无效 '+field)
      }
      check(own(tips,b.tip??'round')&&[b.spin,b.tone,b.carry,b.sizeJitter].every(n=>n==null||unit(n)),id+' 笔尖参数错误')
      check(Number.isFinite(b.scatter??0)&&(b.scatter??0)>=0&&(b.scatter??0)<=8,id+' 散布范围错误')
      check([b.jitter,b.grain,b.mix,b.aspect].every(unit)&&b.aspect>0&&Number.isFinite(b.spacing)&&b.spacing>=.01&&b.spacing<=8&&Number.isFinite(b.angle)&&[...blends,'destination-out'].includes(b.mode),id+' 笔刷参数无效')
    }
    if(e.k==='画笔'||e.k==='擦除')check(/[LQC]/.test(e.d),id+' 线条需要终点')
    check(e.k!=='柔光'||typeof e.col==='string'&&e.col.length===6,id+' 柔光需要六位纯色')
    return e
  })
  // Key each operation by value, excluding the runtime point cache.
  const keys=commands.map(e=>JSON.stringify(e))
  const data=C.init({events:commands})
  const byLayer=layers.map(()=>[])
  commands.forEach((e,i)=>{if(e.d)byLayer[e.l].push(i)})
  check(data.events.every(e=>Number.isFinite(e.end)&&e.dur>0),'时间数据错误')
  return {layers,commands,keys,byLayer,total:data.total,background:scene.background===null?null:color(scene,scene.background??'ffffff')}
}
module.exports={compile,color,check,blends}
