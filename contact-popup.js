'use strict';
(()=>{
 const dialog=document.querySelector('#contact-dialog');
 if(!dialog)return;
 const triggers=document.querySelectorAll('[data-contact-open]');
 const close=dialog.querySelector('.contact-dialog-close');
 const name=dialog.querySelector('[name="name"]');
 let previousFocus=null;
 function open(event){
  if(event&&(event.button>0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey))return;
  if(typeof dialog.showModal!=='function')return;
  if(event)event.preventDefault();
  if(dialog.open)return;
  previousFocus=document.activeElement;
  dialog.showModal();document.documentElement.classList.add('contact-popup-is-open');
  name.focus({preventScroll:true});
 }
 triggers.forEach(trigger=>trigger.addEventListener('click',open));
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
 });
 dialog.addEventListener('close',()=>{
  document.documentElement.classList.remove('contact-popup-is-open');
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 });
})();
