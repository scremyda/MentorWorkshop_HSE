const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),{pathToFileURL}=require('url')
const file='LUCID.html'
assert.ok(fs.existsSync(file),'Build missing')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-timer-throttling']})
 try {
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text());errors.push(msg.text())}})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(pathToFileURL(process.cwd()+'/'+file).href+'#stats')
 const wait=fn=>p.waitForFunction(fn,undefined,{timeout:18000})
 const shot=name=>p.screenshot({path:'test/'+name+'.jpg',quality:92})
 await wait(()=>window.stats?.ready)
 console.log(await p.evaluate(()=>stats))
 await shot('menu')
 if(process.argv.includes('--menu'))return
 const key=k=>p.keyboard.press(k), hold=async(k,fn)=>{await p.keyboard.down(k);await wait(fn);await p.keyboard.up(k)}
 await key('Enter');await wait(()=>stats.playing);await p.waitForTimeout(700);await shot('before')
 if(process.argv.includes('--perf')){
  await p.keyboard.down('ArrowRight')
  const start=await p.evaluate(()=>[performance.now(),stats.frames])
  const t=Date.now()
  for(let i=0;i<120;i++){
   const k=i%2?'s':'w'
   await p.keyboard.down(k);await p.waitForTimeout(Math.max(0,t+(i+1)*250-Date.now()));await p.keyboard.up(k)
  }
  const report=await p.evaluate(([t,n])=>({ms:performance.now()-t,rendered:stats.frames-n,...stats}),start)
  console.log({...report,fps:report.rendered*1000/report.ms,browser:browser.version()})
  assert.deepEqual(errors,[]);assert.ok(report.rendered>900);return
 }
 await key('Escape');await wait(()=>!stats.playing)
 const position=()=>p.evaluate(()=>[stats.x,stats.y,stats.z,stats.angle])
 const paused=await position();await p.keyboard.down('w');await p.waitForTimeout(750);await p.keyboard.up('w')
 assert.deepEqual(await position(),paused)
 assert.equal(await p.evaluate(()=>stats.stage),0)
 await key('Enter');await wait(()=>stats.playing)
 await hold('w',()=>stats.falls>0)
 await hold('ArrowRight',()=>stats.angle>2.2);await wait(()=>stats.stage===1)
 await hold('ArrowLeft',()=>stats.angle<.04)
 await hold('d',()=>stats.falls>1)
 assert.equal(await p.evaluate(()=>stats.stage),1)
 await p.waitForTimeout(300);await shot('bridge')
 await hold('w',()=>stats.z<1.35);await key('e');await wait(()=>stats.touched)
 await hold('ArrowLeft',()=>stats.angle< -1.48)
 await p.waitForTimeout(300);await shot('stair')
 await hold('ArrowRight',()=>stats.angle>0);await wait(()=>stats.stage===2)
 await hold('ArrowLeft',()=>stats.angle< -1.51)
 await hold('w',()=>stats.x< -18);await wait(()=>stats.y>6)
 await hold('ArrowRight',()=>stats.angle>1.22)
 await p.waitForTimeout(400);await shot('top')
 await hold('ArrowLeft',()=>stats.angle< -1.05);await wait(()=>stats.stage===3)
 await p.keyboard.down('ArrowRight');await wait(()=>stats.angle>1.52);await p.keyboard.up('ArrowRight')
 await hold('w',()=>stats.x>-.4);await hold('ArrowLeft',()=>stats.angle<.025)
 await shot('open');await hold('w',()=>stats.finished)
 await p.waitForTimeout(1500);await shot('end')
 await p.click('#reset');await wait(()=>stats.stage===0&&!stats.finished)
 assert.equal(await p.evaluate(()=>stats.touched),false)
 await hold('ArrowRight',()=>stats.angle>2.4);await wait(()=>stats.stage===1)
 assert.deepEqual(errors,[]);console.log('PASS',await p.evaluate(()=>stats))
 }catch(e){const p=browser.contexts()[0].pages()[0]; console.error(await p.evaluate(()=>window.stats));await p.screenshot({path:'test/failure.jpg'});throw e}finally{await browser.close()}
})()
