const fs=require('node:fs'), path=require('node:path')
const C=require('../core')
const {check}=require('./scene')
const psd=require('ag-psd')
psd.initializeCanvas(C.canvas)
const png=(c,file)=>fs.writeFileSync(file,c.toBuffer('image/png'))
const {documentFor}=require('./psd')
function writePSD(frame,file){
  fs.writeFileSync(file,psd.writePsdBuffer(documentFor(frame),{generateThumbnail:false,trimImageData:false}))
}
// Region names are display labels, never file paths.
function inspect(renderer,frame,dir){
  fs.mkdirSync(dir,{recursive:true})
  const {canvas,layers}=frame, {width:w,height:h}=canvas, {scene,sx,sy}=renderer
  const report={width:w,height:h,strokes:scene.strokes.length,empty:[],hidden:[],regions:[],probes:[],warnings:[]}
  const thumb=C.canvas(Math.min(w,900),Math.max(1,Math.round(h*Math.min(w,900)/w)))
  const tc=C.ctx(thumb)
  tc.drawImage(canvas,0,0,thumb.width,thumb.height)
  png(thumb,path.join(dir,'preview.png'))
  tc.translate(thumb.width,0);tc.scale(-1,1);tc.drawImage(canvas,0,0,thumb.width,thumb.height)
  png(thumb,path.join(dir,'mirror.png'))
  tc.resetTransform();tc.clearRect(0,0,thumb.width,thumb.height)
  tc.drawImage(canvas,0,0,thumb.width,thumb.height)
  const pixels=tc.getImageData(0,0,thumb.width,thumb.height), a=pixels.data
  for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
  tc.putImageData(pixels,0,0);png(thumb,path.join(dir,'values.png'))
  for(const l of layers){
    if(!l.show)report.hidden.push(l.id)
    if(!l.bitmap){report.empty.push(l.id);continue}
    const {width,height}=l.bitmap, ctx=C.ctx(l.bitmap)
    let ink=false
    for(let y=0;y<height&&!ink;y+=128){
      const rgba=ctx.getImageData(0,y,width,Math.min(height-y,128)).data
      for(let k=3;k<rgba.length;k+=4)if(rgba[k]){ink=true;break}
    }
    if(!ink)report.empty.push(l.id)
  }
  for(const [name,region] of Object.entries(scene.structure?.regions||{})){
    const [x,y,r,b]=region
    check([x,y,r,b].every(Number.isFinite)&&x>=0&&y>=0&&r>0&&b>0&&x+r<=scene.width&&y+b<=scene.height,'局部越界 '+name)
    const crop=C.canvas(Math.max(1,Math.round(r*sx)),Math.max(1,Math.round(b*sy)))
    C.ctx(crop).drawImage(canvas,-Math.round(x*sx),-Math.round(y*sy))
    const file='detail-'+(report.regions.length+1)+'.png'
    png(crop,path.join(dir,file));report.regions.push({name,file,region})
  }
  for(const p of scene.structure?.probes||[]){
    const l=layers.find(l=>l.id===p.layer)
    check(l&&Number.isFinite(p.x)&&Number.isFinite(p.y),'检查点错误 '+p.layer)
    const alpha=l.bitmap?C.ctx(l.bitmap).getImageData(Math.floor(p.x*sx)-l.box[0],Math.floor(p.y*sy)-l.box[1],1,1).data[3]:0
    const pass=alpha>=(p.min??1)&&alpha<=(p.max??255)
    report.probes.push({...p,alpha,pass})
    if(!pass)report.warnings.push('覆盖异常 '+p.layer+' @ '+p.x+','+p.y)
  }
  if(report.empty.length)report.warnings.push('空层 '+report.empty.join(' / '))
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2))
  return report
}
module.exports={writePSD,inspect,png}
