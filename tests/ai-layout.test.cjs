// Run the real content script against controlled rectangle/DOM fixtures.
// Separate browser smoke test needs an installed Chromium executable.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const {URL}=require('node:url');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
let width=2048,height=1017,railWidth=0,rafId=0,raf=[],messages=[],callbacks={},observers=[];
const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
class El{
  constructor(tag,geometry){this.tag=tag;this.geometry=geometry;this.parentElement=null;this.isConnected=true;this.children=[];this.attrs={};this.handlers={};this.value='';this.style={values:{},getPropertyValue:k=>this.style.values[k]?.[0]||'',getPropertyPriority:k=>this.style.values[k]?.[1]||'',setProperty:(k,v,p)=>{this.style.values[k]=[v,p]},removeProperty:k=>delete this.style.values[k]};}
  getBoundingClientRect(){return this.geometry();}
  contains(other){for(let x=other;x;x=x.parentElement)if(x===this)return true;return false;}
  append(c){c.parentElement=this;c.isConnected=true;this.children.push(c);}
  remove(){this.isConnected=false;this.parentElement.children=this.parentElement.children.filter(c=>c!==this);}
  querySelector(){return this===form?input:null;}
  closest(tag){for(let x=this;x;x=x.parentElement)if(x.tag===tag)return x;return null;}
  addEventListener(k,f){this.handlers[k]=f;}
  getAttribute(k){return this.attrs[k]||null;}
}
const body=new El('body',()=>rect(0,0,width,height)),html=new El('html',()=>rect(0,0,width,height));
html.append(body);
function middle(){return (width+railWidth)/2}
const form=new El('form',()=>rect(middle()-Math.min(345,(width-railWidth)/2-12),397,middle()+Math.min(345,(width-railWidth)/2-12),449));
const input=new El('input',()=>rect(form.getBoundingClientRect().left+20,400,form.getBoundingClientRect().right-50,446));body.append(form);form.append(input);
const rail=new El('div',()=>rect(0,0,railWidth,height)),navButton=new El('button',()=>rect(4,20,Math.min(railWidth,42),64));body.append(rail);rail.append(navButton);
const chips=new El('button',()=>rect(middle()-100,478,middle()+100,520)),lang=new El('a',()=>rect(middle()-30,568,middle()+30,585));body.append(chips);body.append(lang);
const footer=new El('footer',()=>rect(0,height-52,width,height));body.append(footer);
let iframe;
const doc={body,documentElement:html,readyState:'complete',activeElement:null,querySelector:s=>s.includes('textarea')?input:s.includes('footer')?footer:s.includes('form')?form:null,
 querySelectorAll:s=>s.includes('dialog')?[iframe]:[chips,lang,navButton],
 elementsFromPoint:(x,y)=>[...(railWidth>0&&x<railWidth?[navButton,rail]:[]),iframe,body,html].filter(Boolean),
 createElement:tag=>{const e=new El(tag,()=>rect(0,0,width,height));if(tag==='iframe'){iframe=e;e.contentWindow={postMessage:(v,o)=>messages.push({v,o})}}return e},
 addEventListener:(k,f)=>callbacks[k]=f};
const w={addEventListener:(k,f)=>callbacks[k]=f};w.top=w;
const ctx={URL,document:doc,window:w,location:{href:'https://www.google.com/?raccoon_ntp=1#raccoon-newtab'},get innerWidth(){return width},get innerHeight(){return height},
 chrome:{runtime:{getURL:s=>'chrome-extension://test/'+s,sendMessage(){}}},
 getComputedStyle:el=>({visibility:el.style.getPropertyValue('visibility')||'visible',display:el.style.getPropertyValue('display')||'block',backgroundColor:'rgb(255,255,255)'}),
 matchMedia:()=>({matches:false,addEventListener(){}}),requestAnimationFrame:f=>{raf.push(f);return ++rafId;},setTimeout(){},
 MutationObserver:class{constructor(f){this.f=f;observers.push(this)}observe(){}disconnect(){}},
 ResizeObserver:class{constructor(f){this.f=f;observers.push(this)}observe(){}unobserve(){}disconnect(){}}};
vm.createContext(ctx);vm.runInContext(read('enhance-layout.js'),ctx);vm.runInContext(read('enhance.js'),ctx);
function flush(){while(raf.length)raf.shift()();}
function latest(){return messages.at(-1).v.layout}
function signal(type,data={}){callbacks.message({source:iframe.contentWindow,origin:'chrome-extension://test',data:{type,...data}});flush()}
function mutate(){observers[0].f([{target:rail}]);flush()}
signal('raccoon-frame-ready');assert.equal(latest().sidebarX,0);assert.equal(latest().top,615);
function centered(){
  const l=latest(),c=(form.getBoundingClientRect().left+form.getBoundingClientRect().right)/2;
  assert.ok(Math.abs(l.x+l.gridWidth/2-c)<=.5,'shortcut grid centered on entire search box');
}
centered();
railWidth=64;mutate();assert.equal(latest().sidebarX,0);assert.equal(latest().top,615);
assert.equal(rail.style.getPropertyValue('display'),'none');centered();
assert.match(iframe.style.getPropertyValue('clip-path'),/M 0 0 H 178/);
railWidth=261;rail.style.setProperty('display','block','');mutate();
assert.equal(rail.style.getPropertyValue('display'),'none');centered();
doc.activeElement=input;input.value='query';callbacks.input();flush();
assert.equal(iframe.style.getPropertyValue('clip-path'),'path("M 0 0 H 178 V 953 H 0 Z")');
signal('raccoon-frame-state',{modal:true});assert.equal(iframe.style.getPropertyValue('clip-path'),'none');signal('raccoon-frame-state',{modal:false});
doc.activeElement=null;input.value='';
width=600;height=800;railWidth=0;callbacks.resize();flush();assert.equal(iframe.style.getPropertyValue('visibility'),'hidden');assert.ok(body.children.find(c=>c.textContent==='NewTab Plus · 打开本地管理'));
width=2048;height=1017;callbacks.resize();flush();assert.equal(iframe.style.getPropertyValue('visibility'),'visible');assert.ok(!body.children.find(c=>c.textContent==='NewTab Plus · 打开本地管理'));centered();
ctx.location.href='https://www.google.com/search?q=test';callbacks.resize();flush();
assert.equal(iframe.isConnected,false);assert.equal(rail.style.getPropertyValue('display'),'');
console.log('PASS: content script mock DOM with hidden native rail, exact center alignment, native controls, modal, narrow fallback/recovery, and search navigation restoration');
