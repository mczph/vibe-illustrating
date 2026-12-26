// HSL remapping of source colours, before their gradients are interpolated.
function adjustColor(hex,{hue=0,saturation=0,lightness=0,contrast=0}={}){
  if(!(hue||saturation||lightness||contrast))return hex
  const [r,g,b]=hex.match(/../g).map(c=>parseInt(c,16)/255)
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,L=(max+min)/2
  const h=delta?(max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4):0
  const H=(h+hue/60+12)%6
  const sat=delta?Math.min(1,delta/(1-Math.abs(2*L-1))*(1+saturation/100)):0
  const lum=Math.max(0,Math.min(1,L+lightness/100))
  const A=sat*Math.min(lum,1-lum)
  return [0,8,4].map(n=>{
    const k=(n+2*H)%12
    const value=lum-A*Math.max(-1,Math.min(k-3,9-k,1))
    const v=(value-.5)*(1+contrast/100)+.5
    return Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')
  }).join('')+hex.slice(6)
}
module.exports={adjustColor}
