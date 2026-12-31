'use strict';
(() => {
  const {isEnhancedHome,isGoogleHome,dimensions,clipPath}=globalThis.RaccoonEnhancedLayout;
  if(!isEnhancedHome(location.href)||window!==window.top)return;
  const origin=chrome.runtime.getURL('').replace(/\/$/,'');
  let iframe,ready=false,shown=false,modal=false,toast=false,last='',started=false,raf=0,observer;
  function important(node,styles){for(const [key,val] of Object.entries(styles))if(node.style.getPropertyValue(key)!==val||node.style.getPropertyPriority(key)!=='important')node.style.setProperty(key,val,'important');}
  function fallback(){
    if(shown||!isGoogleHome(location.href))return;
    iframe?.remove();
    // No remote data or credentials are handled by this extension.
    const b=document.createElement('button');
    b.textContent='NewTab Plus · 打开本地管理';
    important(b,{position:'fixed',left:'12px',bottom:'76px','z-index':'10',padding:'10px 14px',border:'1px solid #9aa0a6','border-radius':'18px',background:'#fff',color:'#3c4043',cursor:'pointer','font':'13px Arial,sans-serif'});
    b.addEventListener('click',()=>chrome.runtime.sendMessage({type:'raccoon-open-local'}));
    document.body.append(b);
  }
  // Find the real search form without copying Google's internal HTML or touching account controls.
  function searchForm(){
    const query=document.querySelector('textarea[name="q"],input[name="q"]');
    return query?.closest('form')||document.querySelector('form[role="search"]');
  }
  function visible(el){if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none';}
  function update(){
    raf=0;
    if(!iframe?.isConnected)return;
    if(!isGoogleHome(location.href)){iframe.remove();observer?.disconnect();return;}
    const form=searchForm();
    if(!form||!visible(form)){shown=false;important(iframe,{visibility:'hidden'});return;}
    const rect=form.getBoundingClientRect();
    const footer=document.querySelector('footer,[role="contentinfo"]');
    const footerTop=visible(footer)?footer.getBoundingClientRect().top:innerHeight-52;
    const layout=dimensions(innerWidth,innerHeight,rect.bottom,footerTop);
    let rgb=getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g)?.map(Number)||[];
    if(rgb.length<3||(rgb.length>=4&&rgb[3]<0.5))rgb=getComputedStyle(document.documentElement).backgroundColor.match(/[\d.]+/g)?.map(Number)||[];
    const dark=rgb.length>=3&&(rgb.length<4||rgb[3]>0.5)?(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)<128:matchMedia('(prefers-color-scheme: dark)').matches;
    // Let Google's native suggestions stay visible above our grid while typing.
    const query=form.querySelector('textarea[name="q"],input[name="q"]');
    const searchOpen=Boolean(query&&document.activeElement===query&&(query.value||query.getAttribute('aria-expanded')==='true'));
    // Google's popover has priority; never cover its account/app iframe or native dialogs.
    const nativeOverlay=Array.from(document.querySelectorAll('iframe,[role="dialog"]')).some(el=>{
      if(el===iframe||!visible(el))return false;
      const r=el.getBoundingClientRect();
      return r.width>180&&r.height>100&&r.right>layout.x&&r.left<layout.x+layout.gridWidth&&r.bottom>layout.top&&r.top<layout.bottom;
    });
    shown=ready;
    important(iframe,{'clip-path':clipPath(layout,innerWidth,innerHeight,modal,toast,searchOpen||nativeOverlay),visibility:ready?'visible':'hidden','z-index':modal?'2147483646':'1'});
    const payload={type:'raccoon-layout',layout,dark};
    if(ready){const json=JSON.stringify(payload);if(json!==last){iframe.contentWindow.postMessage(payload,origin);last=json;}}
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(update);}
  window.addEventListener('message',e=>{
    if(!iframe||e.source!==iframe.contentWindow||e.origin!==origin)return;
    if(e.data?.type==='raccoon-frame-ready'){ready=true;last='';schedule();}
    if(e.data?.type==='raccoon-frame-state'){
      modal=e.data.modal===true;toast=e.data.toast===true;schedule();
    }
  });
  function start(){
    if(started||!document.body)return;started=true;
    iframe=document.createElement('iframe');
    iframe.title='NewTab Plus 分类与快捷方式';iframe.src=chrome.runtime.getURL('enhanced.html');
    iframe.referrerPolicy='no-referrer';
    important(iframe,{position:'fixed',inset:'0',width:'100vw',height:'100vh',border:'0',margin:'0',padding:'0',background:'transparent','z-index':'1',visibility:'hidden'});
    document.body.append(iframe);
    window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,true);
    document.addEventListener('focusin',schedule,true);document.addEventListener('focusout',schedule,true);document.addEventListener('input',schedule,true);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change',schedule);
    observer=new MutationObserver(records=>{if(records.some(r=>r.target!==iframe))schedule();});
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','aria-expanded']});
    // Only the extension receives geometry; the Google page never receives backup contents or labels.
    const ro=new ResizeObserver(schedule);ro.observe(document.body);if(searchForm())ro.observe(searchForm());
    schedule();setTimeout(fallback,6500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
