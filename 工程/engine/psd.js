const C=require('../core')
function documentFor(frame){
  const {canvas,width=canvas.width,height=canvas.height}=frame,children=[]
  if(frame.background){
    const paper=C.canvas(width,height),ctx=C.ctx(paper)
    ctx.fillStyle='#'+frame.background;ctx.fillRect(0,0,width,height)
    children.push({name:'画纸',canvas:paper})
  }
  for(const l of frame.layers){
    if(!l.bitmap && frame.count<1)continue
    if(children.at(-1)?.name!==l.group||!children.at(-1)?.children)
      children.push({name:l.group,children:[],blendMode:'pass through',opened:false})
    const blendMode=({'source-over':'normal','soft-light':'soft light'})[l.mode]||l.mode
    children.at(-1).children.push({name:l.name,canvas:l.bitmap||C.canvas(1,1),left:l.box?.[0]||0,top:l.box?.[1]||0,
      opacity:l.alpha,hidden:!l.show,blendMode})
  }
  return {width,height,canvas,children}
}
module.exports={documentFor}
