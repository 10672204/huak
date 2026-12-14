import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AnimatePresence, motion, useReducedMotion} from 'framer-motion';
const ease=[0.4,0,0.2,1] as const;
export function LoadingScreen({onComplete}:{onComplete:()=>void}){
 const [progress,setProgress]=useState(0),[wordIndex,setWordIndex]=useState(0);
 const complete=useRef(onComplete),reduced=useReducedMotion();
 useEffect(()=>{complete.current=onComplete;},[onComplete]);
 useEffect(()=>{
  let frame=0,delay:ReturnType<typeof setTimeout>,start:number|undefined;
  const tick=(now:number)=>{start??=now;const value=Math.min(100,(now-start)/2700*100);setProgress(value);if(value<100)frame=requestAnimationFrame(tick);else delay=setTimeout(()=>complete.current(),400);};
  frame=requestAnimationFrame(tick);
  const words=setInterval(()=>setWordIndex(index=>{if(index>=1)clearInterval(words);return Math.min(2,index+1);}),900);
  return()=>{cancelAnimationFrame(frame);clearInterval(words);clearTimeout(delay);};
 },[]);
 return <motion.div className="loading-screen" role="status" aria-label="正在加载 HUAK 作品集" exit={{opacity:0}} transition={{duration:reduced?0:.6,ease}}>
  <motion.div className="loading-label" initial={{opacity:0,y:reduced?0:-20}} animate={{opacity:1,y:0}} transition={{duration:.6,delay:.1}}>Portfolio</motion.div>
  <div className="loading-words" aria-hidden="true"><AnimatePresence mode="wait"><motion.span key={wordIndex} initial={{opacity:0,y:reduced?0:20}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduced?0:-20}} transition={{duration:reduced?0:.4,ease}}>{['Design','Create','Inspire'][wordIndex]}</motion.span></AnimatePresence></div>
  <motion.div className="loading-counter" aria-hidden="true" initial={{opacity:0,y:reduced?0:20}} animate={{opacity:1,y:0}} transition={{duration:.6,delay:.1}}>{Math.round(progress).toString().padStart(3,'0')}</motion.div>
  <div className="loading-track"><motion.div className="loading-fill" initial={{scaleX:0}} animate={{scaleX:progress/100}} transition={{duration:.1,ease:'linear'}}/></div>
 </motion.div>;
}
export function AppWrapper(){
 const [isLoading,setIsLoading]=useState(true);
 useEffect(()=>{const children=[...document.body.children].filter(node=>node.id!=='loading-root'&&node.tagName!=='SCRIPT') as HTMLElement[];children.forEach(node=>node.inert=true);return()=>children.forEach(node=>node.inert=false);},[]);
 const reveal=()=>{document.documentElement.classList.remove('portfolio-loading');document.querySelectorAll<HTMLElement>('body > [inert]').forEach(node=>node.inert=false);window.dispatchEvent(new Event('portfolio-loaded'));};
 return <AnimatePresence mode="wait" onExitComplete={reveal}>{isLoading&&<LoadingScreen key="loader" onComplete={()=>setIsLoading(false)}/>}</AnimatePresence>;
}
const root=document.getElementById('loading-root');if(root)createRoot(root).render(<AppWrapper/>);
