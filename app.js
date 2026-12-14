import {installPageStops} from './page-stops.js';
import {clamp,smooth,timeline,inBasket,projectGear,storyPosition,packEase,SECTION_SCREENS} from './progress.js';
const $=s=>document.querySelector(s),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const state={automaticPour:0,autoPacking:false,autoPackElapsed:0,launch:0,launchVelocity:0,targetLaunch:0,s:0,targetS:0,packed:[],unlocked:false,wasScrolled:false,rewinding:false,frame:0,last:0,px:0,py:0,impact:0,near:0};
const layout={w:innerWidth,h:innerHeight,trackWidth:0,basket:{cx:0,cy:0,width:0,height:0}};
const items=[...document.querySelectorAll('.gear')].map((node,index)=>({node,id:node.dataset.item,index,x:0,y:0,tx:0,ty:0,vx:0,vy:0,angle:0,scale:1,pack:0,packing:false,drag:null,home:{x:0,y:0,width:0},release:{x:0,y:0}}));
const images={};let gl=null,typingTimer,blinkTimer,typeVersion=0,pendingResize=false,lastReply=[],eyeX=0,eyeY=0,hintedSection=null,pendingNavigation=null,spiritTimer,spiritIdleTimer;
const bubble=$('#bubble'),announcement=$('#announcement');
const pictureHints={resume:'点击这张图片，可以查看我的完整简历',moyou:'点击骑行图片，可以查看摩友 App 完整项目',t3:'点击这张图片，可以查看 T3 出行完整项目'};
function activePicture(){const t=timeline(storyPosition(state.s,smooth(state.automaticPour)));return t.unfold>.85?['resume','moyou','t3',null,null][Math.round(t.horizontal*4)]:null;}
function spiritMood(mood='idle',duration=850){clearTimeout(spiritTimer);$('#mascot').dataset.mood=reduced?'idle':mood;if(mood!=='idle'&&!reduced)spiritTimer=setTimeout(()=>{$('#mascot').dataset.mood='idle';},duration);}
function spiritIdle(){if(reduced)return;spiritIdleTimer=setTimeout(()=>{spiritMood(Math.random()>.5?'dots':'alert',900);spiritIdle();},11000+Math.random()*5000);}
function say(text){spiritMood('dots',650);clearTimeout(typingTimer);const version=++typeVersion;bubble.classList.toggle('typing',!reduced);if(reduced){bubble.textContent=text;return;}let i=0;bubble.textContent='';function type(){if(version!==typeVersion)return;bubble.textContent=text.slice(0,++i);if(i<text.length){const letter=text[i-1];typingTimer=setTimeout(type,38+Math.random()*32+(letter===' '?40:0)+(/[.!?·，。！？、]/.test(letter)?220:0));}else bubble.classList.remove('typing');}type();}
const replies={camera:['把沿途的灵感拍下来','今天也有值得记录的瞬间','带上相机，一起出发','把这份回忆装进篮子'],headphones:['Find your rhythm','Take your favourite song along','Pack your music and inspiration','Good sounds, good company'],bottle:['记得喝水，也记得休息','带上水瓶，继续探索','补充一点能量再出发','灵感和水分都不能少']};
function hoverReply(item){const choices=replies[item.id].filter(line=>!lastReply.includes(line));const text=choices[Math.floor(Math.random()*choices.length)]??replies[item.id][0];lastReply.push(text);lastReply=lastReply.slice(-6);say(text);}
function updateCount(){const count=state.packed.length;$('#count').textContent=count;$('#stash').setAttribute('aria-label',`已收纳 ${count} 件，共 3 件`);announcement.textContent=`已收纳 ${count} 件物品，共 3 件`;}
function measure(){layout.w=innerWidth;layout.h=innerHeight;for(const item of items){const r=item.node.getBoundingClientRect();const style=getComputedStyle(item.node);const width=parseFloat(style.width);item.home={x:parseFloat(style.left)+width/2,y:parseFloat(style.top)+width/2,width};}
 const width=Math.min(layout.w*(layout.w<700?.65:.38),layout.h*.69);layout.basket={cx:layout.w/2,cy:layout.h*.46,width:width*.93,height:width*.69};layout.trackWidth=5*layout.w;gl?.resize(layout.w,layout.h);pendingResize=false;}
