// Distances are measured in the unchanged basket model's local units (width 4.3).
export const RIPPLE_SETTINGS={strength:.035,speed:3.4,frequency:2.6,duration:1.2,capacity:6};
export const RIPPLE_GLSL=`
uniform float uRippleActive;
vec4 basketRippleSample;
uniform vec2 uRippleCenter[6];
uniform float uRippleTime[6];
uniform float uRippleStrength;
uniform float uRippleSpeed;
uniform float uRippleFrequency;
// value + analytical derivative in radius, shared by every connected bar.
vec2 basketWave(float r,float t){
 if(t<0.0||t>=1.2)return vec2(0.0);
 float fade=1.0-smoothstep(0.6,1.2,t);
 float impact=t<0.3?sin(3.14159265*t/0.3):0.0;
 float dent=-0.65*exp(-r*r/0.13)*impact;
 float dentD=dent*(-2.0*r/0.13);
 float travel=max(0.0,t-0.12);
 float front=r-uRippleSpeed*travel;
 float packet=exp(-front*front/0.28);
 float k=6.2831853*uRippleFrequency;
 float envelope=smoothstep(0.12,0.20,t)*exp(-1.8*t);
 float wave=sin(k*front)*packet*envelope;
 float waveD=(k*cos(k*front)-2.0*front/0.28*sin(k*front))*packet*envelope;
 return vec2(dent+wave,dentD+waveD)*fade;
}
vec4 basketField(vec3 p){
 if(uRippleActive<0.5)return vec4(0.0);
 vec4 field=vec4(0.0);
 float q=clamp((p.y+0.35)/0.95,0.0,1.0);
 float support=1.0-0.78*q*q*(3.0-2.0*q);
 float supportD=-0.78*6.0*q*(1.0-q)/0.95;
 for(int i=0;i<6;i++){
  if(uRippleTime[i]<0.0||uRippleTime[i]>=1.2)continue;
  vec2 delta=p.xz-uRippleCenter[i];float r=length(delta);
  vec2 wave=basketWave(r,uRippleTime[i]);
  vec2 radial=r>0.0001?delta/r:vec2(0.0);
  field+=vec4(support*wave.x,support*wave.y*radial.x,supportD*wave.x,support*wave.y*radial.y)*uRippleStrength;
 }
 // Smoothly limit stacked displacements; derivatives follow the same limiter.
 float limit=1.0+abs(field.x)/0.08;
 field.yzw/=limit*limit;field.x/=limit;
 return field;
}
`;
// CPU reference for regression checks and tuning, not executed per vertex at runtime.
export function rippleHeight(x,y,z,impacts,settings=RIPPLE_SETTINGS){
 const smooth=(a,b,v)=>{const q=Math.max(0,Math.min(1,(v-a)/(b-a)));return q*q*(3-2*q);};
 const support=1-.78*smooth(-.35,.6,y);let total=0;
 for(const {x:cx,z:cz,time:t} of impacts){if(t<0||t>=settings.duration)continue;const r=Math.hypot(x-cx,z-cz),dent=t<.3?-.65*Math.exp(-r*r/.13)*Math.sin(Math.PI*t/.3):0;const front=r-settings.speed*Math.max(0,t-.12);const wave=Math.sin(2*Math.PI*settings.frequency*front)*Math.exp(-front*front/.28)*smooth(.12,.2,t)*Math.exp(-1.8*t);total+=(dent+wave)*(1-smooth(.6,1.2,t))*support*settings.strength;}
 return total/(1+Math.abs(total)/.08);
}
export function attachBasketRipple(material,uniforms){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+RIPPLE_GLSL)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    basketRippleSample=basketField(position);
    vec4 rippleNormal=basketRippleSample;
    float rippleNy=objectNormal.y/(1.0+rippleNormal.z);
    objectNormal=normalize(vec3(objectNormal.x-rippleNormal.y*rippleNy,rippleNy,objectNormal.z-rippleNormal.w*rippleNy));`)
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=basketRippleSample.x;');
 };
 material.customProgramCacheKey=()=> 'huak-hard-plastic-ripple-v2';
}
