const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {join}=require('node:path');const registry=new Map();
const old={version:1,active:'research',pages:[{id:'common',name:'常用',links:[{id:'mine',name:'我的网站',url:'https://example.com/mine'}]},{id:'research',name:'科研',links:Array.from({length:15},(_,i)=>({id:'old-'+i,name:'旧链接'+i,url:'https://example.com/'+i}))}]};
let stored=structuredClone(old),writes=0;
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.listeners={};this.dataset={};this.attributes={};this.value='';this.hidden=false;this.open=false;this.className='';this.classList={add(){},remove(){}};}
 set id(v){this._id=v;registry.set(v,this)}get id(){return this._id}
 append(...e){this.children.push(...e)}replaceChildren(...e){this.children=e}
 setAttribute(k,v){this.attributes[k]=v}addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
 async fire(k,e={}){for(const f of this.listeners[k]||[])await f({preventDefault(){},stopPropagation(){},target:this,currentTarget:this,...e})}
 showModal(){this.open=true}close(){this.open=false}focus(){}click(){this.fire('click')}remove(){}closest(){return null}
}
for(const id of ['pages','grid','toast','editor','dialogTitle','fields','error','deleteItem','saveItem','editorForm','addPage','backup','backupDialog','downloadBackup','uploadBackup','file']){const e=new E();e.id=id;}
const doc={body:new E('body'),getElementById:id=>registry.get(id),createElement:tag=>new E(tag),querySelectorAll:()=>[],addEventListener:()=>{}};
const ctx={document:doc,crypto:webcrypto,URL,Blob,Image:class extends E{},setTimeout:()=>0,clearTimeout(){},window:{top:{}},confirm:()=>{throw Error('native confirm should not be used in frame')},chrome:{runtime:{id:'test',getURL:p=>'chrome-extension://test'+p},storage:{local:{get:async key=>({[key]:stored}),set:async data=>{writes++;stored=structuredClone(data['raccoonNewTab.v1'])}},onChanged:{addListener(){}}}},assert};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(join(__dirname,'..','app.js'),'utf8'),ctx);
(async()=>{
 await new Promise(r=>setImmediate(r));
 assert.equal(writes,0,'upgrade must not overwrite existing configuration on load');
 assert.deepEqual(stored,old);
 assert.equal(vm.runInContext('current().name',ctx),'科研');
 assert.equal(registry.get('grid').children.length,16);
 assert.equal(registry.get('grid').children[0].children[0].target,'_top');
 await vm.runInContext('(async()=>{openLink();$("editName").value="新增";$("editUrl").value="https://new.example.com/";await $("editorForm").fire("submit");await queue;})()',ctx);
 assert.equal(stored.pages[1].links.length,16);
 assert.equal(stored.pages[0].links[0].name,'我的网站');
 // Confirmation in extension iframe is an internal dialog, not forbidden cross-origin confirm().
 const pending=vm.runInContext('confirmAction("测试确认")',ctx);
 const dialog=doc.body.children.at(-1);
 assert.equal(dialog.open,true);
 await dialog.children.at(-1).children.at(-1).fire('click');
 assert.equal(await pending,true);
 console.log('PASS: old configuration untouched on upgrade, enhanced iframe edits use same storage, 16+ tiles, top-level shortcut links, frame-safe confirmation');
})().catch(e=>{console.error(e);process.exit(1)});
