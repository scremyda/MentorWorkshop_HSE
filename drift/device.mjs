export const profiles={
 eco:{name:'Эконом',radius:3,budget:460800,dpr:1.12,water:.43,bloom:480,rain:2100,spray:1550,detail:1.6,reach:.64},
 balanced:{name:'Баланс',radius:4,budget:960000,dpr:1.62,water:.68,bloom:816,rain:6800,spray:3200,detail:2.12,reach:.81},
 ultra:{name:'Ультра',radius:5,budget:2073600,dpr:2.45,water:1,bloom:1600,rain:14500,spray:5400,detail:2.8,reach:1}
}
export function display(width,height,dpr,touch,mode){
 const preset=profiles[mode]
 const desktop=!touch&&mode==='ultra'
 const budget=desktop?3686400:preset.budget
 const ratio=Math.min(desktop?1.75:preset.dpr,Math.max(desktop&&width<1600?1.25:1,dpr),Math.sqrt(budget/(width*height)))
 const portrait=Math.max(0,Math.min(1,(1.16-width/height)/.72))
 // Leave enough water under the ship for controls, including short phone screens.
 const lift=touch?Math.max(portrait*Math.min(4.8,2.3+Math.max(0,800-height)/86),Math.max(0,375-height)*.014):0
 return {ratio,portrait,lift,fov:60+portrait*19}
}

// Measure real frame intervals, not the clamped simulation time. Allow time to
// settle after startup and resizes, and require longer evidence for upgrades.
export function autoQuality(start){
 const modes=Object.keys(profiles)
 let index=modes.indexOf(start),warmup=1,elapsed=0,count=0,good=0,slow=0
 let scale=1,sinceUpgrade=Infinity,retry=0
 function reset(){
  warmup=1
  elapsed=count=good=slow=0
 }
 function frame(dt){
  if(dt<=0||dt>.25)return false
  sinceUpgrade+=dt
  retry=Math.max(0,retry-dt)
  if(warmup>0){warmup-=dt;return false}
  elapsed+=dt
  count++
  if(elapsed<1)return false
  const fps=count/elapsed
  elapsed=count=0
  // Keep rain, reflection quality and draw distance when a small change
  // in pixel budget can recover a steady frame rate.
  const floor=index===0?22:scale===1?49:44
  slow=fps<floor?slow+1:0
  good=fps>56?good+1:0
  if(slow>=2){
   if(scale===1&&(fps>=36||index===0))scale=.9
   else if(index>0){index--;scale=1}
   else return false
   // Back off after a failed promotion, even if the cheaper tier runs at 60.
   if(sinceUpgrade<10)retry=60
  }else if(good>=12&&retry===0){
   if(scale<1)scale=1
   else if(index<modes.length-1)index++
   else return false
   sinceUpgrade=0
  }else return false
  reset()
  return true
 }
 return {get mode(){return modes[index]},get scale(){return scale},frame,reset}
}

export function stickVector(dx,dy,radius){
 const r=Math.max(radius,1),length=Math.hypot(dx,dy)
 const factor=length>r?r/length:1
 const x=dx*factor,y=dy*factor
 const turn=Math.sign(x)*Math.max(0,(Math.abs(x)/r-.12)/.88)
 return {x,y,turn,reverse:y/r>.67&&y>Math.abs(x)}
}
