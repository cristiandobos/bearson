'use strict';
document.querySelectorAll('.personal-carousel').forEach(carousel=>{
 const track=carousel.querySelector('.carousel-track');
 const prev=carousel.querySelector('[data-carousel-direction="prev"]');
 const next=carousel.querySelector('[data-carousel-direction="next"]');
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 function update(){
  const end=track.scrollWidth-track.clientWidth;
  prev.disabled=track.scrollLeft<2;
  next.disabled=track.scrollLeft>=end-2;
 }
 function move(direction){
  const first=track.firstElementChild;
  if(!first)return;
  const gap=parseFloat(getComputedStyle(track).columnGap)||0;
  track.scrollBy({left:direction*(first.getBoundingClientRect().width+gap),behavior:reduceMotion.matches?'instant':'smooth'});
 }
 prev.addEventListener('click',()=>move(-1));
 next.addEventListener('click',()=>move(1));
 track.addEventListener('keydown',event=>{
  if(event.target!==track)return;
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
   event.preventDefault();move(event.key==='ArrowRight'?1:-1);
  }
 });
 track.addEventListener('scroll',update,{passive:true});
 new ResizeObserver(update).observe(track);
 update();
});
