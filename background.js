'use strict';
// Local fallback/manager remains available if Google is offline or blocks embedding.
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('newtab.html')}));
chrome.runtime.onMessage.addListener((message,sender)=>{
  if(message?.type!=='raccoon-open-local'||sender.id!==chrome.runtime.id)return;
  try {
    const url=new URL(sender.url);
    if(url.origin==='https://www.google.com'&&['/','/webhp'].includes(url.pathname)&&!url.searchParams.has('q'))
      chrome.tabs.create({url:chrome.runtime.getURL('newtab.html')});
  }catch{}
});
