const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:1152,height:648}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
   let pending=[],time=0
   window.requestAnimationFrame=f=>pending.push(f)
   window.tick=()=>{
    if(!time)time=performance.now()+100
    time+=1000/30
    pending.splice(0).forEach(f=>f(time))
   }
  })
  for(const orbit of [false,true]){
   if(orbit)await page.setViewportSize({width:1353,height:833})
   await page.goto(pathToFileURL(process.argv[2]||'LUCID-Drift.html').href+'?world=30713&test=1')
   await page.waitForFunction(()=>window.stats?.ready,null,{polling:50,timeout:15000})
   if(orbit){await page.mouse.move(200,300);await page.mouse.down()}
   await page.keyboard.down('KeyW')
   await page.keyboard.down('Shift')
   const result=await page.evaluate(orbit=>{
    const canvas=document.querySelector('canvas'),small=document.createElement('canvas')
    small.width=96;small.height=54
    const ctx=small.getContext('2d',{willReadFrequently:true})
    let peak=0,frame=0,clientX=200,clientY=300,swing=0
    const frames=orbit?720:480
    for(let i=0;i<frames;i++){
     if(orbit){
      clientX+=Math.round(Math.sin(i*.051)*32)
      clientY+=Math.round(Math.cos(i*.054)*8)
      canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX,clientY}))
      swing=Math.max(swing,Math.abs(stats.view||0))
     }
     else if(i%120===0||i%120===40)window.dispatchEvent(new KeyboardEvent(i%120===0?'keydown':'keyup',{code:i%240<120?'KeyA':'KeyD'}))
     tick()
     ctx.drawImage(canvas,0,0,96,54)
     const c=ctx.getImageData(0,0,96,54).data
     let grey=0
     for(let k=0;k<c.length;k+=4){
      // The faulty film pass produces large featureless sRGB 192 rectangles.
      if(c[k]>182&&Math.max(c[k],c[k+1],c[k+2])-Math.min(c[k],c[k+1],c[k+2])<5)grey++
     }
     if(grey>peak){peak=grey;frame=i}
    }
    return {orbit,frames,swing,peak:peak/5184,frame,distance:stats.distance}
   },orbit)
   console.log(result)
   if(orbit)assert.ok(result.swing>1)
   assert.ok(result.distance>60)
   assert.ok(result.peak<.08,'Large flat white or grey flash while turning')
   assert.deepEqual(errors,[])
   if(orbit)await page.mouse.up()
   await page.keyboard.up('Shift')
   await page.keyboard.up('KeyW')
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
