const fs=require('node:fs'), path=require('node:path')
const {Renderer,demo,png,inspect,writePSD}=require('./index')
const [source='luna',...args]=process.argv.slice(2)
if(source==='--help'){
  console.log('node engine/cli.js [luna|harbor|lock|blank|文件.json] [--scale 1] [--out 目录] [--region 局部名] [--psd] [--qa] [--json] [--step N]')
  process.exit(0)
}
const options={scale:1}
while(args.length){
  const key=args.shift()
  if(['--qa','--psd','--json'].includes(key))options[key.slice(2)]=true
  else if(['--out','--step','--scale','--region'].includes(key)&&args.length)options[key.slice(2)]=args.shift()
  else throw Error('无效参数 '+key)
}
const scene=source.endsWith('.json')?JSON.parse(fs.readFileSync(source,'utf8').replace(/^\uFEFF/,'')):demo(source)
const dir=path.resolve(options.out||path.join(__dirname,'../../work/render',path.basename(source,'.json')))
if(typeof scene.name!=='string'||!scene.name.trim())throw Error('缺少工程名')
const name=scene.name.replace(/[^\p{L}\p{N}_-]/gu,'_').slice(0,64)
const dest=path.join(dir,name)
if(path.resolve(source)===dest+'.json'&&options.json)throw Error('请选择其他目录，避免覆盖输入工程')
if(options.region){
  if(options.qa||options.json||options.psd)throw Error('局部模式仅输出 PNG')
  const region=scene.structure?.regions?.[options.region]
  if(!Array.isArray(region))throw Error('未定义的区域 '+options.region)
  const renderer=new Renderer(scene,1)
  const crop=renderer.detail(region,Number(options.scale),options.step===undefined?undefined:Number(options.step))
  fs.mkdirSync(dir,{recursive:true})
  png(crop,dest+'-detail.png')
  console.log(dest+'-detail.png',crop.width,crop.height)
  process.exit(0)
}
const r=new Renderer(scene,Number(options.scale))
const f=r.render(options.step===undefined?undefined:Number(options.step))
fs.mkdirSync(dir,{recursive:true})
png(f.canvas,dest+'.png')
if(options.psd)writePSD(f,dest+'.psd')
if(options.json)fs.writeFileSync(dest+'.json',JSON.stringify(scene,null,2))
if(options.qa){
  const report=inspect(r,f,path.join(dir,'检查'))
  if(report.warnings.length){console.warn(report.warnings);process.exitCode=2}
}
console.log(dir,r.w+' × '+r.h,scene.layers.length+' 层',f.count+' 项')
