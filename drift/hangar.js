import {label,hidden} from './hud.js'
import {paints,profile,record,mergeProfile,streakWindow} from './flight.mjs'

const key='lucid.drift.pilot.v1'
const $=id=>document.getElementById(id)
const fmt=m=>m<1000?m+' м':(m/1000).toFixed(2)+' км'
export function hangar(applyColor){
 let storage,pilot
 try{
  storage=window.localStorage
  pilot=profile(JSON.parse(storage.getItem(key)))
 }catch{pilot=profile()}
 let lastSaved=0,until=0
 const messages=[]
 function save(choosing=false){
  if(!storage)return
  try{
   const old=storage.getItem(key)
   if(old){
    const paint=pilot.paint
    let previous
    try{previous=profile(JSON.parse(old))}catch{previous=null}
    if(previous)mergeProfile(pilot,previous,choosing)
    if(paint!==pilot.paint)applyColor(paints[pilot.paint].color)
   }
   const next=JSON.stringify(pilot)
   if(next!==old)storage.setItem(key,next)
  }catch{storage=null}
 }
 window.addEventListener('pagehide',()=>save())
 function select(i){
  if(!paints[i]?.open(pilot))return
  pilot.paint=i
  applyColor(paints[i].color)
  save(true)
  for(let j=0;j<paints.length;j++)
   $('paints').children[j].setAttribute('aria-pressed',String(i===j))
  $('worn').textContent=paints[i].name
 }
 function menu(){
  save()
  $('saved').hidden=!!storage
  $('max-speed').textContent=pilot.fastest+' км/ч'
  $('max-combo').textContent='×'+pilot.best
  $('max-length').textContent=fmt(pilot.farthest)
  $('unlocked').textContent=(paints.filter(p=>p.open(pilot)).length-1)+' / '+(paints.length-1)
  $('worn').textContent=paints[pilot.paint].name
  $('paints').replaceChildren()
  paints.forEach((item,i)=>{
   const el=document.createElement('button')
   el.style.setProperty('--paint','#'+item.color.toString(16).padStart(6,'0'))
   el.disabled=!item.open(pilot)
   el.setAttribute('aria-pressed',String(i===pilot.paint))
   const visited=pilot.lands.toString(2).replaceAll('0','').length
   const amount=['','',pilot.best+' / 3',pilot.fastest+' / 250',fmt(pilot.farthest),visited+' / 5'][i]
   const goal=item.goal+(el.disabled&&amount?' · '+amount:'')
   el.innerHTML='<i></i><span><b>'+item.name+'</b><small>'+goal+'</small></span>'
   el.onclick=()=>select(i)
   $('paints').append(el)
  })
 }
 function reset(){
  save()
  messages.length=until=lastSaved=0
  $('reward').hidden=$('chain').hidden=true
 }
 function update(run,distance,speed,kind,time){
  const earned=record(pilot,run,distance,Math.abs(speed)*3.6,kind)
  if(earned.length||time-lastSaved>3){
   save();lastSaved=time
   messages.push(...earned)
  }
  if(time>=until){
   const reward=messages.shift()
   hidden('reward',!reward)
   if(reward){
    $('prize').textContent=reward.name
    $('prize').style.color='#'+reward.color.toString(16).padStart(6,'0')
    until=time+2.6
   }
  }
  const left=Math.max(0,1-(time-run.last)/streakWindow)
  hidden('chain',left===0)
  if(left>0){
   label('mult','×'+run.combo)
   $('timer').style.transform='scaleX('+left+')'
   label('chain-mode',time<run.boostEnd?'Форсаж':'Серия')
  }
  label('thrust',time<run.boostEnd?'Импульс':speed>44?'Турбо':'')
 }
 applyColor(paints[pilot.paint].color)
 return {menu,update,reset}
}
