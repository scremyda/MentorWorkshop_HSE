import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Dream} from '../src/dream.mjs'
import * as T from 'three'
import {targets} from '../src/bounds.mjs'
test('partial view of sphere or exit markings from terrace prevents a change',()=>{
 const camera=new T.PerspectiveCamera(63,16/9,.06,220)
 camera.position.set(-19,7.65,0);camera.rotation.y=-2.35;camera.updateMatrixWorld()
 const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 assert.ok(view.containsPoint(new T.Vector3(0,3.47,-.6)))
 assert.ok(view.intersectsBox(targets[2]))
})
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