function wake(){if(!state.frame)state.frame=requestAnimationFrame(frame);}
function unlock(){state.autoPacking=false;state.unlocked=true;state.targetLaunch=1;document.body.classList.remove('locked');document.body.classList.add('unlocked');$('#restart').hidden=false;$('#scroll-hint').hidden=false;$('#scroll-hint').textContent='文字自动展开 · 下滑继续浏览';say("收齐啦，让我的故事慢慢展开");wake();}
function autoPack(){if(state.unlocked||state.rewinding||state.autoPacking)return;state.autoPacking=true;state.autoPackElapsed=0;say('正在收纳，马上为你展开作品集');wake();}
function pack(item,contact=null){if(item.packing||state.packed.includes(item.id))return;item.drag=null;item.packing=true;item.packStartedAt=null;item.node.dataset.packing='true';item.ripplePending=contact??{x:layout.basket.cx,y:layout.basket.cy};item.release={x:item.x,y:item.y};state.packed.push(item.id);updateCount();state.impact=1;say(`${item.id==='camera'?'相机':item.id==='headphones'?'耳机':'水瓶'}已收好 · ${state.packed.length}/3`);item.node.setAttribute('aria-disabled','true');spiritMood('alert',950);wake();}
function restart(){if(!state.packed.length){say('嗨，把灵感装进篮子吧');return;}state.rewinding=true;state.wasScrolled=true;window.scrollTo({top:0,behavior:reduced?'instant':'smooth'});if(scrollY<2){state.targetS=0;if(state.launch<.01)resetGame();else state.targetLaunch=0;}wake();}
function resetGame(){pendingNavigation=null;gl?.clearRipples?.();hintedSection=null;state.automaticPour=0;state.autoPacking=false;state.autoPackElapsed=0;state.launch=state.targetLaunch=state.launchVelocity=0;state.s=state.targetS=0;state.unlocked=false;state.wasScrolled=false;state.rewinding=false;state.packed=[];for(const item of items){item.packing=false;item.packStartedAt=null;item.node.dataset.packing='false';item.ripplePending=null;item.pack=0;item.tx=item.ty=0;item.node.removeAttribute('aria-disabled');item.node.tabIndex=0;}updateCount();document.body.classList.add('locked');document.body.classList.remove('unlocked');$('#restart').hidden=true;$('#scroll-hint').hidden=true;say('嗨，把灵感装进篮子吧');wake();}
function release(event,item,cancel=false){const drag=item.drag;if(!drag||drag.id!==event.pointerId)return;if(!cancel){item.tx=drag.ox+event.clientX-drag.x;item.ty=drag.oy+event.clientY-drag.y;item.x=item.tx;item.y=item.ty;}item.drag=null;if(item.node.hasPointerCapture(event.pointerId))item.node.releasePointerCapture(event.pointerId);const cx=item.home.x+item.tx,cy=item.home.y+item.ty;
 if(!cancel&&(inBasket(event.clientX,event.clientY,layout.basket)||inBasket(cx,cy,layout.basket)))pack(item,{x:event.clientX,y:event.clientY});else{item.tx=item.ty=0;say('差一点，拖到篮子里面再松手');}wake();}
