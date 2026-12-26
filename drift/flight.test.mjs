import test from 'node:test'
import assert from 'node:assert/strict'
import {velocity,runStats,passGate,profile,record,paints,gateHit,mergeProfile} from './flight.mjs'

test('boost has a useful top speed and brake overrides throttle',()=>{
 let v=0
 const input={thrust:1,shift:true,auto:false,turn:0,combo:0,surge:false}
 for(let i=0;i<120;i++)v=velocity(v,1/60,input)
 assert.ok(v*3.6>225&&v*3.6<=235)
 for(let i=0;i<30;i++)v=velocity(v,1/60,{...input,brake:true})
 assert.ok(v<2)
 assert.ok(velocity(65,.1,{...input,surge:true,combo:2})>65)
})
test('gate crossing uses the intersection of the flight segment with the ring',()=>{
 const g={axis:0,x:0,z:0,radius:5}
 assert.equal(gateHit(g,1,1,6,-1),true)
 assert.equal(gateHit(g,0,2,0,1),false)
 assert.equal(gateHit({...g,axis:1},2,9,-2,2),false)
})
test('chaining gates extends boost. A long gap starts a fresh streak',()=>{
 const run=runStats()
 for(const t of [1,3,6])passGate(run,t)
 assert.equal(run.combo,3)
 assert.ok(run.boostEnd>7)
 passGate(run,15)
 assert.equal(run.combo,1)
 assert.equal(run.best,3)
})
test('new engine colours unlock once, persist across runs and ignore corrupted saves',()=>{
 const p=profile(null),r=runStats()
 assert.equal(paints.filter(item=>item.open(p)).length,1)
 passGate(r,1)
 assert.equal(record(p,r,50,90,0).length,1)
 assert.equal(record(p,r,50,90,0).length,0)
 const restored=profile(JSON.parse(JSON.stringify(p)))
 assert.equal(paints.filter(item=>item.open(restored)).length,2)
 assert.equal(profile({paint:33,lands:'bad'}).paint,0)
 passGate(r,2);passGate(r,3)
 for(let i=0;i<5;i++)record(restored,r,2500,300,i)
 assert.ok(paints.every(item=>item.open(restored)))
})

test('closing an older tab keeps other districts, records and selected colour',()=>{
 const active=profile({best:5,lands:2,paint:2,fastest:310})
 const old=profile({lands:1,farthest:3050})
 mergeProfile(old,active)
 assert.deepEqual(old,{paint:2,lands:3,fastest:310,best:5,farthest:3050})
 old.paint=4
 mergeProfile(old,active,true)
 assert.equal(old.paint,4)
})
