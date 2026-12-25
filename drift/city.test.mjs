import test from 'node:test'
import assert from 'node:assert/strict'
import {plot,gate,stream,autonext,SIZE} from './city.mjs'
test('same seed and coordinates reconstruct districts regardless of travel',()=>{
 const a=plot(38,-8,100)
 plot(38,82,-40)
 assert.deepEqual(a,plot(38,-8,100))
 assert.notDeepEqual(a,plot(39,-8,100))
})
test('streamed area remains bounded and reuses adjacent plots',()=>{
 const cache=new Map()
 stream(cache,0,0,(i,j)=>({i,j}))
 const start=cache.get('0,0')
 stream(cache,1,1,(i,j)=>({i,j}));assert.equal(cache.get('0,0'),start)
 for(let k=-3000;k<3000;k++)stream(cache,k*10,k*11,(i,j)=>({i,j}))
 assert.equal(cache.size,121);assert.equal(cache.has('0,0'),false)
})
test('a thousand autopilot intersections have clearance and no U-turns',()=>{
 let i=0,j=0,dx=0,dz=-1
 for(let n=0;n<1000;n++){
 const p=plot(413,i,j)
 assert.ok(p.x-p.w/2>i*SIZE+10&&p.x+p.w/2<(i+1)*SIZE-10)
 assert.ok(p.z-p.d/2>j*SIZE+10&&p.z+p.d/2<(j+1)*SIZE-10)
 const q=gate(413,i,j,0)
 assert.ok(Math.abs(q.x-i*SIZE)<5)
 const next=autonext(413,i,j,dx,dz,n)
 assert.equal(Math.abs(next.dx)+Math.abs(next.dz),1)
 assert.ok(dx*next.dx+dz*next.dz>=0)
 ;({dx,dz}=next);i+=dx;j+=dz
 }
})
