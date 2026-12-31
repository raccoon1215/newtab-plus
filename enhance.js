'use strict';
(() => {
  const {isEnhancedHome,isGoogleHome,dimensions,clipPath,nativeRailWidth}=globalThis.RaccoonEnhancedLayout;
  if(!isEnhancedHome(location.href)||window!==window.top)return;
  const origin=chrome.runtime.getURL('').replace(/\/$/,'');
  let iframe,localButton,ready=false,shown=false,modal=false,toast=false,last='',started=false,raf=0,observer,ro,observedRail,observedForm,hiddenRails=new Map();
  function important(node,styles){for(const [key,val] of Object.entries(styles))if(node.style.getPropertyValue(key)!==val||node.style.getPropertyPriority(key)!=='important')node.style.setProperty(key,val,'important');}
  function localAccess(show,compact=false){
    if(!show){localButton?.remove();localButton=null;return;}
    if(!localButton){
      localButton=document.createElement('button');
      localButton.textContent='NewTab Plus · 打开本地管理';
      localButton.addEventListener('click',()=>chrome.runtime.sendMessage({type:'raccoon-open-local'}));
      document.body.append(localButton);
    }
    important(localButton,{position:'fixed',left:compact?'auto':'12px',right:compact?'12px':'auto',bottom:'76px','z-index':'1',padding:'10px 14px',border:'1px solid #9aa0a6','border-radius':'18px',background:'#fff',color:'#3c4043',cursor:'pointer','font':'13px Arial,sans-serif'});
  }
  function fallback(){
    if(shown||!isGoogleHome(location.href))return;
    localAccess(true,true);
  }
  // Find the real search form without copying Google's internal HTML or touching account controls.
  function searchForm(){
    const query=document.querySelector('textarea[name="q"],input[name="q"]');
    return query?.closest('form')||document.querySelector('form[role="search"]');
  }
  function visible(el){if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none';}
  // Sample the edge itself (including elements beneath our transparent iframe).
  // This finds Google's collapsed and expanded rails even without semantic tags.
  // It deliberately ignores row text, account data and Google-specific classes.
  function detectRail(form){
    const w=innerWidth,h=innerHeight,seen=new Set(),candidates=[];
    for(const x of [4,Math.min(30,w-1)])for(const y of [Math.min(64,h-1),Math.round(h*.30),Math.round(h*.55),Math.round(h*.82)]){
      for(const hit of document.elementsFromPoint(x,y)){
        for(let el=hit;el&&el!==document.body&&el!==document.documentElement;el=el.parentElement){
          if(seen.has(el))continue;seen.add(el);
          if(el===iframe||el===localButton||el.contains(form)||!visible(el))continue;
          candidates.push({el,rect:el.getBoundingClientRect()});
        }
      }
    }
    const width=nativeRailWidth(candidates.map(c=>c.rect),w,h);
    return {width,element:candidates.find(c=>width>0&&nativeRailWidth([c.rect],w,h)===width)?.el};
  }
  // Hide only the detected Google navigation rail on our enhanced homepage.
  // Never remove DOM nodes or change Google's account settings. Restore the
  // original inline display value if the same page navigates away.
  function hideRail(el){
    if(!el||!ready)return;
    if(!hiddenRails.has(el)){
      hiddenRails.set(el,[el.style.getPropertyValue('display'),el.style.getPropertyPriority('display')]);
    }
    important(el,{display:'none'});
  }
  function restoreRails(){
    for(const [el,[value,priority]] of hiddenRails){
      if(el.style.getPropertyValue('display')==='none'&&el.style.getPropertyPriority('display')==='important'){
        if(value)el.style.setProperty('display',value,priority);else el.style.removeProperty('display');
      }
    }
    hiddenRails.clear();
  }
  // Use the full visible search-bar envelope, not the asymmetric editable
  // field (which excludes microphone, Lens and AI-mode buttons).
  function searchBox(form){
    const query=form.querySelector('textarea[name="q"],input[name="q"]');
    const outer=form.getBoundingClientRect();
    if(outer.width<=innerWidth*.85&&outer.height<=140&&outer.width>=160)return outer;
    let best=visible(query)?query.getBoundingClientRect():outer;
    for(let el=query?.parentElement;el&&el!==form;el=el.parentElement){
      const r=el.getBoundingClientRect();
      if(r.width>=best.width&&r.width<=innerWidth*.85&&r.height<=140&&r.height>=best.height)best=r;
    }
    return best;
  }
  // Keep the native follow-up chips and language links below AI search visible.
  function aiSearchBottom(form,rect,railWidth){
    let bottom=rect.bottom;
    const query=form.querySelector('textarea[name="q"],input[name="q"]');
    const center=query&&visible(query)?(query.getBoundingClientRect().left+query.getBoundingClientRect().right)/2:(rect.left+rect.right)/2;
    for(const el of document.querySelectorAll('button,a,[role="button"],#SIvCob')){
      if(el===localButton||form.contains(el)||!visible(el))continue;
      const r=el.getBoundingClientRect();
      if(r.left<railWidth||r.top<rect.bottom-2||r.top>rect.bottom+150||r.bottom>rect.bottom+180||r.height>80)continue;
      if(r.right<center-450||r.left>center+450)continue;
      bottom=Math.max(bottom,r.bottom);
    }
    return bottom;
  }
  function update(){
    raf=0;
    if(!iframe?.isConnected)return;
    if(!isGoogleHome(location.href)){restoreRails();iframe.remove();localAccess(false);observer?.disconnect();ro?.disconnect();return;}
    const form=searchForm();
    if(!form||!visible(form)){shown=false;important(iframe,{visibility:'hidden'});return;}
    const native=detectRail(form);
    if(native.element&&ready)hideRail(native.element);
    const rect=searchBox(form);
    const footer=document.querySelector('footer,[role="contentinfo"]');
    const footerTop=visible(footer)?footer.getBoundingClientRect().top:innerHeight-52;
    if(ro&&observedRail!==native.element){if(observedRail)ro.unobserve(observedRail);observedRail=native.element;if(observedRail)ro.observe(observedRail);}
    if(ro&&observedForm!==form){if(observedForm)ro.unobserve(observedForm);observedForm=form;ro.observe(form);}
    const searchCenter=(rect.left+rect.right)/2;
    const layout=dimensions(innerWidth,innerHeight,aiSearchBottom(form,rect,0),footerTop,0,searchCenter,rect.left);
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
    if(layout.compact&&!modal){shown=false;important(iframe,{visibility:'hidden'});localAccess(true,true);return;}
    shown=ready;
    if(ready)localAccess(false);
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
    window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,true);document.addEventListener('transitionend',schedule,true);
    document.addEventListener('focusin',schedule,true);document.addEventListener('focusout',schedule,true);document.addEventListener('input',schedule,true);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change',schedule);
    observer=new MutationObserver(records=>{if(records.some(r=>r.target!==iframe))schedule();});
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','aria-expanded','hidden','aria-hidden']});
    // Only the extension receives geometry; the Google page never receives backup contents or labels.
    ro=new ResizeObserver(schedule);ro.observe(document.body);if(searchForm()){observedForm=searchForm();ro.observe(observedForm);}
    schedule();setTimeout(fallback,6500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
