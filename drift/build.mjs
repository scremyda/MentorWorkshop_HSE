import {build} from 'esbuild'
import fs from 'node:fs'
const code=await build({entryPoints:['drift/main.js'],minify:true,bundle:true,write:false,format:'iife',target:'es2022',loader:{'.png':'dataurl'},legalComments:'inline'})
const html=fs.readFileSync('drift/page.html','utf8').replace('/* TOUCH */',()=>fs.readFileSync('drift/touch.css','utf8')).replace('/* DRIFT */',()=>code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('LUCID-Drift.html',html+'\n<!--\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'\n-->')
