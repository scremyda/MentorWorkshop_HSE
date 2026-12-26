import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {visibleBatches} from './visibility.js'

test('a reflected object stays visible even when its direct image is above the frame',()=>{
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),4)
 mesh.geometry.setAttribute('variant',new T.InstancedBufferAttribute(new Float32Array(4),1))
 const view=visibleBatches({block:mesh})
 const camera=new T.PerspectiveCamera(60,1,.1,100)
 camera.position.y=2
 const add=(x,y,z,id)=>{
  const group=view.group(x,y,z,.5,.5,.5)
  group.push({type:'block',matrix:new T.Matrix4(),col:new T.Color(id,0,0),v:id})
 }
 add(0,0,-10,1)
 add(0,10,-10,2)
 add(0,0,10,3)
 const look=(y,z)=>{
  camera.lookAt(0,y,z)
  view.update(camera)
  return Array.from({length:mesh.count},(_,n)=>{
   const id=mesh.geometry.attributes.variant.getX(n)
   assert.equal(mesh.instanceColor.getX(n),id)
   return id
  }).sort()
 }
 assert.deepEqual(look(-6,-10),[1,2])
 assert.deepEqual(look(2,10),[3])
 assert.deepEqual(look(2,-10),[1])
 assert.deepEqual(look(10,-10),[2])
 assert.deepEqual(look(-6,-10),[1,2])
 view.clear()
 assert.deepEqual(look(2,-10),[])
 assert.equal(mesh.visible,false)
})
