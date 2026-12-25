import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {createScene} from './scene.js'
import {glider} from './ship.js'
import {district,autonext,SIZE} from './city.mjs'
import {soundscape} from '../src/audio.js'

const $=id=>document.getElementById(id),clamp=T.MathUtils.clamp
const params=new URLSearchParams(location.search)
const randomWorld=()=>crypto.getRandomValues(new Uint32Array(1))[0]%999999
const diff=a=>Math.atan2(Math.sin(a),Math.cos(a))
const names=['Синяя гавань','Алый порт','Янтарный мыс','Лунный залив','Сады тумана']
async function start(){
 const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:true})
 const canvas=renderer.domElement
 document.body.prepend(canvas)
 const world=await createScene(),camera=new T.PerspectiveCamera(62,1,.12,800)
 const ship=glider(world.scene,world.skyMap,world.glowTexture)
 const composer=new EffectComposer(renderer)
 composer.addPass(new RenderPass(world.scene,camera))
 const bloom=new UnrealBloomPass(new T.Vector2(800,450),.345,.33,.91)
 composer.addPass(bloom);composer.addPass(new OutputPass())
 const aa=new ShaderPass(FXAAShader)
 composer.addPass(aa)
 function resize(){
  renderer.setPixelRatio(Math.min(1.35,devicePixelRatio,1920/innerWidth))
  renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight)
  aa.uniforms.resolution.value.set(1/canvas.width,1/canvas.height)
  bloom.setSize(Math.min(1100,innerWidth),Math.min(1100,innerWidth)/camera.aspect)
 }
 resize();addEventListener('resize',resize)
 const pos={x:0,z:0,yaw:0},keys=new Set(),passed=new Map(),audio=soundscape()
 let seed=params.has('world')?Number(params.get('world'))>>>0:randomWorld()
 let time=0,paused=false,auto=false,sound=false,frames=0,speed=0,bank=0,distance=0,gates=0,view=0,elev=0,drag=false,target=null,hops=0,pulse=-80,last=performance.now(),toastUntil=0,camYaw=0
 const stats=params.has('test')?window.stats={}:null
 function notice(s){$('toast').textContent=s;toastUntil=time+2}
 function pause(value){
  paused=value;keys.clear();$('panel').hidden=!value
  if(value){drag=false;audio.pause()}else if(sound)audio.begin()
  last=performance.now()
 }
 function autopilot(on){
  auto=on;target=on&&distance<.1?{i:0,j:-1,dx:0,dz:-1}:null
  $('pilot').classList.toggle('active',on)
  $('pilot').textContent=on?'Ручной режим':'Автопилот'
  if(on){$('drive').hidden=true;notice('Автопилот включён')}
 }
 function reset(id){
  seed=id;passed.clear()
  Object.assign(pos,{x:0,z:5,yaw:0})
  bank=distance=gates=speed=time=camYaw=hops=view=elev=toastUntil=0
  pulse=-90
  world.refresh(pos,seed,passed,true)
  $('seed').textContent='Код мира   /   '+seed
  $('drive').hidden=false;$('hud').hidden=false
  autopilot(false);pause(false)
  try{const url=new URL(location.href);url.searchParams.set('world',seed);history.replaceState(null,'',url)}catch{}
 }
 $('go').onclick=()=>{keys.clear();autopilot(true);notice('WASD   /   Перехватить управление')}
 $('pilot').onclick=()=>autopilot(!auto)
 $('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false)
 $('new').onclick=()=>reset(randomWorld())
 $('home').onclick=()=>reset(seed)
 $('audio').onclick=()=>{sound=!sound;if(sound)audio.begin();else audio.pause();$('audio').textContent=sound?'Звук вкл.':'Звук выкл.'}
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='Escape'){pause(!paused);return}
  if(paused)return
  if(e.code==='KeyG')autopilot(!auto)
  if(e.code==='KeyH')$('hud').hidden=!$('hud').hidden
  if(e.code==='KeyM')$('audio').click()
  if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){
   e.preventDefault();$('drive').hidden=true
   if(auto)autopilot(false)
   keys.add(e.code)
  }
  if(e.code.startsWith('Shift'))keys.add(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){view-=e.movementX*.006;elev=clamp(elev+e.movementY*.007,-.16,.8)}}
 canvas.onlostpointercapture=()=>drag=false
 addEventListener('blur',()=>{keys.clear();drag=false})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&distance>0)pause(true)})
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
  speed*=.64
 }
 const k=(a,b)=>Number(keys.has(a)||keys.has(b))
 function move(dt){
  const boost=k('ShiftLeft','ShiftRight')||time-pulse<1.4
  const turn=auto?direct():k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')
  if(auto)pos.yaw+=clamp(turn*5,-2.4,2.4)*dt
  else pos.yaw+=turn*dt*1.68
  bank=T.MathUtils.damp(bank,clamp(turn*1.4,-1,1),5,dt)
  const drive=k('KeyW','ArrowUp')-k('KeyS','ArrowDown')
  const desired=auto?(boost?39:28)*clamp(1-Math.abs(turn)*.64,.14,1):drive>0?(boost?52:31):drive<0?-13:0
  speed=T.MathUtils.damp(speed,desired,keys.has('Space')?6:auto?3:drive?1.7:.63,dt)
  const x=pos.x,z=pos.z
  pos.x+=Math.sin(pos.yaw)*dt*speed;pos.z-=Math.cos(pos.yaw)*dt*speed
  collide();distance+=Math.hypot(pos.x-x,pos.z-z)
  let rebuild=false
  for(let g of world.nearby){
   if(passed.has(g.id))continue
   const crossed=g.axis?(x-g.x)*(pos.x-g.x)<=0&&x!==pos.x:(z-g.z)*(pos.z-g.z)<=0&&z!==pos.z
   if(crossed&&Math.abs(g.axis?pos.z-g.z:pos.x-g.x)<g.radius*.91){
    gates++;pulse=time;passed.set(g.id,time);rebuild=true
    if(sound)audio.hit(630,.8)
    notice('Ворота  '+String(gates).padStart(2,'0')+'   /   Форсаж')
    if(passed.size>256)passed.delete(passed.keys().next().value)
   }
  }
  world.refresh(pos,seed,passed,rebuild)
 }
 function fly(now){
  let dt=Math.min(.07,Math.max(0,(now-last)/1000));last=now
  if(!paused){
   time+=dt
   move(dt)
   if(!drag){view=T.MathUtils.damp(view,0,4,dt);elev=T.MathUtils.damp(elev,0,4,dt)}
   camYaw+=diff(pos.yaw-camYaw)*(1-Math.exp(-dt*6))
   const angle=camYaw+view,dx=Math.sin(angle),dz=-Math.cos(angle),x=pos.x-world.originX,z=pos.z-world.originZ
   let behind=11.4+speed*.025
   for(let d=1;d<behind;d+=.5){
    const ax=pos.x-d*dx,az=pos.z-d*dz
    const p=world.cache.get(Math.floor(ax/SIZE)+','+Math.floor(az/SIZE))
    if(p&&!p.open&&Math.abs(ax-p.x)<p.w*.5+1&&Math.abs(az-p.z)<p.d*.5+1){
     behind=Math.max(1,d-.5);break
    }
   }
   camera.position.set(x-behind*dx,4.65+elev*9,z-behind*dz)
   camera.lookAt(x+dx*11,2.85-elev*4,z+dz*11)
   camera.rotateZ(-bank*.04)
   camera.fov=T.MathUtils.damp(camera.fov,60+Math.abs(speed)*.22,3,dt);camera.updateProjectionMatrix()
   ship.update(x,z,time,pos.yaw,bank,speed)
   world.update(camera,pos,time,speed,pulse)
   composer.render()
   if(sound)audio.orient(bank,Math.max(6,24-speed*.4))
   const area=district(seed,Math.floor(pos.x/SIZE),Math.floor(pos.z/SIZE))
   $('district').textContent=names[area.kind]+'   /   '+area.number
   $('value').textContent=Math.round(Math.abs(speed)*3.6)
   $('fill').style.width=Math.min(100,Math.abs(speed)*100/52)+'%'
   $('length').textContent=distance<1000?Math.floor(distance)+' м':(distance/1000).toFixed(2)+' км'
   $('count').textContent='Ворота　'+String(gates).padStart(2,'0')
   $('toast').style.opacity=String(clamp((toastUntil-time)*3,0,1))
   $('flash').style.opacity=String(clamp(1-(time-pulse)*1.55,0,1))
   frames++
   if(stats)Object.assign(stats,{ready:true,frames,gates,distance,plots:world.cache.size,seed,auto,x:pos.x,z:pos.z})
   if(frames===1)$('load').hidden=true
  }
  requestAnimationFrame(fly)
 }
 reset(seed);fly(performance.now())
}
start().catch(e=>{console.error(e);$('progress').textContent='Ошибка запуска. Проверьте поддержку WebGL 2.'})
