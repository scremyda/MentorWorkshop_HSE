const PI=Math.PI,TAU=PI*2
const basalt=0x293040,steel=0x67544e,gold=0xffaf54

// Keep every landmark on its plot or above the navigable channel.
export function landmark(p,deck,item){
 const {kind,style,x,z,w,d,h,i,j}=p
 const block=(c,...args)=>item('block',c,...args)
 const lamp=(c,k,X,Y,Z,W,H,D,angle=0,roll=0)=>item('edge',c,X,Y,Z,W,H,D,angle,roll,0,0,k)
 const halo=(c,k,X,Y,Z,r,angle=0)=>item('halo',c,X,Y,Z,r,r,1,angle,0,0,0,k)
 const ring=(c,r,y,tilt,k)=>item('band',c,x,y,z,r,r,r,0,0,tilt,0,k)
 const top=h+deck
 if(kind===1){
  // Port gantries with a tapered truss, diagonal ties and suspended winch.
  const s=i%2===0?-1:1,side=x+s*(w*.5-1.6),base=deck+6+style*1.6
  for(const a of [-1,1]){
   block(steel,side+a*.91,base*.5+4,z,.51,base+6,1.37)
   lamp(0xff4823,2.2,side+a*.91,base+7.2,z,.58,.21,1.45)
  }
  for(const y of [base,base+1.34])block(basalt,side+6*s,y,z,20,.33,1.45)
  for(let q=0;q<13;q++){
   const c=side+s*(q*1.5-3)
   block(steel,c,base+.67,z,.21,2.01,1.25,0,(q%2?1:-1)*.84)
   if(q%3===0)lamp(gold,2.7,c,base-.2,z,.57,.12,1.13)
  }
  for(const a of [-1,1]){
   block(steel,side+7.2*s,base+4.11,z+a*.43,15.55,.109,.108,0,-.36*s)
   block(basalt,side+13.5*s,base-1.78,z+a*.54,.081,3.6,.081)
  }
  block(steel,side+13.5*s,base-3.47,z,.72,.81,1.62)
  lamp(0xff4522,5,side+13.5*s,base-3.91,z,.86,.14,1.72)
  halo(0xff4621,.52,side+13.5*s,base-4,z,6)
 }else if(kind===2){
  // Stepped crown, amber fins, long vertical spines.
  for(let q=0;q<4;q++){
   const a=w*(.54-q*.096)
   block(steel,x,top+q*1.94,z,a,2.15,a)
   lamp(gold,1.86,x,top+q*1.94+.94,z,a+.16,.148,a+.16)
  }
  for(const s of [-1,1]){
   const side=x+s*w*.46
   for(let q=0;q<3;q++){
    const length=h*(.54-q*.07)
    block(steel,side-s*q*.81,deck+length*.5,z,.78,length,d*.77)
    for(const a of [-1,1])lamp(gold,1.75,side-s*q*.81,deck+length*.5,z+a*d*.386,.11,length*.979,.12)
   }
  }
 }else if(kind===3){
  const r=Math.max(w,d)*.683,y=deck+h*.27
  ring(0x9593ff,r,y,1.37,3.24)
  ring(0x74dfff,r*.98,y+1,1.37,1.3)
  if(style%2===0)ring(0xd797ff,r*1.12,y+4,1.93,2.55)
  for(let q=0;q<6;q++){
   const a=q*TAU/6,X=x+r*Math.cos(a),Y=y+r*Math.sin(a)*Math.cos(1.37),Z=z+r*Math.sin(a)*Math.sin(1.37)
   item('orb',0xc0aaff,X,Y,Z,.61,.61,.61,0,0,0,0,3.5)
   halo(0x9055ff,.57,X,Y,Z,5.9)
  }
 }else if(kind===4){
  // Stacked greenhouse balconies and trailing illuminated vines.
  for(let q=0;q<3;q++){
   const y=deck+q*5.6+1
   item('drum',0x285356,x,y,z,w+3.3,.71,d+3.3)
   for(let k=0;k<16;k++){
    const phi=TAU*(k+q*.3)/16
    const cx=x+Math.cos(phi)*(w/2+1.42),cz=z+Math.sin(phi)*(d/2+1.42)
    const length=1.26+Math.sin(k*37+j+q)*.81
    block(0x21615a,cx,y-length*.44,cz,.22,length,.25)
    if(k%3===0){
     item('orb',0x58ffd4,cx,y-length,cz,.24,.43,.24,0,0,0,0,3.4)
     halo(0x24ffd2,.31,cx,y-length,cz,3.3,PI/2-phi)
    }
   }
  }
 }
}
