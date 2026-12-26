// Run from the project with node artworks/lock.js
const { blank, tools, Renderer, png, writePSD } = require('../engine')
const fs = require('node:fs')
const path = require('node:path')
function lock() {
  const art = blank(560, 240, '逆光发束')
  art.background = '21233f'
  art.layers[0].name = '发束'
  art.layers.push({id:'light', name:'发束反光', group:'画稿', clipTo:'ink'})
  art.paths.lock = 'M20 188 C160 156 202 -60 538 65 C286 29 307 238 20 188 Z'
  art.strokes.push(
    tools.fill({id:'base', layer:'ink', d:'@lock',
      col:[98,210,402,15,'6acde8','aca8e6','ffe5f3']}),
    tools.stroke({id:'shade', layer:'ink', lockAlpha:true,
      preset:'fold', w:76, col:'4c488b', opacity:.64,
      d:'M62 190 Q148 196 280 112'}),
    tools.stroke({id:'silk', layer:'light', preset:'sheen', w:67,
      col:'fff9f4', opacity:.85, d:'M92 168 C210 148 246 6 490 56'}),
    tools.stroke({id:'tips', layer:'light', preset:'bundle', w:27,
      col:'dbfcff', opacity:.74, stability:.3,
      points:[[20,188,.35],[126,174,.9],[211,113,1],[381,39,.3],[520,62,.1]]})
  )
  return art
}
module.exports = lock
if (require.main === module) {
  const art = lock()
  const frame = new Renderer(art, 2).render()
  const dir = path.resolve(__dirname, '../../画室/逆光发束')
  fs.mkdirSync(dir, {recursive:true})
  const file = path.join(dir, art.name)
  png(frame.canvas, file+'.png')
  writePSD(frame, file+'.psd')
  fs.writeFileSync(file+'.json', JSON.stringify(art, null, 2))
}
