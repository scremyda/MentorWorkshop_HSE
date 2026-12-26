export const cruise=42,boost=65,limit=94,streakWindow=4.5
export function velocity(current,dt,{auto,turn,brake,thrust,shift,surge,combo}){
 const extra=surge?Math.min(3,combo):0
 let target
 if(brake)target=0
 else if(auto){
  // Give the pilot room to bank on the 64 m street grid.
  const straight=extra?44+extra*2:shift?43:31
  target=straight*Math.max(.12,1-Math.abs(turn)*.79)
 }else if(thrust>0)target=extra?Math.min(limit,67+9*extra):shift?boost:cruise
 else target=thrust<0?-15:0
 const rate=brake?8:auto?4.8:!thrust?0.97:extra?4.3:shift?2.5:2.15
 return target+(current-target)*Math.exp(-dt*rate)
}

export function gateHit(g,x,z,nextX,nextZ){
 const a=g.axis?x-g.x:z-g.z,b=g.axis?nextX-g.x:nextZ-g.z
 if(a*b>0||a===b)return false
 const t=a/(a-b)
 return Math.abs(g.axis?z+(nextZ-z)*t-g.z:x+(nextX-x)*t-g.x)<g.radius*.91
}

export function runStats(){
 return {combo:0,best:0,gates:0,last:-Infinity,boostEnd:0}
}
export function passGate(run,time){
 run.gates++
 run.combo=time-run.last<=streakWindow?run.combo+1:1
 run.last=time
 run.best=Math.max(run.best,run.combo)
 run.boostEnd=time+1.25+.21*Math.min(run.combo,3)
}

export const paints=[
 {name:'Лёд',color:0x47caff,goal:'Базовый след',open:()=>true},
 {name:'Коралл',color:0xff5136,goal:'Пройти первые ворота',open:p=>p.best>=1},
 {name:'Ультрафиолет',color:0xb074ff,goal:'Серия из 3 ворот',open:p=>p.best>=3},
 {name:'Янтарь',color:0xffb332,goal:'Разогнаться до 250 км/ч',open:p=>p.fastest>=250},
 {name:'Мята',color:0x39ffd0,goal:'Пролететь 2 км за раз',open:p=>p.farthest>=2000},
 {name:'Фуксия',color:0xff3baf,goal:'Посетить все 5 типов районов',open:p=>p.lands===31}
]
export function profile(raw){
 const value=name=>Number.isSafeInteger(raw?.[name])&&raw[name]>=0?raw[name]:0
 const p={best:value('best'),fastest:value('fastest'),farthest:value('farthest'),lands:value('lands')&31,paint:0}
 const paint=value('paint')
 if(paints[paint]?.open(p))p.paint=paint
 return p
}
export function mergeProfile(p,other,choosing=false){
 p.lands|=other.lands
 for(const k of ['best','fastest','farthest'])p[k]=Math.max(p[k],other[k])
 if(!choosing)p.paint=other.paint
}

export function record(p,run,meters,kmh,kind){
 const farthest=Math.floor(meters),fastest=Math.round(kmh),lands=p.lands|(1<<kind)
 if(run.best<=p.best&&farthest<=p.farthest&&fastest<=p.fastest&&lands===p.lands)return []
 const before={...p}
 p.lands=lands
 p.best=Math.max(run.best,p.best)
 p.farthest=Math.max(farthest,p.farthest)
 p.fastest=Math.max(fastest,p.fastest)
 return paints.filter(item=>item.open(p)&&!item.open(before))
}
