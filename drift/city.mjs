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
export function plot(seed,i,j){
 const r=random(seed,i,j,101),{kind}=district(seed,i,j)
 const w=21+r()*15,d=20+r()*16
 const x=(i+.5)*SIZE+(r()-.5)*7,z=(j+.5)*SIZE+(r()-.5)*7
 const open=r()<[.06,.13,.15,.42,.22][kind] && (Math.abs(i) >1||Math.abs(j)>1)
 const h=(.35+r()**1.6)*[115,80,95,55,74][kind]
 return {i,j,w,d,x,z,h,kind,open,style:Math.floor(r()*5),art:Math.floor(r()*8),rseed:Math.floor(r()*1e8)}
}
export function gate(seed,i,j,axis){
 const r=random(seed,i,j,11+axis)
 const offset=(r()-.5)*6, mid=(.4+r()*.2)*SIZE
 const x=i*SIZE+(axis?mid:offset),z=j*SIZE+(axis?offset:-mid)
 return {x,z,axis,radius:5+r()*2,style:Math.floor(r()*3),active:r()>.32||(!i&&!j&&!axis),id:[i,j,axis].join('/')}
}
export function stream(cache,cx,cz,create){
 for(let [key,p] of cache) if(Math.abs(p.i-cx)>5||Math.abs(p.j-cz)>5) cache.delete(key)
 for(let i=cx-5;i<=cx+5;i++)for(let j=cz-5;j<=cz+5;j++){
  const key=i+','+j
  if(!cache.has(key))cache.set(key,create(i,j))
 }
}
export function autonext(seed,i,j,dx,dz,n){
 const r=random(seed,i,j,n+780)()
 if(r<.54)return {dx,dz}
 return r<.77?{dx:dz,dz:-dx}:{dx:-dz,dz:dx}
}
