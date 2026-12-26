import {label} from './hud.js'
import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {film,bloomThreshold} from './film.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {createScene} from './scene.js'
import {glider} from './ship.js'
import {district,autonext,SIZE} from './city.mjs'
import {velocity,gateHit,runStats,passGate,limit,streakWindow} from './flight.mjs'
import {controls} from './controls.js'
import {profiles,display,autoQuality} from './device.mjs'
import {hangar} from './hangar.js'
import {soundscape} from '../src/audio.js'

const $=id=>document.getElementById(id),clamp=T.MathUtils.clamp
const params=new URLSearchParams(location.search)
const randomWorld=()=>crypto.getRandomValues(new Uint32Array(1))[0]%999999
const diff=a=>Math.atan2(Math.sin(a),Math.cos(a))
const names=['Синяя гавань','Алый порт','Янтарный мыс','Лунный залив','Сады тумана']
const touch=params.has('touch')?params.get('touch')==='1':
 navigator.maxTouchPoints>0&&(matchMedia('(pointer: coarse)').matches||matchMedia('(any-pointer: coarse)').matches)
document.body.classList.toggle('touch',touch)
async function start(){
 const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false})
 const canvas=renderer.domElement
 document.body.prepend(canvas)
 // Some GPUs expose MSAA for 8-bit colour only. Check both attachments used by Three.
 const gl=renderer.getContext()
 const counts=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)??[]
 const rgba=counts(gl.RGBA16F),depth=counts(gl.DEPTH_COMPONENT24)
 const supported=[4,2].filter(n=>rgba.includes(n)&&depth.includes(n))
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const samples=touch||!hdr?0:(supported[0]??0)
 const qualityKey='lucid.drift.quality.'+(touch?'touch':'desktop')
 const selector=$('quality')
 try{
  const pref=localStorage.getItem(qualityKey)
  if(Object.hasOwn(profiles,pref))selector.value=pref
 }catch{}
 const initial=touch?(navigator.hardwareConcurrency<=4||!hdr?'eco':'balanced'):'ultra'
 const adaptive=autoQuality(initial)
 const mode=()=>selector.value==='auto'?adaptive.mode:selector.value
 const preset=()=>profiles[mode()]
 const world=await createScene(samples?supported.at(-1):0,preset(),hdr,touch)
 const camera=new T.PerspectiveCamera(62,1,.12,800)
 camera.layers.enable(1)
 const ship=glider(world.scene,hdr?world.skyMap:null,world.glowTexture)
 const rewards=hangar(color=>{ship.paint(color);world.paint(color)})
 const composer=new EffectComposer(renderer,new T.WebGLRenderTarget(1,1,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType
 }))
 composer.readBuffer.samples=samples
 composer.addPass(new RenderPass(world.scene,camera))
 const bloom=new UnrealBloomPass(new T.Vector2(800,450),.35,.37,.69)
 for(const target of [bloom.renderTargetBright,...bloom.renderTargetsHorizontal,...bloom.renderTargetsVertical]){
  target.depthBuffer=false
  if(!hdr)target.texture.type=T.UnsignedByteType
 }
 if(!hdr)bloom.threshold=.36
 bloom.materialHighPassFilter.fragmentShader=bloomThreshold
 const grade=new ShaderPass(film)
 const aa=samples<2?new ShaderPass(FXAAShader):null
 grade.needsSwap=!!aa
 composer.addPass(bloom)
 composer.addPass(grade)
 if(aa){
  // Grading and FXAA each swap once. Only the already tone-mapped output
  // occupies this buffer. The scene, bloom and reflections retain HDR.
  composer.writeBuffer.depthBuffer=false
  composer.writeBuffer.texture.type=T.UnsignedByteType
  composer.addPass(aa)
 }
 let layout
 function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  layout=display(w,h,devicePixelRatio,touch,mode())
  const scale=touch&&selector.value==='auto'?adaptive.scale:1
  renderer.setDrawingBufferSize(w,h,layout.ratio*scale)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  composer.setSize(canvas.width,canvas.height)
  if(aa)aa.uniforms.resolution.value.set(1/canvas.width,1/canvas.height)
  const ratio=Math.min(1,preset().bloom/Math.max(canvas.width,canvas.height))
  bloom.setSize(Math.round(canvas.width*ratio),Math.round(canvas.height*ratio))
  world.resize(canvas.width,canvas.height,preset())
  adaptive.reset()
 }
 let activePreset
 function applyQuality(){
  if(activePreset!==preset()){
   activePreset=preset()
   world.quality(activePreset)
   ship.quality(activePreset)
  }
  $('quality-current').textContent=selector.value==='auto'?preset().name:''
  resize()
 }
 selector.onchange=()=>{
  try{localStorage.setItem(qualityKey,selector.value)}catch{}
  applyQuality()
 }
 applyQuality()
 camera.fov=layout.fov
 const pos={x:0,z:0,yaw:0},keys=new Set(),passed=new Map(),audio=soundscape()
 let seed=params.has('world')?Number(params.get('world'))>>>0:randomWorld()
 let run=runStats(),chase=11.4
 let time=0,paused=false,auto=false,sound=false,frames=0,speed=0,bank=0,distance=0,view=0,elev=0,target=null,hops=0,pulse=-80,last=performance.now(),toastUntil=0,camYaw=0
 const stats=params.has('test')?window.stats={}:null
 function manual(){
  $('drive').hidden=true
  if(auto)autopilot(false)
 }
 const pad=controls(canvas,{
  manual,paused:()=>paused,
  look:(dx,dy)=>{view-=dx;elev=clamp(elev+dy,-.16,.8)}
 })
 function release(){keys.clear();pad.clear()}
 addEventListener('resize',()=>{release();resize()})
 function notice(s){$('toast').textContent=s;toastUntil=time+2}
 function pause(value){
  paused=value;release();$('panel').hidden=!value
  if(value){audio.pause();rewards.menu();$('panel').scrollTop=0}else if(sound)audio.begin()
  last=performance.now()
 }
 function autopilot(on){
  if(on)release()
  auto=on;target=on&&distance<.1?{i:0,j:-1,dx:0,dz:-1}:null
  $('pilot').classList.toggle('active',on)
  $('pilot').textContent=on?(touch?'Вручную':'Ручной режим'):'Автопилот'
  $('pilot').setAttribute('aria-pressed',String(on))
  if(on){$('drive').hidden=true;notice('Автопилот включён')}
 }
 function reset(id){
  seed=id;passed.clear()
  Object.assign(pos,{x:0,z:5,yaw:0})
  rewards.reset();run=runStats();chase=11.4
  bank=distance=speed=time=camYaw=hops=view=elev=toastUntil=0
  pulse=-90
  world.refresh(pos,seed,passed,true)
  $('seed').textContent='Код мира   /   '+seed
  $('drive').hidden=false;$('hud').hidden=false
  autopilot(false);pause(false)
  try{const url=new URL(location.href);url.searchParams.set('world',seed);history.replaceState(null,'',url)}catch{}
 }
 $('go').onclick=()=>{autopilot(true);notice(touch?'Коснись газа или джойстика для управления':'WASD   /   Перехватить управление')}
 $('pilot').onclick=()=>autopilot(!auto)
 $('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false)
 $('new').onclick=()=>reset(randomWorld())
 $('home').onclick=()=>reset(seed)
 $('audio').onclick=()=>{sound=!sound;if(sound)audio.begin();else audio.pause();$('audio').setAttribute('aria-pressed',String(sound));$('sound-label').textContent=sound?'Звук вкл.':'Звук выкл.'}
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='Escape'){pause(!paused);return}
  if(paused)return
  if(e.code==='KeyG')autopilot(!auto)
  if(e.code==='KeyH'&&!touch)$('hud').hidden=!$('hud').hidden
  if(e.code==='KeyM')$('audio').click()
  if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){
   e.preventDefault();manual()
   keys.add(e.code)
  }
  if(e.code.startsWith('Shift'))keys.add(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   release()
   if(distance>0)pause(true)
  }
 })
 function direct(){
  if(!target){
   const i=Math.round(pos.x/SIZE),j=Math.round(pos.z/SIZE)
   const x=i*SIZE-pos.x,z=j*SIZE-pos.z
   let dx=0,dz=0
   if(Math.abs(x)>Math.abs(z))dx=Math.sign(x)
   else dz=Math.sign(z)||-1
   target={i,j,dx,dz}
  }
  const d=Math.hypot(pos.x-target.i*SIZE,pos.z-target.j*SIZE)
  if(d<8){
   const {i,j,dx,dz}=target
   const step=autonext(seed,i,j,dx,dz,hops++)
   target={i:i+step.dx,j:j+step.dz,...step}
  }
  return diff(Math.atan2(target.i*SIZE-pos.x,pos.z-target.j*SIZE)-pos.yaw)
 }
 function collide(){
  const p=world.cache.get(Math.floor(pos.x/SIZE)+','+Math.floor(pos.z/SIZE))
  if(!p)return
  const dx=pos.x-p.x,dz=pos.z-p.z
  const xx=p.w*.5+2-Math.abs(dx),zz=p.d*.5+2-Math.abs(dz)
  if(p.open){
   const d=Math.hypot(dx,dz)
   if(!p.style||d>6.5)return
   pos.x=p.x+dx/(d||1)*6.5;pos.z=p.z+dz/(d||1)*6.5
  }else{
   if(xx<=0||zz<=0)return
   if(xx<zz)pos.x+=Math.sign(dx)*xx;else pos.z+=Math.sign(dz)*zz
  }
  if(auto){target=null;pos.yaw+=.04}
  run.combo=0;run.boostEnd=0;run.last=-Infinity
  speed*=.55
 }
 const k=(a,b)=>Number(keys.has(a)||keys.has(b))
 function move(dt){
  const {gas,boost,reverse,brake,turn:steer}=pad.state
  const shift=boost||k('ShiftLeft','ShiftRight')
  const turn=auto?direct():clamp(steer+k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),-1,1)
  if(auto)pos.yaw+=clamp(turn*5,-2.4,2.4)*dt
  else pos.yaw+=turn*dt*(1.8+Math.abs(speed)*.009)
  bank=T.MathUtils.damp(bank,clamp(turn*1.4,-1,1),5,dt)
  const drive=gas||boost?1:reverse?-1:k('KeyW','ArrowUp')-k('KeyS','ArrowDown')
  if(time-run.last>streakWindow)run.combo=0
  speed=velocity(speed,dt,{auto,turn,thrust:drive,shift,brake:brake||keys.has('Space'),surge:time<run.boostEnd,combo:run.combo})
  const x=pos.x,z=pos.z
  pos.x+=Math.sin(pos.yaw)*dt*speed;pos.z-=Math.cos(pos.yaw)*dt*speed
  collide();distance+=Math.hypot(pos.x-x,pos.z-z)
  let rebuild=false
  for(let g of world.nearby){
   if(passed.has(g.id))continue
   if(gateHit(g,x,z,pos.x,pos.z)){
    passGate(run,time)
    pulse=time;passed.set(g.id,time);rebuild=true
    if(sound)audio.hit(580+Math.min(run.combo,5)*84,.68)
    toastUntil=0
    if(passed.size>256)passed.delete(passed.keys().next().value)
   }
  }
  world.refresh(pos,seed,passed,rebuild)
 }
 function fly(now){
  const interval=(now-last)/1000
  const dt=clamp(interval,0,.07);last=now
  if(!paused){
   if(touch&&selector.value==='auto'&&adaptive.frame(interval))applyQuality()
   time+=dt
   move(dt)
   if(!pad.looking){view=T.MathUtils.damp(view,0,4,dt);elev=T.MathUtils.damp(elev,0,4,dt)}
   camYaw+=diff(pos.yaw-camYaw)*(1-Math.exp(-dt*6))
   const angle=camYaw+view,dx=Math.sin(angle),dz=-Math.cos(angle),x=pos.x-world.originX,z=pos.z-world.originZ
   const trail=11.4+layout.portrait*2.3+Math.min(1.72,speed*.025)
   let behind=trail
   for(let d=1;d<behind;d+=.5){
    const ax=pos.x-d*dx,az=pos.z-d*dz
    const p=world.cache.get(Math.floor(ax/SIZE)+','+Math.floor(az/SIZE))
    if(p&&(p.open?p.style&&Math.hypot(ax-p.x,az-p.z)<5.9:
      Math.abs(ax-p.x)<p.w*.5+1.5&&Math.abs(az-p.z)<p.d*.5+1.5)){
     behind=Math.max(1,d-.5);break
    }
   }
   chase=Math.min(behind,T.MathUtils.damp(chase,trail,5,dt))
   const room=T.MathUtils.smoothstep(chase,1,10),ahead=room*11
   camera.position.set(x-chase*dx,4.65+layout.portrait*1.46+elev*9+(1-room)*2,z-chase*dz)
   camera.lookAt(x+dx*ahead,1.12+1.73*room-elev*4-layout.lift*room,z+dz*ahead)
   camera.rotateZ(-bank*.04)
   camera.fov=T.MathUtils.damp(camera.fov,layout.fov+Math.abs(speed)*(.19-.065*layout.portrait),4,dt);camera.updateProjectionMatrix()
   ship.update(x,z,time,pos.yaw,bank,speed,canvas.height)
   // Align zone boundaries with the blocks, away from the centre of each canal.
   const area=district(seed,Math.round(pos.x/SIZE),Math.round(pos.z/SIZE))
   world.update(camera,pos,time,speed,area.kind)
   grade.uniforms.rush.value=T.MathUtils.smoothstep(speed,52,limit)
   composer.render()
   if(sound)audio.orient(bank,Math.max(6,24-speed*.4))
   rewards.update(run,distance,speed,area.kind,time)
   label('district',names[area.kind]+'   /   '+area.number)
   label('value',Math.round(Math.abs(speed)*3.6))
   $('fill').style.transform='scaleX('+Math.min(1,Math.abs(speed)/limit).toFixed(3)+')'
   label('length',distance<1000?Math.floor(distance)+' м':(distance/1000).toFixed(2)+' км')
   label('count','Ворота　'+String(run.gates).padStart(2,'0'))
   $('toast').style.opacity=String(clamp((toastUntil-time)*3,0,1))
   $('flash').style.opacity=String(clamp(1-(time-pulse)*1.55,0,1))
   frames++
   if(stats)Object.assign(stats,{ready:true,frames,gates:run.gates,combo:run.combo,speed,distance,plots:world.cache.size,seed,auto,touch,quality:mode(),view,yaw:pos.yaw,x:pos.x,z:pos.z})
   if(frames===1)$('load').hidden=true
  }
  requestAnimationFrame(fly)
 }
 reset(seed);fly(performance.now())
}
start().catch(e=>{console.error(e);$('progress').textContent='Ошибка запуска. Проверьте поддержку WebGL 2.'})
