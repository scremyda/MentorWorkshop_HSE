const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {mkdirSync}=require('node:fs')

// Use fixed simulation steps instead of wall time so screenshots match across builds.
async function run(){
 const file=pathToFileURL(process.argv[2]||'LUCID-Drift.html')
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
   let pending=[],clock=0
   window.requestAnimationFrame=fn=>pending.push(fn)
   window.step=n=>{
    for(let i=0;i<n;i++){
     if(!clock)clock=performance.now()+100
     clock+=1000/60
     pending.splice(0).forEach(fn=>fn(clock))
    }
   }
  })
  const load=async seed=>{
   await page.goto(file.href+'?test=1&world='+seed)
   await page.waitForFunction(()=>window.stats?.ready,null,{polling:50,timeout:15000})
   await page.evaluate(()=>step(15))
   assert.deepEqual(errors,[])
  }
  await load(30713)
  await page.keyboard.press('h')
  const result=await page.evaluate(()=>{
   const canvas=document.querySelector('canvas')
   const crop=document.createElement('canvas')
   crop.width=530
   crop.height=54
   const ctx=crop.getContext('2d',{willReadFrequently:true})
   let previous,pairs=0,jumps=0
   for(let i=0;i<7;i++){
    step(1)
    ctx.drawImage(canvas,455*canvas.width/1440,424*canvas.height/810,
      530*canvas.width/1440,54*canvas.height/810,0,0,530,54)
    const {data}=ctx.getImageData(0,0,530,54)
    if(previous)for(let k=0;k<data.length;k+=4){
     const delta=.2126*(data[k]-previous[k])+.7152*(data[k+1]-previous[k+1])+.0722*(data[k+2]-previous[k+2])
     pairs++
     if(Math.abs(delta)>25)jumps++
    }
    previous=data
   }
   return {pairs,jumps,ratio:jumps/pairs,signal:previous.some((v,i)=>i%4!==3&&v>64)}
  })
  console.log('Distant water, consecutive frames at 60 Hz',result)
  assert.ok(result.signal,'Blank frame')
  assert.ok(result.ratio<.01,'Excessive flashes on distant water')
  mkdirSync('tmp',{recursive:true})
  for(const [name,n] of [['canal',138],['crossing',360],['harbour',330]]){
   await page.evaluate(n=>{
    if(!stats.auto)document.querySelector('#go').click()
    step(n)
   },n)
   await page.screenshot({path:'tmp/drift-'+name+'.png'})
  }
  assert.ok(await page.evaluate(()=>stats.gates>=4&&stats.distance>370))
  // No beacon instances at spawn in this seed. Also exercise the FXAA fallback.
  await page.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype,original=proto.getInternalformatParameter
   proto.getInternalformatParameter=function(...args){
    if(args[1]===this.RGBA16F&&args[2]===this.SAMPLES)return new Int32Array(0)
    return original.apply(this,args)
   }
  })
  await page.setViewportSize({width:1024,height:640})
  await load(340)
  await page.setViewportSize({width:1280,height:720})
  await page.evaluate(()=>step(4))
  assert.deepEqual(errors,[])
  console.log('PASS')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
