const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),psd=require('ag-psd')
const {demo,blank,Renderer,presets,compile,inspect,writePSD}=require('./index')
const temp=path.resolve(__dirname,'../../work/engine-test')
fs.mkdirSync(temp,{recursive:true})
const pixels=f=>Buffer.from(f.canvas.data())
function equals(a,b){
  const x=pixels(a),y=pixels(b)
  assert(x.equals(y),'像素差异 @ '+x.findIndex((v,i)=>y[i]!==v))
}
function small(){
  const s=blank(180,120)
  s.layers.push({group:'画稿',id:'mark',name:'笔触'})
  s.strokes.push({layer:'ink',id:'shape',k:'选区',col:'5488cc',d:'M5 10 L152 15 L146 106 Z'})
  s.strokes.push({layer:'mark',id:'line',k:'笔触',preset:'dry',col:'ff9911',w:12,d:'M20 85 Q41 38 63 69'})
  return s
}
test('增量重绘与重新构建逐像素一致，跨越新旧边界时无残影',()=>{
  const s=small(),r=new Renderer(s),f=r.render()
  assert.equal(r.render().dirty,null)
  const old=f.layers[0].bitmap
  s.strokes[1].d='M118 31 Q142 9 153 56'
  let changed=r.update(s).render()
  assert.deepEqual(changed.redrawn,['mark'])
  assert.equal(old,changed.layers[0].bitmap)
  equals(changed,new Renderer(s).render())
  s.layers[1].visible=false
  changed=r.update(s).render()
  assert.deepEqual(changed.redrawn,[])
  equals(changed,new Renderer(s).render())
  s.layers.pop();s.strokes.pop()
  equals(r.update(s).render(),new Renderer(s).render())
})
test('参数化色板、共享蒙版、光照分别只失效相关图层',()=>{
  const s=demo('luna'),r=new Renderer(s,.35)
  r.render();s.palette.sea='aa00aa'
  let f=r.update(s).render()
  assert.deepEqual(f.redrawn,['sea']);equals(f,new Renderer(s,.35).render())
  s.paths.eye='M0 0 L100 0 L10 100 Z'
  f=r.update(s).render()
  assert(f.redrawn.includes('sea')&&f.redrawn.includes('white'))
  equals(f,new Renderer(s,.35).render())
  s.lights[1].strength=.2
  f=r.update(s).render()
  assert.deepEqual(f.redrawn,['fringe'])
  equals(f,new Renderer(s,.35).render())
})
test('30 种笔刷固定种子可复现、压感可变、蒙版内擦除',()=>{
  const s=small();s.background=null
  const mark=s.strokes[1]
  mark.brush={pressure:[.1,.8,1],hardness:[.4,.9],flow:[.4,.6,.8]}
  for(const name of Object.keys(presets)){
    mark.preset=name
    const f=new Renderer(s).render()
    equals(f,new Renderer(JSON.parse(JSON.stringify(s))).render())
    if(!['eraser','lift','drag'].includes(name))assert(f.layers[1].bitmap.data().some(v=>v>0),name)
  }
  mark.preset='eraser';mark.layer='ink';mark.d='M10 33 L170 33';mark.w=30;mark.brush={hardness:1,flow:1}
  mark.clip='M80 0 L180 0 L180 90 L80 90 Z'
  let f=new Renderer(s).render()
  const alpha=x=>f.canvas.getContext('2d').getImageData(x,33,1,1).data[3]
  assert.equal(alpha(60),255);assert.equal(alpha(110),0)
})
test('显隐与排序检查，拒绝重复 ID、错误曲线和空引用',()=>{
  const s=small()
  for(const val of ['M2 0 X3','M2 4 Q5 8','M3 4 L1e10 1','@unknown']){
    s.strokes[0].d=val;assert.throws(()=>compile(s))
  }
  s.strokes[0].d='M1 2 L3 4 Z'
  s.structure={above:[['ink','mark']]};assert.throws(()=>compile(s),/遮挡/)
  delete s.structure;s.strokes[0].id='line';assert.throws(()=>compile(s),/重复/)
})
test('逐笔前进、后退、按秒跳转与导出再读',()=>{
  const s=demo('luna'),r=new Renderer(s,.5)
  const final=pixels(r.render())
  assert(!pixels(r.at(1)).equals(final))
  r.render(80,.45);r.render(6)
  assert(pixels(r.at(r.model.total)).equals(final))
  const f=r.render()
  assert.deepEqual(inspect(r,f,temp).warnings,[])
  writePSD(f,path.join(temp,'sample.psd'))
  const doc=psd.readPsd(fs.readFileSync(path.join(temp,'sample.psd')),{useImageData:true})
  assert.equal(doc.width,480);assert.equal(doc.height,360)
  assert.equal(doc.children.flatMap(l=>l.children||[]).length,s.layers.length)
  assert(Buffer.from(doc.imageData.data).equals(final))
})
test('四笔发束 · 剪贴与局部检查，按层裁剪误差受控',()=>{
  const s=demo('lock'),r=new Renderer(s,2)
  const f=r.render(),a=pixels(f),b=pixels(new Renderer(s,2,{fullLayers:true}).render())
  assert.equal(f.count,4);assert.equal(s.layers[1].clipTo,'ink')
  assert.deepEqual(inspect(r,f,path.join(temp,'lock')).warnings,[])
  let sum=0
  for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i])
  assert(sum/a.length<.35)
  assert.equal(r.detail([40,40,100,100],2).width,200)
  r.render(2);equals(r.render(),new Renderer(s,2).render())
})
test('斜锋和纸纹 · 序列化、重绘、蒙版及种子',()=>{
  const s=small(),e=s.strokes[1]
  Object.assign(e,{k:'画笔',quill:true,press:[.1,1,.05]})
  const r=new Renderer(s),ink=pixels(r.render())
  e.quill=false;assert(!pixels(r.update(s).render()).equals(ink))
  e.quill=true
  const grain={id:'grain',layer:'mark',k:'选区',d:'M0 0 L180 0 L180 120 L0 120 Z',clip:'M0 0 L90 0 L90 120 L0 120 Z',paper:{seed:8,strength:12}}
  s.strokes.push(grain)
  const f=r.update(s).render(),a=pixels(f)
  assert(!a.equals(ink));equals(f,new Renderer(JSON.parse(JSON.stringify(s))).render())
  for(let y=0;y<120;y++)assert(a.subarray((180*y+91)*4,(180*y+180)*4).equals(ink.subarray((180*y+91)*4,(180*y+180)*4)))
  grain.paper.seed++;assert(!pixels(r.update(s).render()).equals(a))
  grain.paper.strength=-1;assert.throws(()=>compile(s),/纸纹/)
})
