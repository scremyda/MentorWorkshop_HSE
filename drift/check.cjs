const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
assert.ok(fs.existsSync('LUCID-Drift.html'))
fs.mkdirSync('tmp',{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:810}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text().slice(0,400))}})
 const url=process.argv.includes('--live')?'https://scremyda.github.io/MentorWorkshop_HSE/':require('url').pathToFileURL(process.cwd()+'/LUCID-Drift.html').href
 await p.goto(url+'?world='+(process.argv[2]||30713)+'&test=1')
 const shot=name=>p.screenshot({path:'tmp/drift-'+name+'.jpg',quality:95})
 await p.waitForFunction(()=>window.stats?.ready,null,{timeout:12000})
 await p.waitForTimeout(500);await shot('start')
 if(process.argv.includes('--quick'))return
 await p.click('#go')
 await p.waitForTimeout(2300)
 assert.ok(await p.evaluate(()=>stats.gates>=1))
 await shot('flying')
 const results=await p.evaluate(async()=>{const now=performance.now(),n=stats.frames;await new Promise(r=>setTimeout(r,30000));return {...stats,fps:(stats.frames-n)*1000/(performance.now()-now)}})
 console.log(results)
 assert.ok(results.distance>400&&results.gates>1&&results.plots===121)
 await shot('auto')
 await p.keyboard.press('g');await p.keyboard.down('w');await p.waitForTimeout(800);await p.keyboard.up('w')
 await p.keyboard.press('Escape');await p.waitForSelector('#panel',{state:'visible'})
 await p.click('#home');await p.waitForTimeout(400)
 assert.equal(await p.evaluate(()=>stats.distance),0)
 await p.click('#pause');await p.click('#new');await p.waitForTimeout(300)
 assert.notEqual(await p.evaluate(()=>stats.seed),results.seed)
 await shot('new');assert.deepEqual(errors,[]);console.log('PASS')
 }finally{await b.close()}
})()
