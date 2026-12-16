
'use strict';
(()=>{
 const dialog=document.querySelector('#arcade-dialog');
 const trigger=document.querySelector('.arcade-open');
 if(!dialog||!trigger)return;
 const slot=dialog.querySelector('.arcade-frame-slot');
 const close=dialog.querySelector('.arcade-close');
 let frame=null,previousFocus=null;
 function openGame(event){
  if(event&&(event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))return;
  if(typeof dialog.showModal!=='function')return;
  if(event)event.preventDefault();
  if(dialog.open)return;
  previousFocus=document.activeElement;
  frame=document.createElement('iframe');
  frame.title='Cele trei jocuri ale lui Alex: genuflexiuni, gantere și bandă';
  frame.src='joc/index.html';
  frame.setAttribute('allow','clipboard-write; web-share');
  slot.replaceChildren(frame);
  dialog.showModal();document.documentElement.classList.add('arcade-is-open');close.focus();
 }
 trigger.addEventListener('click',openGame);
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
 dialog.addEventListener('close',()=>{slot.replaceChildren();frame=null;document.documentElement.classList.remove('arcade-is-open');if(previousFocus&&previousFocus.isConnected)previousFocus.focus({preventScroll:true});});
 window.addEventListener('message',event=>{if(event.origin===location.origin&&frame&&event.source===frame.contentWindow&&event.data?.type==='alex-arcade-close')dialog.close();});
 if(location.hash==='#provocare')openGame();
})();
