// Self-contained HTML. Bundle only known local sources, never execute an imported project.
const fs=require('node:fs'),path=require('node:path')
const {demo,blank,compile}=require('./index')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const modules=['../core','./library','./tips','./tools','./color','./brushes','./scene','./renderer','./psd']
const shared=modules.map(name=>{
  let src=read(name+'.js')
  if(name==='../core') src=src.replace('if(node)module.exports=','module.exports=')
  return 'define('+JSON.stringify(name)+',(module,require)=>{\n'+src+'\n})'
}).join('\n')
const [source,output]=process.argv.slice(2)
if(source&&!output)throw Error('自定义打包需要输入 JSON 和输出 HTML 路径')
if(source&&(!/\.json$/i.test(source)||!/\.html?$/i.test(output)))throw Error('需指定 .json 输入与 .html 输出')
const scenes=source ? {project:JSON.parse(fs.readFileSync(source,'utf8').replace(/^\uFEFF/,''))}
                    : {luna:demo('luna'),harbor:demo('harbor'),lock:demo('lock')}
scenes.blank=blank()
for(const scene of Object.values(scenes))compile(scene)
const docs=JSON.stringify(scenes).replace(/</g,'\\u003c')
const bundle='const modules=new Map(); function define(id,fn){ const m={};fn(m,k=>modules.get(k));modules.set(id,m.exports) }\n'+shared+'\nconst examples='+docs+';\n'+read('ui.js').replace('/*TOOL_UI*/',()=>read('brush-ui.js'))
const notices=['ag-psd','pako','base64-js'].map(pkg=>pkg+'\n'+read('../node_modules/'+pkg+'/LICENSE')).join('\n')
const vendor='/*\n'+notices+'\n*/\n'+read('../node_modules/ag-psd/dist/bundle.js')
const html=read('studio.html').replace('/*APP*/',()=>vendor+'\n;\n'+bundle)
const target=output?path.resolve(output):path.join(__dirname,'../../代码画室.html')
fs.mkdirSync(path.dirname(target),{recursive:true})
fs.writeFileSync(target,html.replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'').trimEnd()+'\n')
console.log(target)