for(const item of items){item.node.addEventListener('pointerenter',()=>{if(!item.packing)hoverReply(item);});item.node.addEventListener('pointerdown',event=>{if(event.button!==0||!event.isPrimary||item.packing||state.launch>.01)return;item.drag={id:event.pointerId,x:event.clientX,y:event.clientY,ox:item.tx,oy:item.ty};item.node.setPointerCapture(event.pointerId);event.preventDefault();wake();});item.node.addEventListener('pointermove',event=>{if(item.drag?.id!==event.pointerId)return;item.tx=item.drag.ox+event.clientX-item.drag.x;item.ty=item.drag.oy+event.clientY-item.drag.y;wake();});item.node.addEventListener('pointerup',event=>release(event,item));item.node.addEventListener('pointercancel',event=>release(event,item,true));item.node.addEventListener('lostpointercapture',event=>{if(item.drag)release(event,item,true);});item.node.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!item.packing&&state.launch<.01){event.preventDefault();pack(item);}});}
function onScroll(){if(!state.unlocked){if(scrollY>0)autoPack();return;}const next=clamp(scrollY/layout.h,0,9),forward=next>state.targetS+.0001;state.targetS=next;if(state.rewinding&&forward){state.rewinding=false;state.targetLaunch=1;}if(state.targetS>.08)state.wasScrolled=true;if(state.wasScrolled&&scrollY<2){state.rewinding=true;state.targetLaunch=0;}wake();}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{pendingResize=true;wake();},{passive:true});addEventListener('wheel',event=>{if(!state.unlocked&&event.deltaY>2){event.preventDefault();autoPack();return;}if(state.unlocked&&state.rewinding&&event.deltaY>2){state.rewinding=false;state.targetLaunch=1;wake();}if(state.unlocked&&event.deltaY<0&&scrollY<2){state.rewinding=true;state.targetLaunch=0;wake();}},{passive:false});
installPageStops({enabled:()=>state.unlocked&&!state.rewinding,height:()=>layout.h});
let scrollTouch=null;
addEventListener('touchstart',event=>{if(event.touches.length===1&&!event.target.closest('.gear,button,a'))scrollTouch=event.touches[0].clientY;else scrollTouch=null;},{passive:true});
addEventListener('touchmove',event=>{if(scrollTouch!==null&&!state.unlocked&&scrollTouch-event.touches[0].clientY>24){autoPack();scrollTouch=null;}},{passive:true});
addEventListener('touchend',()=>{scrollTouch=null;},{passive:true});
addEventListener('keydown',event=>{if(!state.unlocked&&['ArrowDown','PageDown',' '].includes(event.key)&&!event.target.closest('button,a,input,textarea,[contenteditable]')){event.preventDefault();autoPack();}});
addEventListener('pointermove',event=>{state.px=(event.clientX/layout.w-.5)*2;state.py=(event.clientY/layout.h-.5)*2;eyeX=clamp(state.px,-1,1)*4;eyeY=clamp(state.py,-1,1)*3;const face=$('.spirit-face');if(face)face.style.transform=`translate(${eyeX}px,${eyeY}px) rotate(${state.px*7}deg)`;wake();},{passive:true});
function nextBlink(){blinkTimer=setTimeout(()=>{for(const eye of document.querySelectorAll('.eye'))eye.style.scale='1 .07';setTimeout(()=>{for(const eye of document.querySelectorAll('.eye'))eye.style.scale='1 1';},reduced?0:170);nextBlink();},3800+Math.random()*2400);}
const startReading=()=>navigateSection('resume');
$('#scroll-hint').addEventListener('click',startReading);$('#scroll-hint').addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();startReading();}});
$('#mascot').addEventListener('click',()=>say(pictureHints[activePicture()]??(state.unlocked?'介绍会自动展开，下滑继续浏览':'拖动物品装篮，也可以下滑自动收纳')));
$('#restart').addEventListener('click',restart);$('#footer-restart').addEventListener('click',restart);$('#stash').addEventListener('click',()=>say(`${state.packed.length}/3. ${state.unlocked?'全部收齐，下滑继续看看吧':'相机、耳机和水瓶，把它们带上吧'}`));$('#menu-toggle').addEventListener('click',()=>{const opened=$('#menu').hidden;$('#menu').hidden=!opened;$('#menu-toggle').setAttribute('aria-expanded',opened);});
function navigateSection(section){
 $('#menu').hidden=true;$('#menu-toggle').setAttribute('aria-expanded','false');
 if(section==='home'){pendingNavigation=null;restart();return;}
 if(SECTION_SCREENS[section]===undefined)return;
 pendingNavigation=section;state.rewinding=false;
 if(!state.unlocked)autoPack();wake();
}
for(const button of document.querySelectorAll('[data-jump]'))button.addEventListener('click',()=>navigateSection(button.dataset.jump));
addEventListener('keydown',event=>{if(event.key==='Escape'){$('#menu').hidden=true;$('#menu-toggle').setAttribute('aria-expanded','false');}});
function frame(now){state.frame=0;if(pendingResize)measure();const dt=Math.min(.035,Math.max(.001,(now-(state.last||now-16))/1000));state.last=now;const follow=reduced?1:1-Math.exp(-dt*13);state.s+=(state.targetS-state.s)*follow;if(reduced){state.launch=state.targetLaunch;state.launchVelocity=0;}else{state.launchVelocity+=(state.targetLaunch-state.launch)*dt*100;state.launchVelocity*=Math.exp(-dt*12);state.launch+=state.launchVelocity*dt;}if(Math.abs(state.s-state.targetS)<.001)state.s=state.targetS;if(Math.abs(state.launch-state.targetLaunch)<.001&&Math.abs(state.launchVelocity)<.005){state.launch=state.targetLaunch;state.launchVelocity=0;}state.impact*=Math.exp(-dt*8);if(state.autoPacking){state.autoPackElapsed+=dt;for(const item of items){if(state.autoPackElapsed>=item.index*.14)pack(item);}}
 const targetPour=state.unlocked&&!state.rewinding&&state.launch>.93?1:0;const pourDelta=targetPour-state.automaticPour;state.automaticPour+=Math.sign(pourDelta)*Math.min(Math.abs(pourDelta),dt/(reduced?.01:2.2));
 const t=timeline(storyPosition(state.s,smooth(state.automaticPour))),reveal=t.s;let unsettled=state.autoPacking&&!state.unlocked||Math.abs(state.automaticPour-targetPour)>.001||Math.abs(state.s-state.targetS)>.001||Math.abs(state.launch-state.targetLaunch)>.001||Math.abs(state.launchVelocity)>.005||state.impact>.001;let near=0;
 for(const item of items){
  if(item.packing){if(reduced)item.pack=1;else{item.packStartedAt??=now-16;item.pack=clamp((now-item.packStartedAt)/280);}if(item.ripplePending&&item.pack>=.08){gl?.triggerRipple?.(item.ripplePending.x,item.ripplePending.y,now);item.ripplePending=null;}if(item.pack<1)unsettled=true;}
  if(item.drag){const distance=Math.hypot(item.home.x+item.tx-layout.basket.cx,item.home.y+item.ty-layout.basket.cy);near=Math.max(near,clamp(1-distance/(layout.basket.width*.8)));}
  if(reduced){item.x=item.tx;item.y=item.ty;item.vx=item.vy=0;}else if(item.drag){item.vx=clamp((item.tx-item.x)/dt,-3000,3000);item.vy=clamp((item.ty-item.y)/dt,-3000,3000);item.x=item.tx;item.y=item.ty;}else{item.vx+=(item.tx-item.x)*dt*190;item.vy+=(item.ty-item.y)*dt*190;item.vx*=Math.exp(-dt*19);item.vy*=Math.exp(-dt*19);item.x+=item.vx*dt;item.y+=item.vy*dt;}
  if(Math.abs(item.tx-item.x)+Math.abs(item.ty-item.y)>.05||Math.abs(item.vx)+Math.abs(item.vy)>.1)unsettled=true;
  let x=item.x,y=item.y,scale=item.drag?1.08:1,opacity=1,angle=reduced?0:clamp(item.vx*.025,-10,10),blur=0;
  if(item.packing){let p=packEase(item.pack);if(state.rewinding)p*=smooth((state.launch-item.index*.08)/.35);const drop={x:layout.basket.cx-item.home.x,y:layout.basket.cy-item.home.y};const packed=projectGear(state.rewinding?{x:0,y:0}:item.release,drop,p);x=packed.x;y=packed.y;scale=packed.scale;opacity=packed.opacity;blur=p*3;angle+=p*8;}
  const gearCanShow=scrollY<2&&state.targetS<.002&&state.s<.02;item.node.style.visibility=gearCanShow?'visible':'hidden';if(!gearCanShow)opacity=0;
  const speed=Math.min(.1,Math.hypot(item.vx,item.vy)/6500),stretch=item.drag&&!reduced?speed:0;item.node.style.transform=`translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${scale*(1+stretch)},${scale/(1+stretch)})`;item.node.style.opacity=opacity;item.node.style.filter=`blur(${blur}px)`;item.node.style.pointerEvents=item.packing||state.unlocked||!gearCanShow?'none':'auto';item.node.tabIndex=item.packing||state.unlocked||!gearCanShow?-1:0;
 }
 if(state.packed.length===3&&!state.unlocked&&items.every(item=>item.pack===1))unlock();
 if(pendingNavigation&&state.unlocked){const destination=SECTION_SCREENS[pendingNavigation];pendingNavigation=null;state.rewinding=false;state.targetLaunch=1;state.automaticPour=1;window.scrollTo({top:layout.h*destination,behavior:reduced?'instant':'smooth'});wake();}
 if(state.rewinding&&scrollY<2&&state.targetS<.002&&state.s<.002&&state.launch===0&&state.automaticPour===0){resetGame();}
 state.near+=(near-state.near)*follow;
 const picture=activePicture();if(picture!==hintedSection&&!projectDialog.open){hintedSection=picture;if(picture)say(pictureHints[picture]);}
 const track=$('#story-track'),visible=t.s>2.2;track.style.visibility=visible?'visible':'hidden';track.style.opacity=t.unfold;track.style.transform=`translate3d(${-t.horizontal*(layout.trackWidth-layout.w)}px,${(1-t.unfold)*layout.h*.15}px,0) scale(${.88+t.unfold*.12})`;track.style.transformOrigin='50vw 50%';track.style.pointerEvents=t.unfold>.99?'auto':'none';track.setAttribute('aria-hidden',t.unfold<.99?'true':'false');
 $('#crew-photo').style.transform=`scale(${1+t.finish*.26})`;$('#crew-photo').style.transformOrigin='center';$('#scroll-hint').style.opacity=1-smooth(state.s/.5);$('#restart').style.opacity=state.s<.2?1:0;$('#restart').style.pointerEvents=state.s<.2?'auto':'none';$('#scroll-meter i').style.transform=`scaleX(${t.s/9})`;
 if(gl)gl.render({launch:state.launch,s:t.s,pourS:reveal,near:state.near,load:state.packed.length,px:state.px,py:state.py,impact:state.impact,now});else{
  const e=smooth(state.launch),p=smooth(t.s/2.4);$('#basket-fallback').style.transform=`translate(-50%,-50%) translateY(${layout.h*(e*.25+p*.6)}px) scale(${(1+e*.8)*(1-p*.2)})`;$('#basket-fallback').style.opacity=1-smooth((t.s-2)/1);const plain=$('#pour-fallback');plain.hidden=reveal<=0||t.s>=3;plain.style.opacity=Math.min(1,reveal*1.6)*(1-smooth((t.s-2)/.2));plain.style.transform=`translateY(${(1-smooth(reveal/2))*layout.h*.4}px)`;
 }
 if(unsettled||Math.abs(state.near-near)>.001||gl?.hasActiveRipples?.(now))wake();
}

