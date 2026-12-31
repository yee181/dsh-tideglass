// Run with Node 24+. Writes only to the specified staging directory.
import {stripTypeScriptTypes} from 'node:module'
import {mkdirSync,readFileSync,copyFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
if (!process.argv[2]) throw Error('Provide a staging directory')
const out=resolve(process.argv[2])
mkdirSync(out,{recursive:true})
const text=f=>readFileSync(join(root,f),'utf8')
for(const f of ['package.json','index.js','cordis.patch.yml','icon.svg','README.md','LICENSE','THIRD-PARTY-NOTICES.txt'])
  copyFileSync(join(root,f),join(out,f))
const art=Array.from({length:4},(_,i)=>Object.fromEntries(['light','dark'].map(m=>[
  m,'data:image/webp;base64,'+readFileSync(join(root,'art',i+m[0]+'.webp')).toString('base64')
])))
const client = [
  'window.__ModuleLoader__.load({id:"dsh-tideglass",factory(require){',
  '"use strict"; const React = require("react");',
  'const art='+JSON.stringify(art)+';',
  'const css='+JSON.stringify(['glass.css','panel.css','motion.css'].map(text).join('\n'))+';',
  'const optics=(()=>{',
  stripTypeScriptTypes(text('vendor/engine.ts')).replace(/^export /gm,''),
  'return {getGlassEngine,stepSpring,SPRINGS}})();',
  ...['palette.js','optics.js','motion.js','lens.js','panel.js','theme.js'].map(text),
  'return { [Symbol.toStringTag]:"Module", inject:["slots","theme"], apply };',
  '}});'
].join('\n')
writeFileSync(join(out,'client.js'),client)
