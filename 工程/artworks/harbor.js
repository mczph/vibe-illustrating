// 春渡 · layered landscape exercise. All strokes use the same engine as the two portraits.
const {stroke,fill,ellipse}=require('../engine/tools')
module.exports=function harbor(){
  const scene={format:'code-art/1',name:'春渡',width:1080,height:720,
    palette:{sky:'6c76bd',horizon:'ffbc91',rim:'ffe4ba',lake:'5776ac',mountain:'545581',night:'282541',
      blush:'f59dad',pink:'ffccd0',light:'fff6cf',shadow:'803e66'},
    structure:{regions:{晚霞:[408,120,456,292],归舟:[465,396,310,162],花枝:[0,0,447,312]},
      above:[['light','water'],['blossom','branch']]},
    layers:[],strokes:[]}
  const add=e=>scene.strokes.push(e)
  const L=(id,name,group,extra={})=>scene.layers.push({id,name,group,...extra})
  const F=(layer,id,col,d,extra={})=>add(fill({layer,id:layer+'.'+id,col,d,...extra}))
  const B=(layer,id,preset,col,w,d,a=1,brush={})=>add(stroke({layer,id:layer+'.'+id,preset,col,w,d,a,brush}))
  let n=417
  const rnd=()=>((n=n*16807%2147483647)/2147483647)
  const v=x=>Math.round(x*10)/10
  const lane=(x,y,w,slope=0)=>'M'+v(x)+' '+v(y)+' L'+v(x+w)+' '+v(y+slope)
  L('sky','天光','天际')
  F('sky','base',[428,-33,520,446,'$sky','cf9fcc','ffaaa1','$horizon','$rim'],'M0 0 L1080 0 L1080 720 L0 720 Z')
  L('cloud','霞光','天际')
  for(let i=0;i<26;i++){
    const x=rnd()*1220-120,y=rnd()*266+72
    B('cloud','cloud'+i,'silk',i%3?'ffd4b4':'f5c3d4',rnd()*22+4,lane(x,y,42+rnd()*324,-6-rnd()*16),.13+rnd()*.25)
  }
  add({id:'sun.glow',layer:'cloud',k:'柔光',col:'ffe6b0',dot:[668,275,293,273],a:.91})
  F('cloud','sun','$light',ellipse(668,277,89))
  B('cloud','veil','air','fff4c9',79,'M485 332 Q645 301 858 328',.62)
  L('ridge','远山','天际')
  F('ridge','far',[500,260,500,440,'b586a8','ebadb2','ffdaae'],
    'M-10 336 Q100 234 252 309 Q285 303 302 314 Q394 253 441 284 L482 295 Q547 278 593 335 L659 359 Q740 340 779 305 Q808 309 829 281 Q988 233 1100 272 L1100 432 L0 444 Z')
  F('ridge','next',[500,310,500,433,'9678a1','f3bdad'],
    'M0 267 Q128 320 250 329 Q289 320 355 366 L424 360 Q476 350 551 378 L623 387 Q741 373 828 354 Q988 285 1100 320 L1100 428 L0 428 Z')
  L('near','近山','天际')
  F('near','east',[1000,263,940,425,'$mountain','bc8aa2'],
    'M602 418 Q684 392 765 388 Q848 380 903 340 Q1002 316 1100 245 L1100 449 L601 435 Z')
  F('near','west',[50,266,237,442,'$mountain','ac7fa7'],
    'M-20 237 Q40 282 129 326 Q243 332 304 373 Q405 373 460 403 L552 421 L0 445 Z')
  L('water','湖面','湖光')
  F('water','base',[500,420,497,722,'f8b6a3','c296b8','$lake','394977'],'M0 418 L1080 418 L1080 720 L0 720 Z')
  L('light','日光倒影','湖光',{clipTo:'water',mode:'screen'})
  add({id:'light.aura',layer:'light',k:'柔光',col:'ffb759',dot:[666,440,117,240],a:.69})
  for(let i=0;i<140;i++){
    const y=401+rnd()*277,t=(y-401)/277,x=667+(rnd()-.5)*(63+223*t),w=5+rnd()*(49+34*t)
    B('light','r'+i,'silk',i%4?'$light':'$pink',1+rnd()*5,lane(x-w/2,y,w),.91-.68*t)
  }
  L('wave','微澜','湖光',{clipTo:'water'})
  for(let i=0;i<86;i++){
    B('wave','w'+i,'hair',i%2?'$mountain':'$rim',.8+rnd()*3,lane(-30+1080*rnd(),420+305*rnd(),36+rnd()*203),.26+rnd()*.4)
  }
  L('boat','小舟','湖光')
  F('boat','body','$night','M512 480 Q567 490 631 476 Q626 488 607 493 L540 494 Q525 491 512 480 Z')
  B('boat','mast','fineliner','$night',2.5,'M574 485 L572 390')
  F('boat','sail',[527,440,578,421,'784965','e69a85'],'M568 396 Q541 449 527 477 Q542 469 569 473 Z')
  F('boat','aft','aa6267','M578 411 Q584 455 606 472 L578 472 Z')
  B('boat','rim','hair','$rim',3,'M518 481 Q574 487 630 475')
  for(let i=0;i<6;i++)B('boat','echo'+i,'silk','514878',4,lane(530+rnd()*16,496+i*5,83-i*10),.66-i*.08)
  for(let i=0;i<4;i++){
    const x=[480,537,565,451][i],y=[234,202,224,265][i],w=[16,10,8,8][i]
    B('boat','gull'+i,'ink','$mountain',2.7,'M'+(x-w)+' '+(y-4)+' Q'+x+' '+(y-5)+' '+x+' '+(y+2)+' Q'+(x+6)+' '+(y-7)+' '+(x+w)+' '+(y-7))
  }
  L('branch','近枝','樱花')
  F('branch','trunk',[137,24,156,301,'211f40','54365d','91506e'],
    'M-6 443 Q36 210 140 188 Q163 150 200 141 Q243 87 403 65 Q237 114 216 151 Q282 147 337 140 Q245 165 200 169 Q132 204 126 226 Q237 192 308 220 Q154 197 96 260 Q27 345 30 487 L0 577 Z')
  const limbs=['M-7 114 Q192 62 316 4','M-5 85 Q278 49 470 119','M113 203 Q211 203 305 102',
    'M0 108 Q103 292 311 288','M77 275 Q325 179 449 219','M0 68 Q282 -11 604 46',
    'M219 44 Q400 78 518 7','M8 198 Q136 70 243 80','M149 134 Q243 27 393 46','M22 365 Q132 285 220 327']
  limbs.forEach((d,i)=>B('branch','twig'+i,'ink','$night',i<2?17:8,d,.95,{pressure:[1,.6,.21,.025]}))
  L('blossom','簇花','樱花')
  for(const [j,d] of limbs.entries()){
    for(let i=0;i<4;i++){
      B('blossom','b'+j+'-'+i,'leaf',['462444','$shadow','cb628b','$blush'][i],48-i*6,d,.92,
        {spacing:.15,scatter:3.1,spin:1,tone:.18})
    }
    B('blossom','lit'+j,'petal','$pink',20,d,.94,{spacing:.39,scatter:5.1})
  }
  L('grass','岸影','前景')
  F('grass','base','$night','M0 524 Q129 544 263 684 L455 726 L0 720 Z')
  for(let i=0;i<3;i++)B('grass','left'+i,'leaf',['542e56','944463','392746'][i],55,'M-10 499 Q217 668 415 742',1,{spacing:.15,scatter:3})
  for(let i=0;i<88;i++){
    const x=800+rnd()*340,y=700+rnd()*96,to=725-(x-792)*rnd()*.78
    B('grass','blade'+i,'hair',i%5?'$night':'503359',5+12*rnd(),'M'+v(x)+' '+v(y)+' Q'+v(x-5)+' '+v(to+35)+' '+v(x-25-rnd()*64)+' '+v(to),1,{pressure:[1,.7,.01]})
  }
  L('petals','浮花','前景')
  B('petals','drift','petal','$pink',23,'M47 88 Q462 691 1067 360',.98,{scatter:7.8,spacing:1.43})
  B('petals','far','petal','ffe3cd',15,'M269 52 Q660 514 1080 91',.76,{scatter:6.6,spacing:1.85})
  B('petals','near','petal','ffaaba',47,'M-12 485 Q469 735 878 569',.87,{scatter:3.8,spacing:2.1})
  B('petals','glints','spark','$light',22,'M605 542 Q697 504 781 471',.84,{spacing:2.2})
  return scene
}
