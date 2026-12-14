// Preserve continuous scrolling; briefly soften movement across page boundaries.
export function installPageStops({enabled,height}){
 const pages=[3,4.25,5.5,6.75,8];
 let pauseUntil=0,previous=scrollY,softBoundary=null;
 const available=target=>enabled()&&!document.body.classList.contains('project-open')&&!target.closest('dialog,input,textarea,select,[contenteditable]');
 addEventListener('scroll',()=>{
  const current=scrollY;
  if(enabled()&&!document.body.classList.contains('project-open')){
   const crossed=pages.find(page=>{const y=page*height();return previous<y&&current>=y||previous>y&&current<=y;});
   if(crossed!==undefined&&softBoundary!==crossed){pauseUntil=performance.now()+180;softBoundary=crossed;}
   if(softBoundary!==null&&Math.abs(current/height()-softBoundary)>.15)softBoundary=null;
  }
  previous=current;
 },{passive:true});
 addEventListener('wheel',event=>{
  if(event.ctrlKey||!available(event.target)||scrollY/height()<2.9||scrollY/height()>8.1||performance.now()>=pauseUntil)return;
  event.preventDefault();
  const unit=event.deltaMode===1?16:event.deltaMode===2?height():1;
  const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
  window.scrollBy({top:delta*unit*.3,behavior:'instant'});
 },{passive:false});
}
