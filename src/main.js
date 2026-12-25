import * as T from 'three'
import {Dream} from './dream.mjs'
import {createWorld} from './world'
import {physics} from './physics'
import {soundscape} from './audio'
const $=id=>document.getElementById(id)
async function init(){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement
 document.body.prepend(canvas)
 const camera=new T.PerspectiveCamera(63,1,.06,220)
 function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.25,1920/w))
  renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 const [world,phys]=await Promise.all([createWorld(renderer,camera),physics()])
 const dream=new Dream(),audio=soundscape(),keys=new Set()
 let playing=false,finished=false,free=false,muted=false,falls=0,t=0,angle=0,pitch=.065,accum=0,pulse=-99,top=false,jump=false,frames=0,last=performance.now(),since=0,landed=false
 const debug=location.hash==='#stats'?(window.stats={}):null
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 const button=$('start'),menu=$('menu')
 function freeze(end=false){
  playing=false;finished=end;keys.clear();jump=false
  audio.pause();document.exitPointerLock?.()
  $('label').textContent=end?'03 / 03     ·     Пробуждение':'Сон приостановлен'
  $('sub').textContent=end?'Ты открыл все три пути. Город остался во сне.':'Мир меняется, пока ты не смотришь.'
  $('dot').hidden=true;$('hint').textContent=''
  menu.className='fill '+(end?'end':'pause');menu.hidden=false
  $('reset').hidden=false;button.textContent=end?'Вернуться на площадь':'Продолжить'
 }
 function go(reset=false){
  if(playing||button.disabled)return
  if(reset){
   dream.reset();top=free=landed=false;angle=0;pitch=.065;pulse=-99;falls=0;phys.spawn(0,17)
  }else if(finished){free=true;phys.spawn(0,1);angle=0;pitch=.065}
  document.activeElement.blur()
  menu.hidden=true;$('dot').hidden=false;finished=false;playing=true;since=t;last=performance.now()
  if(!muted)audio.begin()
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 button.disabled=false;button.textContent='Войти в сон'
 button.onclick=()=>go()
 $('reset').onclick=()=>go(true)
 $('sound').onclick=()=>{
  muted=!muted;$('sound').textContent=muted?'×　 ЗВУК ВЫКЛ':'◖)))　 ЗВУК ВКЛ'
  $('sound').blur()
 }
 canvas.onclick=()=>{if(playing&&!document.pointerLockElement)canvas.requestPointerLock()?.catch(()=>{})}
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing)freeze()})
 window.addEventListener('blur',()=>{if(playing)freeze()})
 document.addEventListener('mousemove',e=>{
  if(playing&&(document.pointerLockElement||e.buttons===1)){
   angle+=e.movementX*.0021;pitch-=e.movementY*.0021
  }
 })
 const nearby=p=>Math.hypot(p.x,p.z+3)<5.45&&p.y<2.7
 document.addEventListener('keydown',e=>{
  if(e.repeat)return
  if(!playing){if(e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();go()}return}
  keys.add(e.code)
  if(e.code==='Escape')freeze()
  if(e.code==='Space')jump=true
  if(e.code==='KeyE'&&dream.stage===1&&!dream.touched&&nearby(phys.position())){
   dream.touch();pulse=since=t;audio.hit(560,1.2)
  }
 })
 document.addEventListener('keyup',e=>keys.delete(e.code))
 const held=k=>Number(keys.has(k))
 function move(dt){
  angle+=(held('ArrowRight')-held('ArrowLeft'))*dt*1.68
  pitch+=(held('ArrowUp')-held('ArrowDown'))*dt*1.2
  pitch=T.MathUtils.clamp(pitch,-1.47,1.47)
  const f=held('KeyW')-held('KeyS'),r=held('KeyD')-held('KeyA')
  const speed=(held('ShiftLeft')?7.5:4.8)/Math.max(1,Math.hypot(f,r)),s=Math.sin(angle),c=Math.cos(angle)
  accum+=dt
  while(accum>=1/60){
   const p=phys.step(dream.stage,(s*f+c*r)*speed,(s*r-c*f)*speed,jump)
   jump=false;accum-=1/60
   if(p.z<1.65&&p.z>-5.5&&Math.abs(p.x)<6&&p.y>.8)landed=true
   if(p.y<.12){
    falls++;dream.forget();audio.hit(110)
    if(top&&dream.stage===2){phys.spawn(-19,0,6);angle=1.42;pitch=-.19}
    else {phys.spawn(0,landed?1:17);angle=0;pitch=.065}
   }
   if(dream.stage===3&&!free&&p.z< -3.1&&Math.abs(p.x)<1.9){freeze(true);return}
  }
 }
 function advance(p,dt){
  const s=dream.stage
  if(s===3)return
  if(s===2&&p.x< -17&&p.y>=6.6)top=true
  const near=s===0?p.z>=13.8 : s===1?landed&&p.x<5&&p.z<2.25 : top&&p.x< -16.5&&p.y>6
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  dream.tick(dt,{near,visible:frustum.intersectsBox(world.targets[s])})
  if(s!==dream.stage){audio.hit([190,255,410][s],1.25);since=t}
 }
 function guide(p){
  const s=dream.stage,age=t-since
  if(free)return ''
  if(!document.pointerLockElement&&age<4)return 'Зажми левую кнопку мыши для обзора или используй стрелки'
  if(s===1&&!dream.touched&&nearby(p))return 'E　 Коснуться сферы'
  if(age<1.5)return ''
  if(s===0)return age>5?'Попробуй отвести взгляд от воды на секунду':'В воде виден путь. Где он на самом деле?'
  if(s===1&&!dream.touched)return 'Подойди к сфере'
  if(s===1)return dream.seen?'Теперь отвернись от лестницы':'Посмотри на обрыв лестницы слева от кольца'
  if(s===2)return p.x>=-16.5||p.y<=6?'Поднимись на верхнюю площадку':dream.seen?'Отвернись от кольца':'Посмотри на кольцо с верхней площадки'
  return 'Спустись и пройди сквозь кольцо'
 }
 function frame(now){
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now
  if(playing){t+=dt;move(dt)}
  const p=phys.position()
  if(playing||frames===0||finished&&world.scene.visible){
   world.scene.visible=true
   camera.position.set(p.x,p.y+.78,p.z)
   camera.rotation.set(pitch,-angle,0,'YXZ');camera.updateMatrixWorld()
   if(playing){
    advance(p,dt)
    const text=guide(p);if($('hint').textContent!==text)$('hint').textContent=text
    audio.orient(Math.atan2(12-p.x,p.z-3)-angle,Math.hypot(12-p.x,p.z-3))
   }
   world.update(t,dream,pulse,top,finished)
   renderer.render(world.scene,camera);frames++
   world.scene.visible=!finished
  }
  if(debug)Object.assign(debug,{ready:true,playing,finished,falls,angle,frames,stage:dream.stage,touched:dream.touched,x:p.x,y:p.y,z:p.z,seen:dream.seen})
  requestAnimationFrame(frame)
 }
 frame(last)
}
init().catch(e=>{console.error(e);$('sub').textContent='Не удалось открыть сцену. Проверь поддержку WebGL 2 в Chrome или Edge.';$('start').textContent='Ошибка загрузки'})
