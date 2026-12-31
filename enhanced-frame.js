'use strict';
(() => {
  const parentOrigin='https://www.google.com';
  if(window.parent===window||location.ancestorOrigins?.[0]!==parentOrigin)return;
  const root=document.documentElement;
  const post=data=>window.parent.postMessage(data,parentOrigin);
  let previous='';
  const stateObserver=new MutationObserver(()=>{
    const state={type:'raccoon-frame-state',modal:!!document.querySelector('dialog[open]'),toast:document.getElementById('toast').classList.contains('show')};
    const next=JSON.stringify(state);if(next!==previous){post(state);previous=next;}
  });
  stateObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','class']});
  addEventListener('message',e=>{
    if(e.source!==window.parent||e.origin!==parentOrigin||e.data?.type!=='raccoon-layout')return;
    const l=e.data.layout;
    if(!l||!['sidebar','sidebarX','top','bottom','x','gridWidth'].every(k=>Number.isFinite(l[k])&&l[k]>=0&&l[k]<=100000))return;
    for(const [k,v] of Object.entries({'--sidebar':l.sidebar,'--sidebar-x':l.sidebarX,'--grid-top':l.top,'--grid-left':l.x,'--grid-width':l.gridWidth,'--grid-height':Math.max(0,l.bottom-l.top),'--sidebar-height':l.bottom}))root.style.setProperty(k,v+'px');
    root.dataset.theme=e.data.dark===true?'dark':'light';
  });
  post({type:'raccoon-frame-ready'});
})();
