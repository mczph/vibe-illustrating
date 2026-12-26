// All tip geometry is local to the unit disc. Dry marks use stroke-seeded variation.
const tips={
  round(c){c.arc(0,0,1,0,2*Math.PI)},
  chisel(c){c.rect(-.82,-.78,1.64,1.56)},
  comb(c){
    for(const [y,w] of [[-.91,.035],[-.8,.062],[-.62,.11],[-.29,.18],[.02,.09],[.24,.075],[.52,.14],[.79,.05],[.9,.025]]){
      c.moveTo(.45,y)
      c.ellipse(0,y,.45,w,0,0,Math.PI*2)
    }
  },
  dust(c,rand){
    for(let i=0;i<23;i++){
      const angle=rand()*2*Math.PI,d=Math.sqrt(rand())*.94,r=.016+rand()**3*.066
      const x=d*Math.cos(angle),y=d*Math.sin(angle)
      c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)
    }
  },
  spark(c){
    c.moveTo(0,-1)
    c.bezierCurveTo(.08,-.15,.12,-.1,1,0)
    c.bezierCurveTo(.12,.1,.08,.15,0,1)
    c.bezierCurveTo(-.08,.15,-.12,.1,-1,0)
    c.bezierCurveTo(-.12,-.1,-.08,-.15,0,-1)
  },
  petal(c){
    c.moveTo(-.94,.1)
    c.bezierCurveTo(-.36,-.46,.58,-.87,.81,-.3)
    c.quadraticCurveTo(.88,-.15,.62,-.05)
    c.quadraticCurveTo(.98,.03,.77,.23)
    c.bezierCurveTo(.43,.68,-.5,.36,-.94,.1)
  },
  leaf(c){
    c.moveTo(-.94,.16)
    c.quadraticCurveTo(-.1,-.83,1,-.23)
    c.quadraticCurveTo(.06,.66,-.94,.16)
  }
}
module.exports=tips
