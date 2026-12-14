export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
export function timeline(scrollScreens){const s=clamp(scrollScreens,0,9);return {s,pour:smooth(s/2),unfold:smooth((s-2.2)/.8),horizontal:clamp((s-3)/5),finish:smooth(s-8)};}
export function inBasket(x,y,rect){const nx=(x-rect.cx)/(rect.width*.43),ny=(y-rect.cy)/(rect.height*.41);return nx*nx+ny*ny<1;}
export function projectGear(start,drop,factor){return {x:start.x+(drop.x-start.x)*factor,y:start.y+(drop.y-start.y)*factor,scale:1-.75*factor,opacity:1-factor};}

// Automatic pour completes the full paragraph without moving the document.
export function storyPosition(scrollScreens,automaticPour){const s=clamp(scrollScreens,0,9);return s+2*clamp(automaticPour)*(1-smooth(s/3));}
export function pourProgress(scrollScreens,automaticPour){return storyPosition(scrollScreens,automaticPour);}

// Non-zero initial velocity removes the perceived pause after pointer release.
export function packEase(progress){return 1-(1-clamp(progress))**3;}

export const SECTION_SCREENS={resume:3,moyou:4.25,t3:5.5,beyond:6.75};
