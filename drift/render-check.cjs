const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

// Count actual submitted geometry, including the mirrored camera, independently
// of the machine's frame rate. Lock the preset and fly a repeatable route.
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:2.5})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
   localStorage.setItem('lucid.drift.quality.touch','balanced')
   Object.defineProperty(navigator,'hardwareConcurrency',{value:8})
   let queue=[],clock=0
   window.requestAnimationFrame=f=>queue.push(f)
   window.tick=(fps=60)=>{
    clock+=1000/fps
    queue.splice(0).forEach(f=>f(clock))
   }
   const gl=WebGL2RenderingContext.prototype
   window.triangles=0
   for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const original=gl[name]
    gl[name]=function(...args){
     const count=name.startsWith('drawArrays')?args[2]:args[1]
     if(args[0]===this.TRIANGLES)window.triangles+=count*(name.endsWith('Instanced')?args.at(-1):1)/3
     return original.apply(this,args)
    }
   }
  })
  const file=pathToFileURL(process.argv[2]||'LUCID-Drift.html')
  for(const portrait of [false,true]){
   await page.setViewportSize(portrait?{width:390,height:844}:{width:844,height:390})
   await page.goto(file.href+'?world=30713&test=1')
   await page.waitForFunction(()=>window.stats?.ready,null,{polling:50,timeout:20000})
   const result=await page.evaluate(()=>{
    for(let i=0;i<21;i++)tick()
    document.querySelector('#pilot').click()
    const watch=new MutationObserver(()=>{})
    watch.observe(document.body,{subtree:true,childList:true,attributes:true})
    let changes=0
    window.triangles=0
    for(let i=0;i<900;i++){
     tick()
     changes+=watch.takeRecords().length
    }
    const canvas=document.querySelector('canvas')
    return {width:canvas.width,height:canvas.height,plots:stats.plots,gates:stats.gates,meters:Math.round(stats.distance),
     triangles:Math.round(triangles/900),changes:changes/900}
   })
   console.log(result)
   assert.deepEqual(errors,[])
   assert.equal(result.plots,81)
   assert.equal(result.width,portrait?631:1367)
   assert.equal(result.height,portrait?1367:631)
   assert.equal(result.gates,6)
   assert.ok(result.meters>530)
   if(process.argv.includes('--report'))continue
   assert.ok(result.triangles>50000&&result.triangles<550000,'Unexpected triangle count on balanced preset')
   assert.ok(result.changes<5,'Too many redundant HUD writes')
  }
  if(process.argv.includes('--report'))return
  const sizes=await page.evaluate(()=>{
   const select=document.getElementById('quality')
   const canvas=document.querySelector('canvas')
   const measure=(mode,fps)=>{
    select.value=mode
    select.dispatchEvent(new Event('change'))
    for(let n=0;n<4*fps;n++)tick(fps)
    return [canvas.width,canvas.height,stats.quality,stats.plots]
   }
   return [measure('auto',45),measure('auto',29),measure('balanced',29)]
  })
  assert.deepEqual(sizes,[[568,1230,'balanced',81],[436,945,'eco',49],[631,1367,'balanced',81]])
  assert.deepEqual(errors,[])
  console.log('PASS both orientations, moderate and sustained load, manual override')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
