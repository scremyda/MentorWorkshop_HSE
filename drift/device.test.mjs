import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,display,autoQuality,stickVector} from './device.mjs'
import {stream} from './city.mjs'

test('portrait and landscape have an equal graphics budget and different camera framing',()=>{
 for(const mode of ['eco','balanced','ultra']){
  const land=display(844,390,3,true,mode)
  const port=display(390,844,3,true,mode)
  assert.equal(land.ratio,port.ratio)
  assert.ok(port.fov>land.fov)
  assert.ok(land.ratio**2*844*390<=profiles[mode].budget+1)
 }
 assert.equal(display(1440,810,1,false,'ultra').ratio,1.25)
})
test('auto quality ignores stalls, drops on sustained slow rendering and recovers gradually',()=>{
 const tune=autoQuality('balanced')
 const sample=(dt,n)=>{for(let i=0;i<n;i++)tune.frame(dt)}
 sample(.45,4);sample(.04,15)
 assert.equal(tune.mode,'balanced')
 sample(.042,150)
 assert.equal(tune.mode,'eco')
 sample(.016,80)
 assert.equal(tune.mode,'eco')
 sample(.016,750)
 assert.equal(tune.mode,'balanced')
})
test('stream can shrink and grow around the same world',()=>{
 const cache=new Map(),create=(i,j)=>({i,j})
 for(const radius of [5,3,4,5]){
  stream(cache,-3,12,create,radius)
  assert.equal(cache.size,(2*radius+1)**2)
  assert.ok(cache.get('-3,12'))
 }
})
test('stick has a dead zone, analog steering, edge clamping and reverse',()=>{
 assert.equal(stickVector(2,1,48).turn,0)
 assert.ok(stickVector(26,0,48).turn>.25&&stickVector(26,0,48).turn<.75)
 assert.equal(stickVector(-1000,0,48).turn,-1)
 assert.ok(stickVector(1,80,48).reverse)
 assert.equal(stickVector(80,40,48).reverse,false)
})
test('a mild slowdown trims pixels before losing city detail, then restores them',()=>{
 const tune=autoQuality('balanced')
 const sample=(fps,seconds)=>{for(let n=0;n<fps*seconds;n++)tune.frame(1/fps)}
 sample(45,4)
 assert.equal(tune.mode,'balanced')
 assert.equal(tune.scale,.9)
 sample(60,14)
 assert.equal(tune.mode,'balanced')
 assert.equal(tune.scale,1)
 sample(30,4)
 assert.equal(tune.mode,'eco')
 assert.equal(tune.scale,1)
})
test('an unsustainable upgrade does not repeat every twelve seconds',()=>{
 const tune=autoQuality('balanced')
 const sample=(fps,seconds)=>{for(let n=0;n<fps*seconds;n++)tune.frame(1/fps)}
 sample(60,14)
 assert.equal(tune.mode,'ultra')
 sample(29,4)
 assert.equal(tune.mode,'balanced')
 sample(60,20)
 assert.equal(tune.mode,'balanced')
 sample(60,45)
 assert.equal(tune.mode,'ultra')
})
