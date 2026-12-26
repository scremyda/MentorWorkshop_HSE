// Invalid or extreme HDR samples must never enter the five downsampled blur levels.
export const bloomThreshold=`
 uniform sampler2D tDiffuse;
 uniform float luminosityThreshold,smoothWidth;
 varying vec2 vUv;
 void main(){
  vec3 c=texture2D(tDiffuse,vUv).rgb;
  if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
  c=clamp(c,0.,12.);
  float mask=smoothstep(luminosityThreshold,luminosityThreshold+smoothWidth,luminance(c));
  gl_FragColor=vec4(c*mask,mask);
 }`

export const film={
 uniforms:{tDiffuse:{value:null},rush:{value:0}},
 vertexShader:`
 varying vec2 vUv;
 void main(){
   vUv=uv;
   gl_Position=vec4(position.xy,0.,1.);
 }`,
 fragmentShader:`
 varying vec2 vUv;
 uniform sampler2D tDiffuse;
 uniform float rush;
 void main(){
   vec2 q=vUv-.5;
   vec3 c=texture2D(tDiffuse,vUv).rgb;
   // Smear peripheral reflections during a surge, keeping the flight line sharp.
   float weight=smoothstep(.27,.64,length(q))*rush;
   if(rush>.01){
    vec2 stepUV=q*weight*.0029;
    vec3 streak=texture2D(tDiffuse,vUv-stepUV).rgb+texture2D(tDiffuse,vUv-2.*stepUV).rgb
      +texture2D(tDiffuse,vUv-3.*stepUV).rgb+texture2D(tDiffuse,vUv-4.*stepUV).rgb;
    c=mix(c,streak*.25,weight*.69);
   }
   if(any(isnan(c))||any(isinf(c)))c=vec3(.014,.019,.028);
   c*=1.-.38*dot(q,q);
   // Soft highlight rolloff, retaining the emitter colour around white-hot filaments.
   vec3 over=max(c-.53,0.);
   c=min(c,vec3(.53))+.47*over/(over+.47);
   // Output for the screen, or display-referred input for the FXAA fallback.
   c=sRGBTransferOETF(vec4(c,1.)).rgb;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   gl_FragColor=vec4(c+(grain-.5)*.013,1.);
 }`
}
