import * as T from 'three'

// One draw per material, even when the camera sees many individual plots.
// Keep visible instances packed at the start of each GPU buffer. When a plot
// leaves the view, move the tail into its slots instead of repacking the city.
export function visibleBatches(meshes){
 const frustum=new T.Frustum(),projection=new T.Matrix4()
 const groups=[],batches={}
 const page=64
 for(const [type,mesh] of Object.entries(meshes)){
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batches[type]={mesh,slots:[],dirty:new Uint8Array(Math.ceil(mesh.instanceMatrix.count/page)),first:Infinity,end:0}
 }
 const all=Object.values(batches)
 function clear(){
  groups.length=0
  for(const batch of all){
   batch.slots.length=batch.mesh.count=0
   batch.mesh.visible=false
  }
 }
 function group(x,y,z,w,h,d){
  // Reflection across the water is equivalent to looking at a vertically
  // mirrored box with the main camera. Both passes share one instance list.
  const bounds=new T.Box3(new T.Vector3(x-w,y-h,z-d),new T.Vector3(x+w,y+h,z+d))
  const mirror=bounds.clone()
  mirror.min.y=-bounds.max.y
  mirror.max.y=-bounds.min.y
  const items=[]
  groups.push({bounds,mirror,items,visible:false})
  return items
 }
 function put(batch,item,index){
  const {mesh,slots}=batch
  if(index>=mesh.instanceMatrix.count)throw Error('Scene capacity: '+item.type)
  slots[index]=item
  item.slot=index
  mesh.setMatrixAt(index,item.matrix)
  mesh.setColorAt(index,item.col)
  mesh.geometry.attributes.variant?.setX(index,item.v)
  batch.dirty[Math.floor(index/page)]=1
  batch.first=Math.min(index,batch.first)
  batch.end=Math.max(index+1,batch.end)
 }
 function changed(item){
  const batch=batches[item.type]
  if(batch.slots[item.slot]===item)put(batch,item,item.slot)
 }
 function update(camera){
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const group of groups){
   const visible=frustum.intersectsBox(group.bounds)||frustum.intersectsBox(group.mirror)
   if(visible===group.visible)continue
   group.visible=visible
   for(const item of group.items){
    const batch=batches[item.type]
    if(visible)put(batch,item,batch.slots.length)
    else{
     const tail=batch.slots.pop()
     if(tail!==item)put(batch,tail,item.slot)
    }
   }
  }
  for(const batch of all){
   const {mesh,slots,first,end,dirty}=batch
   mesh.count=slots.length
   mesh.visible=mesh.count>0
   if(end===0)continue
   // Slots swapped out during a turn can be far apart. Upload adjacent
   // dirty pages together without sending the untouched ranges in between.
   const limit=Math.min(end,mesh.count)
   if(first<limit){
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.attributes.variant]){
     if(!attr)continue
     attr.clearUpdateRanges()
     for(let i=Math.floor(first/page);i*page<limit;){
      if(!dirty[i]){i++;continue}
      const start=Math.max(i*page,first)
      do{i++}while(dirty[i])
      attr.addUpdateRange(start*attr.itemSize,(Math.min(i*page,limit)-start)*attr.itemSize)
     }
     attr.needsUpdate=true
    }
   }
   dirty.fill(0,Math.floor(first/page),Math.ceil(end/page))
   batch.first=Infinity
   batch.end=0
  }
 }
 clear()
 return {group,clear,update,changed}
}
