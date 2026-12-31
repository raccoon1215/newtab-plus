'use strict';
// Pure functions are shared with the regression tests.
(() => {
  function isEnhancedHome(url){
    try{
      const u=new URL(url);
      return u.origin==='https://www.google.com'&&['/','/webhp'].includes(u.pathname)&&(u.searchParams.get('raccoon_ntp')==='1'||u.hash==='#raccoon-newtab')&&!u.searchParams.has('q');
    }catch{return false;}
  }
  function isGoogleHome(url){
    try{const u=new URL(url);return u.origin==='https://www.google.com'&&['/','/webhp'].includes(u.pathname)&&!u.searchParams.has('q');}catch{return false;}
  }
  function dimensions(width,height,searchBottom,footerTop){
    const sidebar=width<=480?100:width<=730?128:178;
    const bottom=Math.max(0,Math.min(height-12,footerTop-12));
    const top=Math.max(0,Math.min(bottom,Math.round(searchBottom+30)));
    const left=width>=900?sidebar+14:sidebar+8;
    const right=width>=900?width-sidebar-14:width-8;
    const gridWidth=Math.max(0,Math.min(1450,right-left));
    const x=Math.round(left+(Math.max(0,right-left)-gridWidth)/2);
    return {sidebar,top,bottom,x,gridWidth};
  }
  function clipPath(layout,width,height,modal,toast,searchOpen=false){
    if(modal)return 'none';
    const box=(x,y,w,h)=>w>0&&h>0?`M ${x} ${y} H ${x+w} V ${y+h} H ${x} Z`:'';
    const paths=[box(0,0,layout.sidebar,layout.bottom),
      searchOpen?'':box(layout.x,layout.top,layout.gridWidth,layout.bottom-layout.top),
      toast?box(Math.max(0,width/2-280),Math.max(0,height-74),Math.min(width,560),74):''].filter(Boolean);
    return `path("${paths.join(' ')}")`;
  }
  const api={isEnhancedHome,isGoogleHome,dimensions,clipPath};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else globalThis.RaccoonEnhancedLayout=api;
})();
