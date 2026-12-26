// A reproducible contact sheet, drawn by the same renderer as the artwork.
const {blank,Renderer,png}=require('./index')
const {collection}=require('./library')
const C=require('../core'),path=require('node:path'),fs=require('node:fs')
const folder=path.resolve(__dirname,'../../画室')
fs.mkdirSync(folder,{recursive:true})
const page=C.canvas(1440,1680),c=C.ctx(page)
const text=(s,x,y,size,ink='#f4f5fa',weight=500)=>{
  c.font=weight+' '+size+'px "Microsoft YaHei UI",sans-serif'
  c.fillStyle=ink;c.fillText(s,x,y)
}
const block=(x,y,w,h,r,col)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()
}
c.fillStyle='#14171d';c.fillRect(0,0,page.width,page.height)
text('CODE ART    /    BRUSH INDEX',62,61,19,'#94edda',700)
text('程序笔刷图鉴',59,129,49,undefined,700)
text('30 支预设      07 种笔尖      04 组用途',978,124,20,'#aab1c4')
const colours=['ffe2bd','ffb3aa','bdcaff','8de5d4']
const directory=path.join(folder,'笔刷预设')
fs.mkdirSync(directory,{recursive:true})
let y=189
for(const [i,[label,items]] of collection.entries()){
  const col=colours[i]
  text('0'+(i+1)+'    '+label,62,y,23,'#'+col,600)
  y+=19
  for(const [index,[id,name,usage,diameter]] of items.entries()){
    const file={format:'code-art/brush-1',preset:id,overrides:{},diam:diameter,amount:100,stability:35}
    fs.writeFileSync(path.join(directory,id+'.brush.json'),JSON.stringify(file,null,2)+'\n')
    const x=60+Math.floor(index%4)*333,Y=y+Math.floor(index/4)*137
    block(x,Y,317,123,12,'#222732')
    text(name,x+18,Y+30,19,undefined,600)
    text(id,x+201,Y+29,15,'#aab6cc')
    const s=blank(306,51)
    s.background=null
    if(id==='eraser'||id==='lift'||id==='drag'||id==='blend'){
      const stop=id==='drag'||id==='blend'?96:292
      s.strokes.push({id:'sample',k:'选区',layer:'ink',col:'8b688e',d:'M14 2 L'+stop+' 2 L'+stop+' 50 L14 50 Z'})
    }
    s.strokes.push({id:'sample.'+id,k:'笔触',layer:'ink',preset:id,d:'M25 34 C90 -19 190 70 282 16',w:Math.min(32,Math.max(6,diameter)),col})
    const swatch=new Renderer(s).render().canvas
    c.drawImage(swatch,x+5,Y+37)
    text(usage,x+18,Y+108,15,'#bdc4d3')
  }
  y+=Math.ceil(items.length/4)*137+38
}
text('engine / library.js     ·     笔触由引擎按固定种子绘制',62,1647,16,'#96a4bc')
png(page,path.join(folder,'笔刷图鉴.png'))
