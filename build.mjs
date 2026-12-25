import {build} from 'esbuild'
import fs from 'node:fs'
const out=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',loader:{'.png':'dataurl'},legalComments:'inline'})
const html=fs.readFileSync('src/page.html','utf8')
 .replace('COVER_ART',()=>fs.readFileSync('LUCID-cyberpunk.png','base64'))
 .replace('/* APP */',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
const licenses=['three','playwright'].map(p=>fs.readFileSync('node_modules/'+p+'/LICENSE','utf8')).join('\n')
fs.writeFileSync('LUCID.html',html+'\n<!--\n'+'Three.js (MIT) and Rapier 3D (Apache 2.0)\n'+licenses+'\n-->')
console.log('LUCID.html',Math.round(html.length/1024),'KiB')