const projectDialog=$('#project-viewer');let projectOrigin=null;
function closeProject(){projectDialog.close();}
for(const trigger of document.querySelectorAll('[data-project]')){
 const open=()=>{projectOrigin=trigger;const id=trigger.dataset.project;for(const pages of document.querySelectorAll('[data-project-pages]'))pages.hidden=pages.dataset.projectPages!==id;$('#project-title').textContent=id==='resume'?'蔡华凯 · 完整简历':id==='t3'?'T3 出行 · TT 虎冒险日记':'摩友 App · 骑行体验升级';$('#project-close').textContent=id==='resume'?'关闭简历':'关闭项目';projectDialog.showModal();document.body.classList.add('project-open');projectDialog.scrollTop=0;$('#project-close').focus();};
 trigger.addEventListener('pointerenter',()=>say(pictureHints[trigger.dataset.project]));trigger.addEventListener('focus',()=>say(pictureHints[trigger.dataset.project]));
 trigger.addEventListener('click',open);trigger.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open();}});
}
$('#project-close').addEventListener('click',closeProject);$('#project-bottom-close').addEventListener('click',closeProject);
projectDialog.addEventListener('close',()=>{document.body.classList.remove('project-open');projectOrigin?.focus({preventScroll:true});});

async function loadImage(url){const image=new Image();image.crossOrigin='anonymous';image.src=url;await Promise.race([image.decode(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Image timeout')),8000))]);return image;}
async function init(){
 measure();const manifest=await fetch('./assets/manifest.json').then(r=>r.json());
 await Promise.all(Object.entries(manifest).map(async([key,remote])=>{try{images[key]=await loadImage(remote.startsWith('./assets/')?remote:'./assets/'+key+'.webp');}catch{try{images[key]=await loadImage(remote);}catch{images[key]=null;}}}));
 for(const item of items){const image=images[(globalThis.devicePixelRatio??1)>1.25?item.id+'-3x':item.id]??images[item.id];if(image)item.node.querySelector('img').src=image.src;else{item.node.querySelector('img').alt=item.node.getAttribute('aria-label');item.node.style.background='#bbb';}}
 for(const node of document.querySelectorAll('[data-photo]')){const image=images[node.dataset.photo];if(image)node.src=image.src;else node.hidden=true;}
 document.body.classList.add('ready');measure();wake();
 try{await document.fonts?.ready;const {createScene}=await import('./scene.js');gl=await createScene($('#scene'),images,reduced);document.body.classList.add('has-gl');}catch(error){console.warn('WebGL unavailable; using the image fallback.',error);$('#pour-fallback').textContent=$('#pour-accessible p').textContent;}
 document.body.classList.add('ready');measure();wake();setTimeout(()=>say('嗨，把灵感装进篮子吧'),reduced?0:900);if(!reduced){nextBlink();spiritIdle();}
}
init().catch(error=>{console.error(error);document.body.classList.add('ready');say('加载遇到一点问题，刷新再试试吧');});
addEventListener('pagehide',event=>{if(event.persisted)return;cancelAnimationFrame(state.frame);clearTimeout(typingTimer);clearTimeout(blinkTimer);clearTimeout(spiritTimer);clearTimeout(spiritIdleTimer);gl?.dispose();});
