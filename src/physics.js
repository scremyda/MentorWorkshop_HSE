import R from '@dimforge/rapier3d-compat'
export async function physics(){
 await R.init()
 const world=new R.World({x:0,y:-15,z:0})
 const solid=(x,y,z,w,h,d,tilt=0)=>world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation({x:0,y:0,z:Math.sin(tilt/2),w:Math.cos(tilt/2)}))
 solid(0,-.4,18,6,.8,8);solid(0,-.4,-2,14,.8,8)
 solid(-19,5.6,0,4.2,.8,6)
 const bridge=solid(0,-.3,8,3.65,.6,12.08)
 function incline(a,b){
  const mid=(a+b)/2
  return solid(-6-11*mid,6*mid-.23,0,Math.hypot(6,11)*(b-a)+.05,.4,3.6,-Math.atan2(6,11))
 }
 incline(0,11/30)
 const stairs=incline(11/30,1)
 const gate=solid(0,3,-3,14,7,1.5)
 const sphere=world.createCollider(R.ColliderDesc.ball(2.55).setTranslation(0,3.47,-3))
 for(let s of [-1,1])solid(s*4.37,1.6,-3,5.3,4,1.45)
 const player=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,.89,17))
 const capsule=world.createCollider(R.ColliderDesc.capsule(.53,.32),player)
 const controller=world.createCharacterController(.02)
 controller.enableSnapToGround(.32);controller.enableAutostep(.22,.25,true)
 let vy=0,grounded=false,previous=-1
 function spawn(x,z,y=0){
  player.setTranslation({x,y:y+.89,z},true);vy=0;grounded=false
  player.setNextKinematicTranslation({x,y:y+.89,z});world.step()
 }
 function step(stage,dx,dz,jump){
  if(previous!==stage){
   previous=stage;bridge.setEnabled(stage>=1);stairs.setEnabled(stage>=2);gate.setEnabled(stage!==3);sphere.setEnabled(stage!==3);world.step()
  }
  if(jump&&grounded)vy=5.6
  vy-=15/60
  controller.computeColliderMovement(capsule,{x:dx/60,y:vy/60,z:dz/60})
  const p=player.translation(),m=controller.computedMovement()
  player.setNextKinematicTranslation({x:p.x+m.x,y:p.y+m.y,z:p.z+m.z})
  grounded=controller.computedGrounded()
  if(grounded&&vy<0)vy=0
  world.step();return player.translation()
 }
 return {spawn,step,position:()=>player.translation()}
}
