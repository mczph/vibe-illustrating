// 月汐 · 960 × 720. No external images, fonts or textures.
module.exports=function luna(){
  const scene={format:'code-art/1',name:'月汐',width:960,height:720,
    palette:{skin:'ffdfd0',flush:'f08386',line:'33203e',sea:'117181',tide:'27ded5',foam:'d1fff2',sun:'ffe092',hair:'554375',strand:'ac8ccc',light:'fff2e3'},
    lights:[{direction:[-1,-.4],color:'$light',strength:.36},{direction:[1,-.6],color:'$tide',strength:.55,rim:true}],
    paths:{
      eye:'M119 370 Q200 194 409 190 C584 169 712 282 790 426 Q627 505 451 526 Q240 541 119 370 Z',
      iris:'M263 326 C263 207 344 140 445 144 C565 143 635 234 629 346 C624 450 556 520 443 524 C342 519 261 440 263 326 Z',
      bang:'M161 -30 C184 98 287 160 434 217 C340 204 210 145 158 100 Q200 187 313 238 Q128 201 60 83 L-15 222 L-20 -20 Z',
      side:'M566 -20 C740 81 686 191 1020 357 L985 585 Q867 523 776 362 Q765 428 826 521 C688 394 790 170 566 -20 Z'
    },
    structure:{above:[['lash','sea'],['fringe','lash'],['gleam','pupil']],
      regions:{虹膜:[257,176,398,365],眼尾:[43,200,210,206],发丝:[655,122,295,361]},
      probes:[{layer:'sea',x:421,y:395,min:250},{layer:'sea',x:125,y:110,min:0,max:0}]},
    layers:[],strokes:[]}
  let layer
  function L(id,group,name,props={}){layer=id;scene.layers.push({id,group,name,...props})}
  function put(id,k,col,d,props){scene.strokes.push({id:layer+'.'+id,layer,k,col,d,...props})}
  function F(id,col,d,a=1,clip,blur=0){put(id,'选区',col,d,{a,clip,blur})}
  function D(id,col,x,y,rx,ry,a=1,soft=false,clip){put(id,soft?'柔光':'点彩',col,undefined,{dot:[x,y,rx,ry],a,clip})}
  function B(id,col,d,w,preset='ink',a=1,extra={}){put(id,'笔触',col,d,{w,preset,a,...extra})}
  function star(id,x,y,r,col){
    const X=x-r*.54,R=x+r*.54
    F(id,col,'M'+x+' '+(y-r)+' Q'+x+' '+y+' '+R+' '+y+' Q'+x+' '+y+' '+x+' '+(y+r)+' Q'+x+' '+y+' '+X+' '+y+' Q'+x+' '+y+' '+x+' '+(y-r)+' Z')
  }
  L('skin','肌肤','底色')
  F('base',[60,20,475,680,'cb8497','$skin','fff1da'],'M0 0 L960 0 L960 720 L0 720 Z')
  D('blush','$flush',154,548,386,163,.85,true)
  D('blush2','fdadae',800,387,214,244,.62,true)
  D('light','fff9e8',620,625,284,154,.72,true)
  L('orbit','肌肤','眼窝')
  B('shadow','a44a66','M75 386 C229 53 604 132 745 374',117,'air',.54)
  B('crease','$line','M95 305 C210 117 417 115 601 196',5,'ink',.69)
  B('gloss','$light','M158 253 Q283 129 478 161',8,'silk',.8)
  B('eyebrow','$line','M83 170 Q315 -15 651 135',26,'hair',.87)
  for(let i=0;i<16;i++)B('flush'+i,'d15f72','M'+(91+14*i)+' '+(513+Math.sin(i*.4)*11)+' '+'Q'+(92+14*i)+' 532 '+(102+14*i)+' 550',2,'pencil',.57)
  B('lower','bf536c','M139 433 Q307 638 686 476',32,'silk',.46)
  B('lower2','fff6dc','M254 514 Q360 572 545 525',13,'silk')
  L('white','眼睛','眼白')
  F('base',[475,184,405,538,'716289','c6b8ce','fff4ea','fffdf8'],'@eye')
  F('tear','eca4a3','M685 471 Q754 420 699 321 L818 443 Z',.47,'@eye',5)
  L('sea','眼睛','虹膜')
  F('rim','$line','@iris',1,'@eye')
  F('water',[455,196,430,525,'20183d','212559','$sea','$tide','$foam'],
    'M275 329 C277 103 625 105 618 342 C612 571 277 563 275 329 Z',1,'@eye')
  D('pool','$tide',433,428,161,96,.87,true,'@iris')
  for(let i=0;i<60;i++){
    const a=.19+i*.046,x=Math.cos(a),y=Math.sin(a), r=140+16*Math.sin(i*17)
    B('ray'+i,i%4?'$foam':'$sea','M'+(445+x*(r-34)).toFixed(2)+' '+(331+y*(r-29)).toFixed(2)+' L'+(445+x*r).toFixed(2)+' '+(331+y*(r+7)).toFixed(2),
      2+i%5,'silk',.3+i%3*.08,{clip:'@eye'})
  }
  L('pupil','眼睛','瞳孔')
  D('outer','151740',444,321,89,122,.73,false,'@eye')
  D('inner',[461,220,437,434,'171634','152649','009999'],444,318,72,110,1,false,'@eye')
  D('mist','$tide',449,429,108,60,.8,true)
  F('moon','$sun','M402 300 Q385 396 478 372 C429 427 360 351 402 300 Z')
  D('moonlight','$sun',427,374,82,60,.59,true)
  L('depth','眼睛','上睑投影',{mode:'multiply'})
  F('shade',[398,179,420,346,'5b427e','856c9e','f7ddec'],'M67 161 L814 134 L800 397 Q434 256 162 373 Z',.74,'@eye',8)
  L('gleam','眼睛','水面星光',{mode:'screen'})
  B('arc','$foam','M293 391 Q408 593 582 419',11,'silk',.78)
  for(let i=0;i<24;i++)D('mist'+i,'$foam',326+(i*83)%240,265+(i*67)%147,1+i%3,1+i%3,.32+i%4*.15)
  D('aura','89dfff',342,269,121,97,.72,true)
  D('white','ffffff',343,265,39,29,.96)
  D('small','ffffff',296,301,11,9,.95)
  D('shine','ffffff',536,438,22,8,.8)
  D('edge','ffffff',599,372,16,16,.93)
  star('spark',534,310,51,'$sun');star('spark2',578,275,19,'$sun')
  L('lash','眼睛','睫线')
  F('liner',[122,282,791,321,'$line','201736','572e4e'],
    'M47 293 Q93 334 160 270 C334 81 670 136 796 433 C638 192 468 151 274 243 Q163 293 127 393 Q141 352 47 293 Z')
  B('top','$line','M54 298 C155 364 218 85 557 193',10,'ink')
  for(let i=0;i<6;i++)B('lash'+i,'$line','M'+(143+20*i)+' '+([327,301,284,266,250,237][i])+' Q'+(124+17*i)+' '+([336,310,295,272,258,239][i])+' '+([30,55,86,126,165,204][i])+' '+([309,283,249,214,198,184][i]),13-i,'ink',1,{brush:{pressure:[1,.64,.02]}})
  B('bottom','77384d','M123 371 Q240 541 451 526 Q627 505 785 427',5,'ink',.93)
  for(let i=0;i<5;i++)B('lower'+i,'8e4057','M'+(172+i*20)+' '+([433,449,463,477,487][i])+' Q'+(165+i*20)+' '+([454,465,478,489,500][i])+' '+(141+i*22)+' '+([461,473,488,499,508][i]),5,'hair',.82,{brush:{pressure:[1,.55,.02]}})
  B('rim','$sun','M228 220 Q348 145 482 176',4,'hair',.84)
  L('cast','发丝','发影')
  for(const p of ['bang','side'])F(p,'7a466b','@'+p,.53,null,19)
  L('fringe','发丝','前发')
  for(const p of ['bang','side']){
    const x=p==='side'?915:235
    F(p,[x,-5,x-118,419,'281f49','$hair','$strand','fde3e5'],'@'+p,.96)
    B(p+'silk','$strand',p==='side'?'M673 -8 Q832 309 1030 351':'M78 -50 Q170 113 400 201',57,'silk',.75,{clip:'@'+p})
  }
  F('shine','$strand','M639 22 Q764 202 902 256 Q805 235 748 179 Q775 218 789 233 Q719 159 639 22 Z',.85,'@side')
  B('hairline','$hair','M-19 15 Q135 207 384 241',4,'hair',.96)
  B('fine','fff1dc','M-7 39 Q124 214 377 257',2,'hair',.95)
  B('edge','$strand','M673 40 C794 234 674 309 870 564',6,'hair',.93,{normal:[1,-.5],material:'hair'})
  B('loose','b088ba','M867 3 C951 332 749 482 521 571',9,'hair',.94)
  B('loose2','fff4ee','M876 7 C931 362 784 473 471 592',3,'hair',.88)
  F('left',[0,318,130,632,'$hair','$strand','ffd6dd'],'M-5 120 Q24 535 230 737 L-5 749 Z')
  B('loose3','$strand','M-4 284 Q110 662 416 724',7,'hair',.86)
  B('sweep','$strand','M-18 194 Q44 513 258 727',31,'silk',.75)
  B('wisps','fff3e5','M-16 316 Q78 615 371 717',2,'hair',.93)
  B('wisps2','fff3e5','M716 13 Q857 227 988 238',2,'hair',.93)
  L('foil','点缀','金箔')
  B('wire','$sun','M710 -10 Q818 206 987 215',8,'ink',1,{normal:[-1,-.5],material:'metal'})
  star('one',857,173,49,'$sun');star('two',908,209,20,'$sun')
  D('bloom','$sun',856,175,73,76,.62,true)
  D('glint','ffffff',858,171,6,6)
  star('dust',239,563,17,'fff9ed');star('dust2',204,571,9,'fff9ed')
  return scene
}
