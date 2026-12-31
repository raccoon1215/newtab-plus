const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const registry=new Map(),events=new Map(),writes={};let lastNav=null;
class E{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.listeners={};this.dataset={};this.attributes={};this.value='';this.textContent='';this.hidden=false;this.open=false;this.className='';this.classList={add:()=>{},remove:()=>{}};}
  set id(v){this._id=v;registry.set(v,this);}get id(){return this._id;}
  append(...e){this.children.push(...e);}
  replaceChildren(...e){this.children=e;}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f);}
  async fire(k,e={}){for(const f of this.listeners[k]||[])await f({preventDefault(){},stopPropagation(){},target:this,currentTarget:this,...e});}
  showModal(){this.open=true;}
  close(){this.open=false;}
  focus(){}
  click(){this.fire('click');}
  remove(){}
  closest(){return null;}
}
for(const id of ['pages','grid','googleApps','googleAppGrid','toast','editor','dialogTitle','fields','error','deleteItem','saveItem','editorForm','addPage','backup','backupDialog','downloadBackup','uploadBackup','file','search','query']){const e=new E();e.id=id;}
const doc={getElementById:id=>registry.get(id),createElement:tag=>new E(tag),querySelectorAll:()=>[],addEventListener:()=>{}};
const ctx={console,document:doc,crypto:webcrypto,URL,Blob,Image:class extends E{},setTimeout:()=>0,clearTimeout(){},confirm:()=>true,location:{assign:v=>lastNav=v},chrome:{runtime:{id:'test',getURL:p=>'chrome-extension://test'+p},storage:{local:{get:async key=>({[key]:writes[key]}),set:async data=>Object.assign(writes,structuredClone(data))},onChanged:{addListener:f=>events.set('change',f)}}},assert};
vm.createContext(ctx);
const app=fs.readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8');
vm.runInContext(app,ctx);
(async()=>{
 await new Promise(r=>setImmediate(r));
 await vm.runInContext('(async()=>{await queue; assert.equal(state.pages.length,3);assert.equal(current().links.length,6);assert.equal($("grid").children.length,7);assert.equal($("googleAppGrid").children.length,12);assert.ok($("googleAppGrid").children.some(a=>a.href==="https://drive.google.com/"));openPage();$("editName").value="科研";await $("editorForm").fire("submit");assert.equal(current().name,"科研");for(let i=0;i<15;i++){openLink();$("editName").value="站点 "+i;$("editUrl").value="example.com/"+i;await $("editorForm").fire("submit")}assert.equal(current().links.length,15);assert.equal($("grid").children.length,16);assert.equal(current().links[0].url,"https://example.com/0");const research=current().id,study=state.pages[1].id;let first=current().links[0].id,last=current().links.at(-1).id;moveLink(last,research,first);assert.equal(current().links[0].id,last);openLink(last);$("editName").value="移动到考研";$("editPage").value=study;await $("editorForm").fire("submit");assert.equal(current().links.length,14);assert.equal(byPage(study).links.at(-1).name,"移动到考研");openPage(research);$("editName").value="毕业设计";await $("editorForm").fire("submit");assert.equal(current().name,"毕业设计");movePage(research,state.pages[0].id);assert.equal(state.pages[0].id,research);openLink();$("editName").value="危险";$("editUrl").value="javascript:alert(1)";await $("editorForm").fire("submit");assert.equal($("error").hidden,false);assert.equal(current().links.length,14);assert.throws(()=>parseUrl("data:text/html,x"));assert.throws(()=>parseUrl("https://abc:secret@example.com/"));assert.throws(()=>normalize({version:1,pages:[]}));assert.equal(parseUrl("localhost:8000"),"https://localhost:8000/");$("editor").close();let b=clone(state);const restored=normalize(JSON.parse(JSON.stringify(b)));assert.equal(restored.pages.length,4);assert.equal(restored.pages[0].links.length,14);openLink(current().links[0].id);await $("deleteItem").fire("click");assert.equal(current().links.length,13);openPage(research);await $("deleteItem").fire("click");assert.equal(state.pages.length,3);$("query").value="test query";await $("search").fire("submit");await queue;assert.equal((await storage.read()).pages.length,3);assert.ok(favicon("https://example.com/").includes("pageUrl=https%3A%2F%2Fexample.com%2F"));})()',ctx);
 assert.equal(lastNav,'https://www.google.com/search?q=test%20query');
 console.log('PASS: simulated DOM + storage: initial render, 15 links, auto-add tile, edit/move/delete/reorder, page CRUD, URL validation, normalized backup, Google search URL, ordered writes');
})().catch(e=>{console.error(e);process.exit(1)});
