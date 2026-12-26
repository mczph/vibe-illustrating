const node=typeof document==='undefined';
const lib=node?require('@napi-rs/canvas'):window, P=lib.Path2D;
function canvas(w,h){if(node)return lib.createCanvas(w,h);let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const ctx=c=>c.getContext('2d'), clamp=x=>Math.max(0,Math.min(1,x)), ease=x=>x*x*(3-2*x);
function points(d){
 let a=d.match(/[MLCQZ]|-?\d*\.?\d+/g),l=[],x,y,s=0,i=0;
 function push(X,Y){if(l.length)s+=Math.hypot(X-x,Y-y);l.push([x=X,y=Y,s])}
 while(i<a.length){let k=a[i++],r=x,b=y,f=()=>+a[i++];
 if(k=='Z'){push(...l[0]);continue}
 let u=f(),v=f();if(k=='M'||k=='L'){push(u,v);continue}
 let g=f(),h=f(),X=k=='C'?f():g,Y=k=='C'?f():h,n=Math.ceil((Math.hypot(u-r,v-b)+Math.hypot(g-u,h-v)+Math.hypot(X-g,Y-h))/3)+2;
 for(let j=1;j<=n;j++){let t=j/n,o=1-t;push(k=='C'?o**3*r+3*t*o*o*u+3*t*t*o*g+t**3*X:o*o*r+2*o*t*u+t*t*X,k=='C'?o**3*b+3*t*o*o*v+3*t*t*o*h+t**3*Y:o*o*b+2*o*t*v+t*t*Y)}
 }return l
}
function part(e,t){
 let a=e.pts,s=t*e.len;if(t>=1)return a;
 let i=1;while(i<a.length-1&&a[i][2]<s)i++;
 let [x,y,k]=a[i-1],r=(s-k)/(a[i][2]-k||1);
 return a.slice(0,i).concat([[x+(a[i][0]-x)*r,y+(a[i][1]-y)*r,s]])
}
function gradient(c,col){
 if(typeof col=='string')return '#'+col;
 let [x,y,X,Y,...colors]=col,g=Y===null?c.createRadialGradient(x,y,0,x,y,X):c.createLinearGradient(x,y,X,Y);
 colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),'#'+a));return g
}
// 斜锋蘸水笔：顺路径重采样，以走向和弧长调节接触宽度。
// 笔尖位移在设计坐标内计算，局部重绘与全图使用相同的轨迹。
function quill(c,a,e){
 const right=[], [f,b,g]=e.press||[1,1,1],len=e.len||1
 const phase=((a[0][0]*.3+a[0][1]*.7)%13)

 c.beginPath()
 for(let j=1;j<a.length;j++){
   const [x,y,s]=a[j-1], [X,Y,S]=a[j],distance=S-s
   if(distance<.0001)continue
   const ang=Math.atan2(Y-y,X-x),u=Math.sin(ang),v=-Math.cos(ang)
   const nib=.83-.34*Math.cos(2*ang+1.25)
   let N=Math.max(1,Math.ceil(distance/.96))
   for(let i=0;i<=N;i++){
     const t=i/N,l=s+distance*t,q=Math.min(1,l/len)
     const p=f*(1-q)+g*q+(b-(f+g)*.5)*Math.sin(Math.PI*q)**.72
     const w=p*e.w*.5*Math.max(.16,nib+.225*Math.sin(l*.055+phase)+.096*Math.sin(l*.218+phase)+.08*Math.cos(l*1.53))
     const off=.31*Math.sin(l*.148+phase)+.118*Math.cos(.875*l+phase)+.075*Math.sin(l*2.7)
     let cx=x+t*(X-x)+u*off,cy=y+t*(Y-y)+v*off
     c.lineTo(cx+u*w,cy+v*w)
     right.push([cx-u*w,cy-v*w])
   }
 }
 for(let i=right.length-1;i>=0;i--)c.lineTo(...right[i])
 c.closePath();c.fill()
}
function draw(c,e,t=1){
 if(!e.d||t<=0)return;
 c.save();c.globalAlpha=e.a;if(e.blur)c.filter='blur('+Math.max(.2,e.blur*c.getTransform().a)+'px)';if(e.clip)c.clip(new P(e.clip));
 if(e.k=='擦除')c.globalCompositeOperation='destination-out';
 let color=gradient(c,e.col);
 c.fillStyle=color;c.strokeStyle=color;
 if(e.k=='选区'){if(t>=.81)c.fill(new P(e.d))}
 else if(e.k=='柔光'||e.k=='点彩'){
 let [x,y,rx,ry]=e.dot;
 c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=clamp(t*1.45);
 if(e.k=='柔光')c.fillStyle=gradient(c,[0,0,1,null,e.col,e.col+'a0',e.col+'42',e.col+'0f',e.col+'00']);
 c.beginPath();c.arc(0,0,1,0,2*Math.PI);c.fill()
 }else if(e.k=='散布'){
 for(let [x,y,r,a,p] of e.dots){if(p>t)break;c.globalAlpha=e.a*a;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 }else{
 let a=part(e,t);if(a.length>1){
 c.lineCap='round';c.lineJoin='round';c.lineWidth=e.w;
 if(e.quill)quill(c,a,e);else if(!e.press){c.beginPath();for(let p of a)c.lineTo(p[0],p[1]);c.stroke()}
 else{
 let side=[];c.beginPath();
 for(let i=0;i<a.length;i++){let p=a[i],u=a[Math.max(0,i-1)],v=a[Math.min(a.length-1,i+1)],ang=Math.atan2(v[1]-u[1],v[0]-u[0]),q=p[2]/(e.len||1),[f,b,g]=e.press,w=e.w*.5*(f*(1-q)+g*q+(b-(f+g)*.5)*Math.sin(Math.PI*q)**.72),x=w*Math.sin(ang),y=w*Math.cos(ang);c.lineTo(p[0]+x,p[1]-y);side.push([p[0]-x,p[1]+y])}
 for(let i=side.length-1;i>=0;i--)c.lineTo(...side[i]);c.closePath();c.fill()
 }
 }}c.restore()
}
function init(data){
 let last=[660,800],time=0;
 data.events.forEach((e,i)=>{
 e.i=i;e.pts=e.d?points(e.d):[last,last];e.len=e.pts.at(-1)[2]||0;e.prev=last;e.from=e.dot||e.at||e.pts[0];last=e.dot||e.at||e.pts.at(-1);
 let dist=Math.hypot(e.prev[0]-e.from[0],e.prev[1]-e.from[1]);e.start=time;e.lift=e.d||e.at?.length?.valueOf()? .105+Math.min(.58,dist/1650):0;
 e.dur=e.sec||(e.dot?.length?.valueOf()? .21:e.k=='选区'?.39+Math.min(1.72,e.len/1920):.24+Math.min(1.3,e.len/790));
 e.end=time+=e.lift+e.dur+.065
 });data.total=time;return data
}
function fraction(e,time){let t=clamp((time-e.start-e.lift)/e.dur);return e.i%3==1?(.55*t+.45*ease(t)):e.i%3==2?1-(1-t)**1.42:ease(t)}
function cursor(e,time){
 let t=fraction(e,time),p=e.dot||e.at||(e.d?part(e,e.k=='选区'?clamp(t/.72):t).at(-1):e.from);
 if(time>=e.start+e.lift||!e.lift)return p;
 let q=ease(clamp((time-e.start)/e.lift)),a=e.prev,b=e.from;
 return [a[0]+q*(b[0]-a[0])+(b[1]-a[1])*q*(1-q)*.21,a[1]+q*(b[1]-a[1])-(b[0]-a[0])*q*(1-q)*.21]
}
if(node)module.exports={ctx,canvas,init,draw,part,fraction,cursor,clamp,ease,gradient,P}
