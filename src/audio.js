export function soundscape(){
 let ctx,gain,pan
 function begin(){
  if(!ctx){
   ctx=new AudioContext();gain=ctx.createGain();gain.gain.value=.32;gain.connect(ctx.destination)
   pan=ctx.createStereoPanner();pan.connect(gain)
   const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
   const samples=buffer.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   for(const [freq,level] of [[280,.58],[2700,.05]]){
    const filter=ctx.createBiquadFilter(),noise=ctx.createBufferSource(),volume=ctx.createGain()
    filter.frequency.value=freq;volume.gain.value=level
    noise.buffer=buffer;noise.loop=true;noise.connect(filter).connect(volume).connect(pan);noise.start()
   }
  }
  ctx.resume()
 }
 function hit(hz,duration=.7){
  if(!ctx)return
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.39,t+duration)
  g.gain.setValueAtTime(.32,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(g).connect(gain);o.start();o.stop(t+duration)
 }
 return {begin,hit,pause:()=>ctx?.suspend(),orient:(angle,dist)=>{if(pan){pan.pan.value=Math.sin(angle)*.72;gain.gain.value=.16+2/Math.max(5,dist)}}}
}
