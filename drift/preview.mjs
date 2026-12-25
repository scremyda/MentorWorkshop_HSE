import http from 'node:http'
import fs from 'node:fs'
const web=new URL('../LUCID-Drift.html',import.meta.url)
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)||req.url.split('?')[0]!=='/'){res.writeHead(404).end();return}
 const info=fs.statSync(web)
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':info.size,'X-Content-Type-Options':'nosniff'})
 if(req.method==='HEAD')res.end()
 else fs.createReadStream(web).pipe(res)
})
server.listen(4179,'127.0.0.1')
