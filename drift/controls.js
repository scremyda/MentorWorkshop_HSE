import {stickVector} from './device.mjs'

// Each pointer owns its input until release or interruption. Steering and
// pedals can remain active while a separate finger moves the camera.
export function controls(canvas,{manual,look,paused}){
 const stick=document.getElementById('stick'),knob=document.getElementById('knob')
 const pedals=[...document.querySelectorAll('#pedals button')]
 const held=new Map()
 let steer=null,orbit=null
 const state={turn:0,reverse:false,gas:false,boost:false,brake:false}
 function releaseStick(){
  steer=null
  state.turn=0
  state.reverse=false
  stick.classList.remove('held')
  knob.style.transform=''
 }
 function steerTo(e){
  const rect=stick.getBoundingClientRect()
  const {x,y,turn,reverse}=stickVector(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2,rect.width*.32)
  state.turn=turn;state.reverse=reverse
  knob.style.transform='translate('+x+'px,'+y+'px)'
 }
 function sync(){
  const active=new Set(held.values())
  for(const button of pedals){
   const pressed=active.has(button)
   state[button.id]=pressed
   button.classList.toggle('held',pressed)
  }
 }
 function bind(el,down,move,up){
  el.addEventListener('pointerdown',e=>{
   if(paused()||e.button!==0)return
   e.preventDefault()
   el.setPointerCapture(e.pointerId)
   down(e)
  })
  el.addEventListener('pointermove',move)
  for(const event of ['pointercancel','pointerup','lostpointercapture'])el.addEventListener(event,up)
  el.addEventListener('contextmenu',e=>e.preventDefault())
 }
 bind(stick,e=>{
  if(steer!==null)return
  manual()
  steer=e.pointerId
  stick.classList.add('held')
  steerTo(e)
 },e=>{if(steer===e.pointerId)steerTo(e)},e=>{if(steer===e.pointerId)releaseStick()})
 for(const button of pedals){
  bind(button,e=>{
   manual()
   held.set(e.pointerId,button)
   sync()
  },e=>{
   if(!held.has(e.pointerId))return
   // Slide directly between throttle and turbo without lifting the thumb.
   const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('#pedals button')
   if(next&&held.get(e.pointerId)!==next){held.set(e.pointerId,next);sync()}
  },e=>{if(held.delete(e.pointerId))sync()})
 }
 bind(canvas,e=>{
  if(!orbit)orbit={id:e.pointerId,x:e.clientX,y:e.clientY}
 },e=>{
  if(orbit?.id!==e.pointerId)return
  const scale=e.pointerType==='touch'?Math.min(.015,5/innerWidth):.006
  look((e.clientX-orbit.x)*scale,(e.clientY-orbit.y)*scale)
  orbit.x=e.clientX;orbit.y=e.clientY
 },e=>{if(orbit?.id===e.pointerId)orbit=null})
 function clear(){
  releaseStick()
  orbit=null;held.clear();sync()
 }
 return {state,clear,get looking(){return !!orbit}}
}
