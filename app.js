'use strict';
const KEY = 'raccoonNewTab.v1';
const $ = id => document.getElementById(id);
const ext = Boolean(globalThis.chrome?.storage?.local && globalThis.chrome?.runtime?.id);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
const clone = value => JSON.parse(JSON.stringify(value));
const defaultPages = () => {
  const link = (name, url) => ({id:uid(), name, url});
  const pages = [
    {id:uid(), name:'常用', links:[
      link('ChatGPT','https://chatgpt.com/'), link('Google 学术','https://scholar.google.com/'),
      link('GitHub','https://github.com/'),link('Gmail','https://mail.google.com/'),
      link('Gemini','https://gemini.google.com/'),link('Colab','https://colab.research.google.com/'),
    ]},
    {id:uid(), name:'考研', links:[
      link('研招网','https://yz.chsi.com.cn/'),link('Google 学术','https://scholar.google.com/'),
      link('哔哩哔哩','https://www.bilibili.com/'),
    ]},
    {id:uid(), name:'娱乐', links:[
      link('哔哩哔哩','https://www.bilibili.com/'),link('X','https://x.com/'),
      link('YouTube','https://www.youtube.com/'),
    ]}
  ];
  return {version:1, pages, active:pages[0].id};
};
let state, editorMode, drag = null, toastTimer = null, queue = Promise.resolve(), pendingWrites = 0;
function validName(value, max) {
  if(typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error('名称不能为空，长度不超过 '+max+' 个字符。');
  return value.trim();
}
function parseUrl(value) {
  if(typeof value !== 'string' || !value.trim()) throw new Error('请输入网址。');
  let raw = value.trim();
  if(raw.length > 4096) throw new Error('网址过长。');
  if(/\s/.test(raw)) throw new Error('网址中不能包含空格。');
  if(!/^[a-z][a-z\d+.-]*:\/\//i.test(raw)) {
    if (/^[a-z][a-z\d+.-]*:/i.test(raw) && !/^(localhost|[\w.-]+\.[\w.-]+):\d+(?:[/?#]|$)/i.test(raw)) throw new Error('只支持 http 或 https 网址。');
    raw = 'https://' + raw;
  }
  let u; try { u = new URL(raw); } catch { throw new Error('网址格式不正确。'); }
  if(!['https:','http:'].includes(u.protocol) || !u.hostname || u.username || u.password) throw new Error('只支持不含账号密码的 http 或 https 网址。');
  return u.href;
}
function normalize(raw) {
  if (!raw || raw.version!==1 || !Array.isArray(raw.pages) || !raw.pages.length) throw new Error('这不是有效的 NewTab Plus 备份文件。');
  const pageIds = new Set(), linkIds = new Set(), pages = [];
  for(const p of raw.pages) {
    if(!p || !Array.isArray(p.links)) throw new Error('备份中的页面格式有误。');
    let id = typeof p.id==='string' && p.id && !pageIds.has(p.id) ? p.id : uid();
    pageIds.add(id);
    const links = p.links.map(l => {
      if(!l) throw new Error('备份中的快捷方式格式有误。');
      let lid = typeof l.id==='string' && l.id && !linkIds.has(l.id) ? l.id : uid();
      linkIds.add(lid);
      return {id:lid,name:validName(l.name,80),url:parseUrl(l.url)};
    });
    pages.push({id,name:validName(p.name,36),links});
  }
  const active = pages.some(p => p.id===raw.active) ? raw.active : pages[0].id;
  return {version:1,pages,active};
}
const storage = {
  async read() {
    if(ext) return (await chrome.storage.local.get(KEY))[KEY];
    const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null;
  },
  async write(next) {
    if(ext) await chrome.storage.local.set({[KEY]:next});
    else localStorage.setItem(KEY,JSON.stringify(next));
  }
};
function persist() {
  const snapshot = clone(state);
  // Writes remain ordered even when several changes are made rapidly.
  pendingWrites++;
  queue = queue.catch(()=>{}).then(()=>storage.write(snapshot)).finally(()=>pendingWrites--);
  return queue;
}
function save(message) {
  render();
  persist().then(()=> {if(message) notify(message);},()=>notify('未能保存，请先导出备份，再检查存储空间。'));
}
function notify(message) {
  $('toast').textContent=message; $('toast').classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600);
}
const current = () => state.pages.find(p=>p.id===state.active) || state.pages[0];
const byPage = id => state.pages.find(p=>p.id===id);
const locate = id => {
  for(const page of state.pages) {
    const link = page.links.find(l=>l.id===id);
    if(link) return {page,link};
  }
  return null;
};
function el(tag,cls,text) {
  const e = document.createElement(tag); if(cls) e.className=cls; if(text!==undefined)e.textContent=text;return e;
}
function btn(cls,text,label,run) {
  const b=el('button',cls,text);b.type='button';b.setAttribute('aria-label',label);b.title=label;b.addEventListener('click',run);return b;
}
function setDrag(event,kind,id) {
  drag={kind,id};event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',id); event.currentTarget.classList.add('dragging');
}
function endDrag() { drag=null; document.querySelectorAll('.dragover,.dragging').forEach(e=>e.classList.remove('dragover','dragging')); }
function bindDrop(target, accept, action) {
  target.addEventListener('dragover',e=>{if(drag&&accept(drag)){e.preventDefault();e.dataTransfer.dropEffect='move';target.classList.add('dragover');}});
  target.addEventListener('dragleave',()=>target.classList.remove('dragover'));
  target.addEventListener('drop',e=>{if(!drag||!accept(drag))return;e.preventDefault();e.stopPropagation();const d=drag;endDrag();action(d);});
}
function movePage(from,to) {
  const i=state.pages.findIndex(p=>p.id===from),j=state.pages.findIndex(p=>p.id===to);
  if(i<0||j<0||i===j)return;
  const [p]=state.pages.splice(i,1);state.pages.splice(j,0,p);save('页面顺序已保存');
}
function moveLink(fromId,toPageId,toId=null) {
  const item=locate(fromId), target=byPage(toPageId);
  if(!item||!target||fromId===toId)return;
  const i=item.page.links.findIndex(l=>l.id===fromId);
  const j=toId ? target.links.findIndex(l=>l.id===toId) : target.links.length;
  if(j<0)return;
  const [link]=item.page.links.splice(i,1);
  target.links.splice(Math.min(j,target.links.length),0,link);
  save(item.page.id===target.id?'快捷方式顺序已保存':'已移动到 '+target.name);
}
function renderPages() {
  const list=$('pages');list.replaceChildren();
  state.pages.forEach((p,i)=>{
    const row=el('div','page-row'+(p.id===state.active?' active':''));
    row.draggable=true;row.dataset.page=p.id;
    const select=btn('page-select','',p.name,()=>{state.active=p.id;save();});
    select.setAttribute('aria-current',p.id===state.active?'page':'false');
    const num=el('span','page-number',String(i+1));const name=el('span','page-name',p.name);
    select.append(num,name);
    row.append(select,btn('page-edit','⋯','编辑页面 '+p.name,()=>openPage(p.id)));
    row.addEventListener('dragstart',e=>{if(e.target.closest?.('.page-edit')){e.preventDefault();return;}setDrag(e,'page',p.id);});
    row.addEventListener('dragend',endDrag);
    bindDrop(row,d=>(d.kind==='page'&&d.id!==p.id)||(d.kind==='link'&&locate(d.id)?.page.id!==p.id),d=>{if(d.kind==='page')movePage(d.id,p.id);else moveLink(d.id,p.id);});
    list.append(row);
  });
}
function favicon(url) {
  if(!ext)return null;
  const u=new URL(chrome.runtime.getURL('/_favicon/'));u.searchParams.set('pageUrl',url);u.searchParams.set('size','64');return u.href;
}
const glyphs={
  'chatgpt.com':'AI','scholar.google.com':'学','github.com':'GH','mail.google.com':'M','gemini.google.com':'✦','colab.research.google.com':'∞','www.bilibili.com':'哔','x.com':'X','www.youtube.com':'▶','yz.chsi.com.cn':'研','www.google.com':'G','drive.google.com':'云','docs.google.com':'文','calendar.google.com':'历','photos.google.com':'相','maps.google.com':'图','translate.google.com':'译'
};
function shortcutIcon(link) {
  const icon=el('span','circle');const host=new URL(link.url).hostname;
  const fallback=el('span','letter',glyphs[host] || Array.from(link.name)[0].toUpperCase());icon.append(fallback);
  const src=favicon(link.url);
  if(src) {
    const img=new Image();img.alt='';img.draggable=false;img.hidden=true;
    img.addEventListener('load',()=>{img.hidden=false;fallback.hidden=true;});
    img.addEventListener('error',()=>img.remove());
    img.src=src;icon.append(img);
  }
  return icon;
}
const googleDestinations = [
  {name:'Google 搜索',url:'https://www.google.com/'},
  {name:'Gmail',url:'https://mail.google.com/'},
  {name:'Google Drive',url:'https://drive.google.com/'},
  {name:'Google 文档',url:'https://docs.google.com/'},
  {name:'Google 日历',url:'https://calendar.google.com/'},
  {name:'Google 相册',url:'https://photos.google.com/'},
  {name:'Google 地图',url:'https://maps.google.com/'},
  {name:'Google 翻译',url:'https://translate.google.com/'},
  {name:'YouTube',url:'https://www.youtube.com/'},
  {name:'Gemini',url:'https://gemini.google.com/'},
  {name:'Google 学术',url:'https://scholar.google.com/'},
  {name:'Colab',url:'https://colab.research.google.com/'},
];
function renderGoogleApps() {
  const grid=$('googleAppGrid');if(!grid)return;grid.replaceChildren();
  for(const app of googleDestinations){
    const a=el('a','google-app-link');a.href=app.url;a.title=app.name;
    a.append(shortcutIcon(app),el('span','google-app-label',app.name));
    grid.append(a);
  }
}
document.addEventListener('click',e=>{
  const menu=$('googleApps');
  if(menu?.open&&!menu.contains(e.target)) menu.open=false;
});
document.addEventListener('keydown',e=>{
  const menu=$('googleApps');
  if(e.key==='Escape'&&menu?.open){menu.open=false;menu.querySelector('summary')?.focus();}
});
function renderGrid() {
  const grid=$('grid');grid.replaceChildren();const p=current();
  grid.setAttribute('aria-label',p.name+'快捷方式');
  p.links.forEach(link=>{
    const tile=el('div','tile');tile.dataset.link=link.id;tile.draggable=true;
    const anchor=el('a','tile-link');anchor.href=link.url;anchor.title=link.name+'\n'+link.url;anchor.draggable=false;if(globalThis.window && window.top!==window)anchor.target='_top';
    anchor.append(shortcutIcon(link),el('span','tile-title',link.name));
    tile.append(anchor,btn('tile-menu','⋯','编辑快捷方式 '+link.name,()=>openLink(link.id)));
    tile.addEventListener('dragstart',e=>{if(e.target.closest?.('.tile-menu')){e.preventDefault();return;}setDrag(e,'link',link.id);});
    tile.addEventListener('dragend',endDrag);
    bindDrop(tile,d=>d.kind==='link'&&d.id!==link.id,d=>moveLink(d.id,p.id,link.id));
    grid.append(tile);
  });
  const tile=el('div','tile');const add=btn('tile-add','','添加快捷方式',()=>openLink());
  const circle=el('span','circle','＋');circle.setAttribute('aria-hidden','true');add.append(circle,el('span','tile-title','添加快捷方式'));tile.append(add);grid.append(tile);
  bindDrop(tile,d=>d.kind==='link',d=>moveLink(d.id,p.id));
}
function render(){renderPages();renderGrid();}
function inputField(label,id,value,max,placeholder) {
  const labelEl=el('label','field',label);const input=el('input');input.id=id;input.type='text';input.required=true;input.maxLength=max;input.value=value||'';input.placeholder=placeholder;input.autocomplete='off';labelEl.append(input);return labelEl;
}
function selectField(id,label,value,items) {
  const lab=el('label','field',label);const select=el('select');select.id=id;
  for(const item of items){const opt=el('option','',item.name);opt.value=item.id;select.append(opt);}
  select.value=value;lab.append(select);return lab;
}
function setupEditor(mode,title,fields,canDelete) {
  editorMode=mode;$('dialogTitle').textContent=title;$('fields').replaceChildren(...fields);$('error').hidden=true;
  $('deleteItem').hidden=!canDelete;$('saveItem').textContent=mode.id?'保存':'添加';$('editor').showModal();$('editName').focus();
}
function openPage(id=null) {
  const p=id?byPage(id):null;
  setupEditor({kind:'page',id},p?'编辑页面':'新建页面',[inputField('页面名称','editName',p?.name,36,'例如：考研、娱乐、科研')],Boolean(p));
}
function openLink(id=null) {
  const item=id?locate(id):null;
  const p=item?.page||current();
  const fields=[inputField('名称','editName',item?.link.name,80,'例如：ChatGPT'),inputField('网址','editUrl',item?.link.url,4096,'https://example.com'),selectField('editPage','所属页面',p.id,state.pages)];
  setupEditor({kind:'link',id},item?'编辑快捷方式':'添加快捷方式',fields,Boolean(item));
}
$('editorForm').addEventListener('submit',e=>{
  e.preventDefault();try{
    const m=editorMode;const name=validName($('editName').value,m.kind==='page'?36:80);
    if(m.kind==='page'){
      if(m.id){const p=byPage(m.id);if(!p)throw new Error('页面已不存在。');p.name=name;}
      else{const p={id:uid(),name,links:[]};state.pages.push(p);state.active=p.id;}
    }else{
      const url=parseUrl($('editUrl').value),target=byPage($('editPage').value);
      if(!target)throw new Error('目标页面已不存在。');
      if(m.id){const item=locate(m.id);if(!item)throw new Error('快捷方式已不存在。');item.link.name=name;item.link.url=url;if(item.page.id!==target.id){item.page.links=item.page.links.filter(l=>l.id!==m.id);target.links.push(item.link);}}
      else target.links.push({id:uid(),name,url});
    }
    $('editor').close();save(m.id?'修改已保存':'添加成功');
  }catch(err){$('error').textContent=err.message;$('error').hidden=false;}
});
// Cross-origin frames cannot use window.confirm. Confirm within the extension UI.
function confirmAction(message) {
  if (!globalThis.window || window.top===window) return Promise.resolve(confirm(message));
  return new Promise(resolve=>{
    const dlg=el('dialog','confirm-dialog');const p=el('p','backup-text',message);
    const controls=el('div','dialog-foot');
    const finish=value=>{dlg.close();dlg.remove();resolve(value);};
    controls.append(el('div','spacer'),btn('secondary','取消','取消',()=>finish(false)),btn('primary','确认','确认',()=>finish(true)));
    dlg.append(p,controls);dlg.addEventListener('cancel',e=>{e.preventDefault();finish(false);},{once:true});
    document.body.append(dlg);dlg.showModal();
  });
}
$('deleteItem').addEventListener('click',async()=>{
  const m=editorMode;if(m.kind==='page'){
    if(state.pages.length===1){$('error').textContent='至少保留一个页面。';$('error').hidden=false;return;}
    const p=byPage(m.id);if(!p)return;
    if(!await confirmAction('删除「'+p.name+'」及其中 '+p.links.length+' 个快捷方式？'))return;
    state.pages=state.pages.filter(x=>x.id!==p.id);if(state.active===p.id)state.active=state.pages[0].id;
  }else{
    const item=locate(m.id);if(!item)return;
    if(!await confirmAction('删除快捷方式「'+item.link.name+'」？'))return;
    item.page.links=item.page.links.filter(l=>l.id!==m.id);
  }
  $('editor').close();save('已删除');
});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
$('addPage').addEventListener('click',()=>openPage());
$('backup').addEventListener('click',()=>$('backupDialog').showModal());
$('downloadBackup').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
  const a=el('a');a.href=url;a.download='newtab-plus-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('备份已导出');
});
$('uploadBackup').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{
  const file=$('file').files[0];$('file').value='';if(!file)return;
  try{
    const next=normalize(JSON.parse(await file.text()));
    if(!await confirmAction('导入 '+next.pages.length+' 个页面，替换当前所有快捷方式？'))return;
    state=next;$('backupDialog').close();save('备份已恢复');
  }catch(err){notify('导入失败：'+err.message);}
});
$('search')?.addEventListener('submit',e=>{
  e.preventDefault();const q=$('query').value.trim();if(!q)return;
  if(!/\s/.test(q) && (/^https?:\/\//i.test(q)||/^(?:[\w-]+\.)+[\w-]{2,}(?:[/:?#]|$)/i.test(q)||/^localhost(?::\d+)?(?:[/?#]|$)/i.test(q))) {
    try{location.assign(parseUrl(q));return;}catch{}
  }
  location.assign('https://www.google.com/search?q='+encodeURIComponent(q));
});
async function init() {
  try{const raw=await storage.read();state=raw?normalize(raw):defaultPages();if(!raw)await persist();}
  catch(err){state=defaultPages();notify('未能读取原数据，暂时展示示例页面。');}
  render();
  renderGoogleApps();
  if(ext) {
    chrome.storage.onChanged.addListener((changes,area)=>{
      if(area!=='local'||!changes[KEY]?.newValue||pendingWrites)return;
      try{const next=normalize(changes[KEY].newValue);if(JSON.stringify(next)!==JSON.stringify(state)){state=next;render();}}catch{}
    });
  }
}
init();
