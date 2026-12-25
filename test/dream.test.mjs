import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Dream} from '../src/dream.mjs'
const look=d=>d.tick(.02,{near:true,visible:true})
const turn=(d,t=.6)=>d.tick(t,{near:true,visible:false})
test('turning without seeing the site from nearby does nothing',()=>{
 const d=new Dream()
 assert.equal(d.stage,0)
 d.tick(.05,{visible:true,near:false}); turn(d,2)
 assert.equal(d.stage,0)
})
test('seeing any part again interrupts dwell, pause freezes time',()=>{
 const d=new Dream()
 look(d);turn(d,.59);look(d);turn(d,.58)
 d.tick(3,{paused:true,near:true,visible:false})
 assert.equal(d.stage,0)
 turn(d,.02);assert.equal(d.stage,1)
})
test('sphere contact required, progress stops at 3, reset clears activation',()=>{
 const d=new Dream()
 d.touch();look(d);turn(d);look(d);turn(d)
 assert.equal(d.stage,1)
 d.touch();look(d);turn(d);assert.equal(d.stage,2)
 look(d);turn(d);look(d);turn(d);assert.equal(d.stage,3)
 d.reset();turn(d);assert.equal(d.stage,0);assert.equal(d.touched,false)
})
test('leaving the activation area requires another sighting',()=>{
 const d=new Dream()
 look(d);d.tick(.7,{near:false,visible:false});turn(d)
 assert.equal(d.stage,0)
})
