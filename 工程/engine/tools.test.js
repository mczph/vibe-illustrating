const {test}=require('node:test')
const assert=require('node:assert/strict')
const {blank,tools,Renderer,compile,adjustColor,catalog,presets,demo}=require('./index')
const {stroke,fill,ellipse,hatch}=tools
const pix=(c,x,y)=>Array.from(c.getContext('2d').getImageData(x,y,1,1).data)
const render=s=>new Renderer(s).render().canvas
function sheet(){
  const s=blank(200,160)
  s.background=null
  return s
}
test('笔刷分类、输入防抖、随距离插值的硬件压力',()=>{
  assert.equal(Object.keys(catalog).length,30)
  assert.deepEqual(Object.keys(catalog).sort(),Object.keys(presets).sort())
  const pts=[[10,20,.1],[20,80,.5],[40,40,.8],[80,44,1]]
  const s=sheet()
  const e=stroke({points:pts,stability:.88,id:'m',layer:'ink',w:10,col:'dd5599'})
  assert.match(e.d,/^M10 20 Q.*L80 44$/)
  assert.equal(e.force[0],.1);assert.equal(e.force.at(-1),1)
  s.strokes.push(e)
  render(s)
  assert.throws(()=>compile({...s,strokes:[{...e,force:[-1,1]}]}))
})
test('整体不透明度与流量分离，相同笔迹叠绘会加深',()=>{
  const s=sheet()
  const p=stroke({id:'a',layer:'ink',preset:'flat',col:'ff0000',d:'M22 85 L177 85 L35 85',w:25,opacity:.5})
  s.strokes.push(p)
  assert.equal(pix(render(s),100,85)[3],128)
  s.strokes.push({...p,id:'b'})
  assert(Math.abs(pix(render(s),100,85)[3] - .75*255)<=1)
  s.strokes.push({...p,id:'c',preset:'eraser',brush:{hardness:1,flow:1}})
  assert(Math.abs(pix(render(s),100,85)[3] - .375*255)<=1)
})
test('套索扩边、渐变、锁透明保留半透明度且无外溢',()=>{
  const s=sheet()
  const rect=[[50,50],[150,50],[150,110],[50,110]]
  s.strokes.push(fill({id:'a',layer:'ink',points:rect,col:[50,0,150,0,'ff0000','0000ff'],expand:4,opacity:.5}))
  let c=render(s)
  assert.equal(pix(c,47,75)[3],128);assert.equal(pix(c,52,75)[3],128)
  assert(pix(c,131,75)[2]>pix(c,70,75)[2])
  s.strokes.push(stroke({id:'b',layer:'ink',d:'M3 80 L197 80',w:20,preset:'flat',lockAlpha:true,col:'00ff00',opacity:.9}))
  c=render(s)
  assert.equal(pix(c,70,80)[3],128);assert(pix(c,70,80)[1]>200)
  assert.equal(pix(c,16,80)[3],0)
})
test('剪贴依赖逐级传递，修改蒙版后回放、局部重绘与全量一致',()=>{
  const s=sheet()
  s.layers.push({id:'a',name:'第一层',group:'画稿',clipTo:'ink'},{id:'b',name:'第二层',group:'画稿',clipTo:'a'})
  s.strokes.push(fill({id:'i',layer:'ink',d:ellipse(73,85,34),col:'ffffff'}))
  for(const layer of ['a','b'])s.strokes.push(fill({layer,id:layer,d:'M0 0 L200 0 L200 160 L0 160 Z',col:'ff0000'}))
  const r=new Renderer(s)
  assert.equal(pix(r.render().canvas,150,80)[3],0)
  s.strokes[0].d=ellipse(143,85,24)
  const f=r.update(s).render()
  assert.deepEqual(f.redrawn,['ink','a','b'])
  assert.equal(pix(f.canvas,73,85)[3],0);assert.equal(pix(f.canvas,143,85)[3],255)
  assert.equal(pix(r.detail([113,55,60,60],2),60,60)[3],255)
  assert(render(s).data().equals(f.canvas.data()))
  s.layers[0].visible=false
  assert.equal(pix(r.update(s).render().canvas,143,85)[3],0)
  s.layers[0].clipTo='b';assert.throws(()=>compile(s),/剪贴/)
})
test('排线限于轮廓，调色不改原始色板',()=>{
  const s=sheet()
  s.paths.b=ellipse(92,72,43)
  s.strokes=hatch({id:'h',layer:'ink',rect:[42,22,100,100],gap:5,w:3,clip:'@b',col:'ff0000'})
  s.layers[0].adjust={hue:120}
  assert.equal(adjustColor('ff00007f',{hue:120}),'00ff007f')
  const c=render(s)
  assert.equal(s.strokes[0].col,'ff0000');assert.equal(pix(c,92,72)[1],255)
  assert.equal(pix(c,165,75)[3],0)
})
test('拖色从非空处带走颜料，纯空层不会凭空上色',()=>{
  const s=sheet()
  const drag=stroke({id:'b',layer:'ink',d:'M62 77 L160 77',w:26,preset:'drag',col:'0000ff',opacity:.77})
  s.strokes=[drag]
  assert.equal(pix(render(s),85,77)[3],0)
  s.strokes.unshift(fill({id:'a',layer:'ink',d:ellipse(58,77,20),col:'ff0000'}))
  const v=pix(render(s),108,77)
  assert(v[0]>210&&v[2]===0&&v[3]>0)
})
test('春渡·剪贴层、固定随机种子在回放和重新编译后可复现',()=>{
  const s=demo('harbor'),r=new Renderer(s,.3)
  const f=r.render(),before=Buffer.from(f.canvas.data())
  assert(f.layers.every(l=>l.bitmap.data().some(x=>x)))
  r.render(90);r.render(201,.52)
  assert(r.render().canvas.data().equals(before))
  assert(new Renderer(JSON.parse(JSON.stringify(s)),.3).render().canvas.data().equals(before))
})
