export const SIZE=64
export function random(seed,x,z,k=0){
 let v=(seed^Math.imul(x,0x239b961b)^Math.imul(z,0xab0e9789)^Math.imul(k,0x38b34ae5))>>>0
 return ()=>{
  v=(v+0x6d2b79f5)>>>0
  let t=Math.imul(v^v>>>15,1|v)
  t^=t+Math.imul(t^t>>>7,61|t)
  return ((t^t>>>14)>>>0)/4294967296
 }
}
export function district(seed,i,j){
 const x=Math.floor((i+1)/4),z=Math.floor((j+1)/4)
 const r=random(seed,x,z,841)
 return {kind:Math.floor(r()*5),number:Math.floor(r()*900+100)}
}
// A single decision per district opens a connected bay instead of scattered gaps.
function bay(seed,i,j,kind){
 const a=Math.floor((i+1)/4),b=Math.floor((j+1)/4)
 if(a===0&&b===0)return 0
 const r=random(seed,a,b,702)
 if(r()>[.29,.36,.48,.86,.68][kind])return 0
 const width=r()<.54?3:2,depth=r()<.45?3:2
 const u=i-a*4+1-Math.floor(r()*(5-width))
 const v=j-b*4+1-Math.floor(r()*(5-depth))
 if(u<0||v<0||u>=width||v>=depth)return 0
 return u===1&&v===1?2:1
}
export function plot(seed,i,j){
 const r=random(seed,i,j,101),{kind}=district(seed,i,j)
 const w=21+r()*15,d=20+r()*16
 const x=(i+.5)*SIZE+(r()-.5)*7,z=(j+.5)*SIZE+(r()-.5)*7
 const basin=bay(seed,i,j,kind)
 const gap=r()<[.06,.13,.15,.42,.22][kind] && (Math.abs(i) >1||Math.abs(j)>1)
 const open=!!basin||gap
 const h=(.35+r()**1.6)*[115,80,95,55,74][kind]
 const design=Math.floor(r()*5)
 const style=basin===1?0:basin===2?3:design
 return {i,j,w,d,x,z,h,kind,open,basin,style,art:Math.floor(r()*8),rseed:Math.floor(r()*1e8)}
}
export function gate(seed,i,j,axis){
 const r=random(seed,i,j,11+axis)
 const offset=(r()-.5)*6, mid=(.4+r()*.2)*SIZE
 const x=i*SIZE+(axis?mid:offset),z=j*SIZE+(axis?offset:-mid)
 return {x,z,axis,radius:5+r()*2,style:Math.floor(r()*3),active:r()>.32||(!i&&!j&&!axis),id:[i,j,axis].join('/')}
}
export function stream(cache,cx,cz,create,radius=5){
 for(let [key,p] of cache) if(Math.abs(p.i-cx)>radius||Math.abs(p.j-cz)>radius) cache.delete(key)
 for(let i=cx-radius;i<=cx+radius;i++)for(let j=cz-radius;j<=cz+radius;j++){
  const key=i+','+j
  if(!cache.has(key))cache.set(key,create(i,j))
 }
}
export function autonext(seed,i,j,dx,dz,n){
 const r=random(seed,i,j,n+780)()
 if(r<.54)return {dx,dz}
 return r<.77?{dx:dz,dz:-dx}:{dx:-dz,dz:dx}
}
