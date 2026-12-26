const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {mkdirSync}=require('node:fs')

async function run(){
 mkdirSync('tmp',{recursive:true})
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
   let pending=[],time=0
   window.requestAnimationFrame=fn=>pending.push(fn)
   window.step=n=>{
    if(!time)time=performance.now()+100
    for(let i=0;i<n;i++){
     time+=1000/30
     pending.splice(0).forEach(f=>f(time))
    }
   }
  })
  const step=n=>page.evaluate(n=>step(n),n)
  const shot=name=>page.screenshot({path:'tmp/'+name+'.jpg',quality:95})
  const load=async seed=>{
   await page.goto(pathToFileURL('LUCID-Drift.html').href+'?test=1&world='+seed)
   await page.waitForFunction(()=>window.stats?.ready,null,{polling:50,timeout:15000})
   await step(3)
  }
  const pause=()=>page.keyboard.press('Escape')
  const unlocked=()=>page.locator('#paints button:enabled').count()
  await load(30713)
  await pause()
  assert.equal(await unlocked(),1)
  await pause()
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  await step(51)
  await shot('surge')
  await step(180)
  const flight=await page.evaluate(()=>stats)
  console.log(flight)
  assert.ok(flight.combo>=3&&flight.speed*3.6>280)
  await page.keyboard.down('Space')
  await step(25)
  assert.ok(await page.evaluate(()=>stats.speed<1))
  await page.keyboard.up('Space')
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await pause()
  assert.ok(await unlocked()>=4)
  await page.locator('#paints button').nth(2).evaluate(b=>b.click())
  await shot('hangar')
  await load(30713)
  await pause()
  assert.equal(await page.locator('#worn').innerText(),'УЛЬТРАФИОЛЕТ')
  await pause()
  await page.keyboard.down('w')
  await step(55)
  await page.keyboard.up('w')
  await shot('violet')
  for(const seed of [30718,30715,30714,30717]){
   await load(seed)
   await page.keyboard.press('h')
   await page.keyboard.down('w')
   await step(33)
   await page.keyboard.up('w')
   await shot('zone-'+seed)
  }
  await pause()
  assert.equal(await page.locator('#paints button').nth(5).isEnabled(),true)
  assert.deepEqual(errors,[])
  console.log('PASS')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
