import {RIPPLE_SETTINGS,attachBasketRipple} from './basket-ripple.js';
export async function createScene(canvas,images,reduced){
 let THREE;
 try{THREE=await Promise.race([import('three'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('CDN timeout')),3000))]);}catch{THREE=await import('./vendor/three.module.js');}
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.5:1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,1,8000);camera.position.z=1200;
 scene.add(new THREE.HemisphereLight(0xffffff,0x6f7a8a,3));
 const key=new THREE.DirectionalLight(0xffffff,4.2);key.position.set(-400,700,900);scene.add(key);
 const fill=new THREE.DirectionalLight(0xc7e6ff,2);fill.position.set(500,-200,500);scene.add(fill);
 const basket=new THREE.Group();scene.add(basket);
 const plastic=new THREE.MeshPhysicalMaterial({color:0x0865cc,roughness:.29,metalness:0,clearcoat:.38,clearcoatRoughness:.28,transmission:.07,thickness:.09,ior:1.46});
 const rippleCenters=Array.from({length:RIPPLE_SETTINGS.capacity},()=>new THREE.Vector2());
 const rippleTimes=new Float32Array(RIPPLE_SETTINGS.capacity).fill(-1),rippleStarts=new Float64Array(RIPPLE_SETTINGS.capacity).fill(-Infinity);
 const rippleUniforms={uRippleActive:{value:0},uRippleCenter:{value:rippleCenters},uRippleTime:{value:rippleTimes},uRippleStrength:{value:reduced?0:RIPPLE_SETTINGS.strength},uRippleSpeed:{value:RIPPLE_SETTINGS.speed},uRippleFrequency:{value:RIPPLE_SETTINGS.frequency}};
 let rippleSlot=0;
 const pale=plastic.clone();pale.color.set(0x2786e8);pale.roughness=.35;
 function strut(a,b,r=.033,material=plastic){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),d=end.clone().sub(start);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),7,24),material);mesh.position.copy(start.add(end).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());basket.add(mesh);}
 function rail(width,depth,y,radius){const points=[],r=.22;for(let corner=0;corner<4;corner++){const cx=(corner===0||corner===3?1:-1)*(width/2-r),cz=(corner<2?1:-1)*(depth/2-r);for(let j=0;j<=8;j++){const angle=(corner*90+j*90/8)*Math.PI/180;points.push(new THREE.Vector3(cx+r*Math.cos(angle),y,cz+r*Math.sin(angle)));}}const curve=new THREE.CatmullRomCurve3(points,true);basket.add(new THREE.Mesh(new THREE.TubeGeometry(curve,128,radius,8,true),plastic));}
 // Rounded structural rails and real open gaps, rather than a printed lattice.
 rail(4.3,3,.55,.085);rail(4.23,2.93,.4,.052);rail(3.6,2.22,-.62,.055);rail(4,2.65,-.05,.035);
 for(let i=0;i<31;i++){const x=-1.7+i*3.4/30;strut([x,-.62,-1.06],[x,-.62,1.06],.027,pale);}
 for(let i=0;i<11;i++){const z=-1.04+i*2.08/10;strut([-1.72,-.645,z],[1.72,-.645,z],.023);}
 for(let side of [-1,1]){
  for(let i=0;i<=26;i++){const x=-1.95+i*3.9/26;strut([x,.42,side*1.43],[x*.86,-.6,side*1.09],.03);}
  for(let i=0;i<=17;i++){const z=-1.3+i*2.6/17;strut([side*2.08,.42,z],[side*1.77,-.6,z*.8],.03);}
  strut([-1.7,.59,side*1.43],[1.7,.59,side*1.43],.035,pale);
 }
 const handleMat=new THREE.MeshStandardMaterial({color:0x23384d,roughness:.45});
 // Two folded handles lie along the long edges.
 for(let side of [-1,1]){strut([-1.4,.66,side*1.32],[1.4,.66,side*1.32],.035,handleMat);}
 // Bake each bar into the same basket-local coordinate frame. A shared field then
 // moves intersecting rails coherently, including normals, rather than shaking parts.
 basket.traverse(mesh=>{if(!mesh.isMesh)return;mesh.updateMatrix();mesh.geometry.applyMatrix4(mesh.matrix);mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.set(1,1,1);mesh.updateMatrix();mesh.geometry.computeBoundingSphere();mesh.geometry.boundingSphere.radius+=.08;});
 // Batch by material without changing any vertices, normals, UVs or triangles.
 // This replaces roughly 140 separate basket draw submissions with three meshes.
 const batches=new Map();
 for(const mesh of [...basket.children]){if(!mesh.isMesh)continue;const list=batches.get(mesh.material)??[];list.push(mesh.geometry);batches.set(mesh.material,list);basket.remove(mesh);}
 for(const [material,parts] of batches){
  const vertices=parts.reduce((n,g)=>n+g.attributes.position.count,0),indices=parts.reduce((n,g)=>n+(g.index?.count??g.attributes.position.count),0);
  const merged=new THREE.BufferGeometry();
  for(const [name,size] of [['position',3],['normal',3],['uv',2]]){const values=new Float32Array(vertices*size);let offset=0;for(const part of parts){values.set(part.attributes[name].array,offset);offset+=part.attributes[name].array.length;}merged.setAttribute(name,new THREE.BufferAttribute(values,size));}
  const index=new Uint32Array(indices);let cursor=0,baseVertex=0;
  for(const part of parts){const count=part.index?.count??part.attributes.position.count;for(let i=0;i<count;i++)index[cursor++]=baseVertex+(part.index?part.index.getX(i):i);baseVertex+=part.attributes.position.count;}
  merged.setIndex(new THREE.BufferAttribute(index,1));merged.computeBoundingSphere();merged.boundingSphere.radius+=.08;
  basket.add(new THREE.Mesh(merged,material));for(const part of parts)part.dispose();
 }
 for(const material of [plastic,pale,handleMat])attachBasketRipple(material,rippleUniforms);
 const rippleRay=new THREE.Raycaster(),ripplePlane=new THREE.Plane(new THREE.Vector3(0,1,0),.6),ripplePoint=new THREE.Vector3(),rippleInverse=new THREE.Matrix4();
 function triggerRipple(screenX,screenY,now=performance.now()){
  if(reduced)return;
  camera.updateMatrixWorld();basket.updateWorldMatrix(true,false);
  rippleRay.setFromCamera(new THREE.Vector2(screenX/w*2-1,1-screenY/h*2),camera);
  rippleInverse.copy(basket.matrixWorld).invert();const ray=rippleRay.ray.clone().applyMatrix4(rippleInverse);
  const point=ray.intersectPlane(ripplePlane,ripplePoint);
  rippleCenters[rippleSlot].set(point?THREE.MathUtils.clamp(point.x,-1.7,1.7):0,point?THREE.MathUtils.clamp(point.z,-1.05,1.05):0);
  rippleStarts[rippleSlot]=now;rippleSlot=(rippleSlot+1)%RIPPLE_SETTINGS.capacity;
 }
 function clearRipples(){rippleStarts.fill(-Infinity);rippleTimes.fill(-1);rippleUniforms.uRippleActive.value=0;}
 function hasActiveRipples(now=performance.now()){return !reduced&&rippleStarts.some(start=>now-start>=0&&now-start<RIPPLE_SETTINGS.duration*1000);}
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=256;shadowCanvas.height=256;const sc=shadowCanvas.getContext('2d'),gradient=sc.createRadialGradient(128,128,8,128,128,128);gradient.addColorStop(0,'rgba(22,34,53,.28)');gradient.addColorStop(.5,'rgba(22,34,53,.14)');gradient.addColorStop(1,'rgba(22,34,53,0)');sc.fillStyle=gradient;sc.fillRect(0,0,256,256);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.position.z=-300;scene.add(shadow);
 const textCanvas=document.createElement('canvas');textCanvas.width=1600;textCanvas.height=1000;
 const tc=textCanvas.getContext('2d');tc.fillStyle='#f5f5f5';tc.font='58px Helvetica, Inter, Arial';tc.textBaseline='middle';
 const segments=["嗨，我是蔡华凯，也可以叫我 HUAK。", "我喜欢从日常生活里收集灵感：一个顺手的操作、一段有趣的对话，或是一次让人困惑的使用经历，都可能成为设计的起点。这个篮子里，装着我的观察、尝试，以及正在慢慢成形的想法。", "我也在探索 AI 与设计协作的可能，把想法做成可以点击、可以体验的作品，再从真实的反馈中继续改进。", "欢迎翻翻我的灵感篮子。这里有作品，也有作品背后的思考。"];
 const lines=[[]];let lineWidth=0;
 for(const segment of segments){const photo=images[segment];const tokens=photo?[{image:photo,w:95}]:(segment.match(/[A-Za-z0-9®]+|[^\S\r\n]+|[^\s]/gu)??[]).map(word=>({word,w:tc.measureText(word).width}));for(const token of tokens){if(lineWidth+token.w>1540){lines.push([]);lineWidth=0;}lines.at(-1).push(token);lineWidth+=token.w;}}
 const lineHeight=64;textCanvas.height=lines.length*lineHeight+8;tc.fillStyle='#f5f5f5';tc.font='58px Helvetica, Inter, Arial';tc.textBaseline='middle';for(let row=0;row<lines.length;row++){const line=lines[row];let x=(1600-line.reduce((n,t)=>n+t.w,0))/2;for(const token of line){if(token.image){tc.save();tc.beginPath();tc.roundRect(x,row*lineHeight+7,85,49,12);tc.clip();tc.drawImage(token.image,x,row*lineHeight+7,85,49);tc.restore();}else tc.fillText(token.word,x,row*lineHeight+34);x+=token.w;}}
 const usedHeight=lines.length*lineHeight+8;
 const cropped=document.createElement('canvas');cropped.width=1600;cropped.height=usedHeight;cropped.getContext('2d').drawImage(textCanvas,0,0);
 const texture=new THREE.CanvasTexture(cropped);texture.colorSpace=THREE.SRGBColorSpace;
 const uniforms={map:{value:texture},alpha:{value:0},mouth:{value:0},blur:{value:0}};
 const ink=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthTest:false,depthWrite:false,uniforms,vertexShader:`varying vec2 vUv;varying float vY;void main(){vUv=uv;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D map;uniform float alpha;uniform float mouth;uniform float blur;varying vec2 vUv;varying float vY;void main(){vec4 c=texture2D(map,vUv)*.5;c+=texture2D(map,vUv+vec2(blur,0.))*.125;c+=texture2D(map,vUv-vec2(blur,0.))*.125;c+=texture2D(map,vUv+vec2(0.,blur))*.125;c+=texture2D(map,vUv-vec2(0.,blur))*.125;float edge=smoothstep(mouth-4.,mouth+20.,vY);gl_FragColor=vec4(c.rgb,c.a*alpha*edge);}`});
 let geometry=new THREE.PlaneGeometry(1,1,70,90),textMesh=new THREE.Mesh(geometry,ink);textMesh.frustumCulled=false;textMesh.renderOrder=4;scene.add(textMesh);let w=0,h=0,textW,textH,textDirty=true,lastTextS=NaN,lastTextPour=NaN;
 function resize(width,height){textDirty=true;w=width;h=height;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=2*Math.atan(h/2400)*180/Math.PI;camera.updateProjectionMatrix();textW=Math.min(w*.79,1120);if(w<700)textW=w*.91;textH=textW*usedHeight/1600;const safeTop=Math.max(128,h*.17),availableHeight=Math.max(100,h-safeTop-100);if(textH>availableHeight){const fit=availableHeight/textH;textW*=fit;textH*=fit;}}
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 function render({launch,s,pourS=s,near,load,px,py,impact,now=performance.now()}){
  let activeRippleCount=0;for(let i=0;i<rippleTimes.length;i++){const age=(now-rippleStarts[i])/1000;rippleTimes[i]=age>=0&&age<RIPPLE_SETTINGS.duration?age:-1;if(rippleTimes[i]>=0)activeRippleCount++;}rippleUniforms.uRippleActive.value=activeRippleCount;
  const e=ease(launch)+Math.max(0,launch-1)*.65,pour=ease(s/2.4),leave=ease((s-2)/1.2);
  const base=Math.min(w*(w<700?.65:.38),h*.69),width=base*(1+load*.025)+(w*.705-base)*e;
  const cy=h*.46+h*.25*e+h*.6*pour;
  basket.position.set(0,h/2-cy,0);basket.scale.setScalar(width/4.3*(1-pour*.2));
  basket.rotation.set(.98+e*.08+near*.025+impact*.025,px*.022*(1-pour),-.025+py*.014+near*.018);
  basket.position.y-=impact*8;basket.visible=leave<.99;plastic.emissive.setRGB(near*.015,near*.04,near*.065);
  shadow.position.set(0,h/2-cy-h*.13,-300);shadow.scale.set(width*1.24,width*.55,1);shadow.material.opacity=(1-leave)*(.7+near*.15);
  textMesh.visible=pourS>0&&s<3.1;
  if(textMesh.visible&&(textDirty||lastTextS!==s||lastTextPour!==pourS)){
  const progress=ease(pourS/2),fade=1-ease((s-2)/.2),mouth=h/2-(h*.77+h*.22*pour);
  const pos=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<pos.count;i++){const u=uv.getX(i),v=uv.getY(i),row=1-v,t=ease((progress-row*.26)/.74);const finalY=h/2-Math.max(128,h*.17)-row*textH;let y=mouth+t*(finalY-mouth);const spread=.15+.85*ease((y-mouth)/(h*.48));let x=(u-.5)*textW*spread;x-=w*.25*ease((s-2)/1);y+=Math.sin(t*Math.PI)*(1-(u*2-1)**2)*h*.07;pos.setXYZ(i,x,y,10);}
  pos.needsUpdate=true;uniforms.mouth.value=mouth;uniforms.alpha.value=(pourS>0?1:0)*fade;uniforms.blur.value=reduced?0:Math.max(0,.004*(1-progress));lastTextS=s;lastTextPour=pourS;textDirty=false;
  }
  renderer.render(scene,camera);
 }
 resize(innerWidth,innerHeight);return {resize,render,triggerRipple,clearRipples,hasActiveRipples,dispose(){renderer.dispose();geometry.dispose();texture.dispose();}};
}
