import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function airTraffic(){
 const parts=[]
 function part(geometry,color,gain,x,y,z,tilt=0){
  const c=new T.Color(color).multiplyScalar(gain),rgb=[]
  const g=geometry.index?geometry.toNonIndexed():geometry
  for(let k=0;k<g.attributes.position.count;k++)rgb.push(c.r,c.g,c.b)
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.rotateZ(tilt);g.translate(x,y,z)
  parts.push(g)
 }
 const hull=new T.Shape()
 hull.moveTo(-1.6,.09)
 hull.lineTo(-.56,.41);hull.lineTo(.41,.41);hull.lineTo(1.6,.04)
 hull.lineTo(1.44,-.13);hull.lineTo(-1.21,-.24)
 hull.closePath()
 part(new T.ExtrudeGeometry(hull,{depth:.84,bevelEnabled:false}),0x191b29,1,0,0,-.42)
 for(const side of [-1,1]){
  part(new T.BoxGeometry(1.35,.15,.42),0x353444,1,-.79,-.025,.59*side)
  part(new T.BoxGeometry(.99,.083,.023),0xffb077,.66,.19,.249,.43*side,-.065)
  part(new T.BoxGeometry(.32,.087,.31),0xff2319,4.3,-1.51,-.02,.58*side)
  part(new T.BoxGeometry(.21,.072,.115),0x9fefff,4.4,1.54,.028,.37*side)
  part(new T.BoxGeometry(.53,.086,.062),0x30303b,1,-1.22,.22,.56*side,-.78)
 }
 const mesh=new T.InstancedMesh(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true}),42)
 mesh.frustumCulled=false
 const temp=new T.Object3D()
 function update(x,z,pos,t){
  for(let i=0;i<mesh.count;i++){
   const sign=i%2?1:-1
   const ax=((i*37.71+sign*t*(9+i%15)-pos.x)%400+600)%400-200+x
   const az=((i*47.51-pos.z)%400+600)%400-200+z
   const ay=23+Math.sin(i*3.32)*7+i%6*5
   temp.rotation.y=sign>0?0:Math.PI
   temp.position.set(ax,ay,az)
   temp.updateMatrix()
   mesh.setMatrixAt(i,temp.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
 return {mesh,update}
}
