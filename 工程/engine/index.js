const {Renderer}=require('./renderer')
const {compile}=require('./scene')
const {presets}=require('./brushes')
const output=require('./output')
function blank(width=960,height=720,name='新画布'){
  return {format:'code-art/1',width,height,name,background:'ffffff',palette:{ink:'263555'},
    paths:{},layers:[{id:'ink',name:'线稿',group:'画稿'}],strokes:[]}
}
function demo(name){
  if(name==='lock')return require('../artworks/lock')()
  if(name==='harbor')return require('../artworks/harbor')()
  if(name==='luna')return require('../artworks/luna')()
  if(name==='blank')return blank()
  throw Error('未知示例 '+name)
}
module.exports={adjustColor:require('./color').adjustColor,tools:require("./tools"),catalog:require("./library").catalog,Renderer,blank,compile,presets,demo,...output}
