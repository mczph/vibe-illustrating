// Geometry helpers return normal JSON operations. No captured pixels and no side effects.
const fmt=n=>String(Math.round(n*100)/100)
const xy=p=>fmt(p[0])+' '+fmt(p[1])
function path(points,stability=0,closed=false){
  if(!points.length)throw Error('缺少采样点')
  const amount=Math.max(0,Math.min(1,stability))
  let pts=points
  // Symmetric smoothing: anchors at stroke ends stay pinned, no lag at the pen tip.
  for(let pass=0;pass<Math.ceil(amount*5);pass++){
    const k=.24*Math.min(1,amount*5-pass)
    pts=pts.map((v,i)=>{
      if(!closed&&(!i||i===pts.length-1))return v
      const a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length]
      return [0,1].map(j=>v[j]+k*(a[j]+b[j]-2*v[j]))
    })
  }
  const d=['M'+xy(pts[0])]
  for(let i=1;i<pts.length;i++){
    const p=pts[i],q=pts[i+1]
    if(amount&&q)d.push('Q'+xy(p)+' '+xy([(p[0]+q[0])/2,(p[1]+q[1])/2]))
    else d.push('L'+xy(p))
  }
  return d.join(' ')+(closed?' Z':'')
}
function pressure(points){
  if(!points.length||!points.every(p=>Number.isFinite(p[2])))return undefined
  const lengths=[0]
  for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const n=Math.max(2,Math.min(points.length,128)),result=[]
  let i=1
  for(let j=0;j<n;j++){
    const s=j*lengths.at(-1)/(n-1)
    while(i<points.length-1&&lengths[i]<s)i++
    const a=points[i-1][2],b=points[i]?.[2]??a
    const v=a+(b-a)*(s-lengths[i-1])/(lengths[i]-lengths[i-1]||1)
    result.push(Math.max(.06,Math.min(1,Math.round(v*100)/100)))
  }
  return result
}
function stroke({points,stability=0,...o}){
  const e={k:'笔触',preset:'ink',w:8,...o}
  if(points){
    e.d=path(points,stability)
    const curve=pressure(points)
    if(curve)e.force=curve
    if(points.length===1)e.brush={...e.brush,pressure:1}
  }
  return e
}
function fill({points,stability=0,feather=0,expand=0,...o}){
  return {...o,k:'选区',d:points?path(points,stability,true):o.d,blur:feather,expand}
}
// Evenly spaced parallel strokes, clipped to the supplied silhouette after rotation.
function hatch({rect,angle=-.7,gap=8,clip,id,...o}){
  const [x,y,w,h]=rect,R=Math.hypot(w,h)/2
  if(!Number.isFinite(R)||!Number.isFinite(gap)||gap<=0||R/gap>2048||!clip)throw Error('排线需提供有效范围、间距与轮廓')
  const dx=Math.cos(angle),dy=Math.sin(angle),list=[]
  for(let i=-Math.floor(R/gap);i<=Math.floor(R/gap);i++){
    const a=x+w/2-i*gap*dy,b=y+h/2+i*gap*dx
    list.push(stroke({preset:'fineliner',w:1,...o,id:id+'.'+i,clip,points:[[a-R*dx,b-R*dy],[a+R*dx,b+R*dy]]}))
  }
  return list
}
function ellipse(x,y,rx,ry=rx){
  const a=.55228475*rx,b=.55228475*ry
  return 'M'+xy([x+rx,y])+' C'+xy([x+rx,y+b])+' '+xy([x+a,y+ry])+' '+xy([x,y+ry])+
    ' C'+xy([x-a,y+ry])+' '+xy([x-rx,y+b])+' '+xy([x-rx,y])+
    ' C'+xy([x-rx,y-b])+' '+xy([x-a,y-ry])+' '+xy([x,y-ry])+
    ' C'+xy([x+a,y-ry])+' '+xy([x+rx,y-b])+' '+xy([x+rx,y])+' Z'
}
module.exports={path,pressure,stroke,fill,hatch,ellipse}
