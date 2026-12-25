export class Dream {
 constructor(){ this.reset() }
 reset(){ this.stage=0; this.touched=false; this.forget() }
 forget(){ this.seen=false; this.elapsed=0 }
 touch(){ if(this.stage===1) this.touched=true }
 tick(dt,{near,visible,paused}){
   if(paused || this.stage===3) return
   if(!near || (this.stage===1&&!this.touched)) return this.forget()
   if(visible){ this.seen=true; this.elapsed=0 }
   else if(this.seen && (this.elapsed+=dt)>=.6-1e-9){ this.stage++;this.forget() }
 }
}
