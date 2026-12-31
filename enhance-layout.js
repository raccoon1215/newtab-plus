'use strict';
// Pure layout helpers shared by the injected script and regression tests.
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
  // A left rail must hug the viewport edge, be tall and occupy only a narrow
  // portion of the page. No Google class names or account information are used.
  function isNativeRail(rect,width,height){
    return rect.left<=8&&rect.right>=28&&rect.right<=Math.min(480,width*.76)&&
      rect.top<=Math.max(88,height*.12)&&rect.bottom>=height*.70&&
      rect.height>=height*.60&&rect.width>=28;
  }
  function nativeRailWidth(rects,width,height){
    return Math.min(width,Math.ceil(Math.max(0,...rects.filter(r=>isNativeRail(r,width,height)).map(r=>r.right))));
  }
  function dimensions(width,height,searchBottom,footerTop,nativeWidth=0,searchCenter=width/2,searchLeft=Infinity){
    const sidebar=width<=480?100:width<=730?128:178;
    const offset=Math.max(0,Math.min(width,Math.ceil(nativeWidth)));
    const bottom=Math.max(0,Math.min(height-12,footerTop-12));
    const top=Math.max(0,Math.min(bottom,Math.round(searchBottom+30)));
    const sidebarX=offset;
    const left=sidebarX+sidebar+ (width>=900?14:8);
    const right=width-8;
    // Keep equal room on both sides of the measured search centre, rather
    // than shifting a wide grid left when the native homepage is offset.
    const center=Math.max(left,Math.min(right,searchCenter));
    const gridWidth=Math.max(0,Math.floor(Math.min(1450,2*(center-left),2*(right-center))));
    const x=Math.round(center-gridWidth/2);
    const compact=gridWidth<160||searchLeft<sidebarX+sidebar+8||bottom-top<104;
    return {sidebar,sidebarX,top,bottom,x,gridWidth,compact};
  }
  function clipPath(layout,width,height,modal,toast,searchOpen=false){
    if(modal)return 'none';
    const box=(x,y,w,h)=>w>0&&h>0?`M ${x} ${y} H ${x+w} V ${y+h} H ${x} Z`:'';
    const paths=[box(layout.sidebarX||0,0,layout.sidebar,layout.bottom),
      searchOpen?'':box(layout.x,layout.top,layout.gridWidth,layout.bottom-layout.top),
      toast?box(Math.max(0,width/2-280),Math.max(0,height-74),Math.min(width,560),74):''].filter(Boolean);
    return `path("${paths.join(' ')}")`;
  }
  const api={isEnhancedHome,isGoogleHome,isNativeRail,nativeRailWidth,dimensions,clipPath};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else globalThis.RaccoonEnhancedLayout=api;
})();
