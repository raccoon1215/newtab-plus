const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {isEnhancedHome,dimensions,clipPath,nativeRailWidth}=require('../enhance-layout.js');
const root=path.join(__dirname,'..');const read=n=>fs.readFileSync(path.join(root,n),'utf8');const manifest=JSON.parse(read('manifest.json'));
assert.equal(manifest.version,'1.1.3');
assert.equal(manifest.chrome_url_overrides.newtab,'launch.html');
assert.deepEqual(manifest.permissions,['storage','favicon']);
assert.deepEqual(manifest.content_scripts[0].matches,['https://www.google.com/*']);
assert.deepEqual(manifest.web_accessible_resources[0].resources,['enhanced.html']);
assert.ok(isEnhancedHome('https://www.google.com/?raccoon_ntp=1'));
assert.ok(isEnhancedHome('https://www.google.com/webhp?raccoon_ntp=1'));
for(const u of ['https://www.google.com/','https://www.google.com/search?q=x&raccoon_ntp=1','https://www.google.com/?q=x&raccoon_ntp=1','https://accounts.google.com/?raccoon_ntp=1','https://evil.test/?raccoon_ntp=1'])assert.ok(!isEnhancedHome(u));
const l=dimensions(1920,1080,400,1020);
assert.equal(l.top,430);assert.equal(l.bottom,1008);assert.equal(l.x+l.gridWidth/2,960);assert.equal(l.sidebar,178);
assert.match(clipPath(l,1920,1080,false,false),/M 0 0 H 178 V 1008/);
assert.match(clipPath(l,1920,1080,false,false),/M 235 430 H 1685 V 1008/);
assert.equal(clipPath(l,1920,1080,true,false),'none');
assert.ok(!clipPath(l,1920,1080,false,false,true).includes('M 235 430'));
const small=dimensions(400,720,310,665);
assert.ok(small.x>=small.sidebar&&small.x+small.gridWidth<=400);
assert.ok(dimensions(800,400,450,350).top===338);
// Geometry regression: classic, collapsed AI rail, expanded rail, narrow window.
const rail=(right,height=1017)=>({left:0,right,top:0,bottom:height,width:right,height});
assert.equal(nativeRailWidth([rail(64),rail(2048)],2048,1017),64);
assert.equal(nativeRailWidth([rail(64),rail(261)],2048,1017),261);
assert.equal(nativeRailWidth([{...rail(261),height:100,bottom:100}],2048,1017),0);
// Search box can remain offset after Google removes the rail from layout.
for(const center of [1024,1056,1154.5,987]){
  const ai=dimensions(2048,1017,580,965,0,center,center-345);
  assert.equal(ai.sidebarX,0);assert.equal(ai.compact,false);
  assert.ok(Math.abs(ai.x+ai.gridWidth/2-center)<=.5);
  assert.ok(ai.x>=178&&ai.x+ai.gridWidth<=2048);
  assert.ok(clipPath(ai,2048,1017,false,false).includes('M 0 0 H 178'));
}
assert.equal(dimensions(600,800,410,750,0,300,12).compact,true);
assert.equal(dimensions(2048,500,435,450,0,1056,700).compact,true);
const ext=read('enhanced.html');
assert.ok(!ext.includes('google-toolbar')&&!ext.includes('id="search"')&&!ext.includes('wordmark'));
for(const id of ['pages','grid','addPage','backup','editor','backupDialog','file','toast'])assert.ok(ext.includes('id="'+id+'"'));
for(const file of [...Object.values(manifest.icons),manifest.background.service_worker,manifest.chrome_url_overrides.newtab,...manifest.content_scripts[0].js,'enhanced.html','enhanced.css','enhanced-frame.js','app.js','launch.js','newtab.html','styles.css'])assert.ok(fs.statSync(path.join(root,file)).isFile(),file);
assert.ok(read('app.js').includes("const KEY = 'raccoonNewTab.v1'"));
assert.ok(read('enhance.js').includes("e.source!==iframe.contentWindow||e.origin!==origin"));
assert.ok(read('enhanced-frame.js').includes("e.source!==window.parent||e.origin!==parentOrigin"));
assert.ok(read('launch.js').includes('https://www.google.com/?raccoon_ntp=1'));
console.log('PASS: enhanced launch, scope, responsive clipping, native overlay priority, isolated storage, resource references and origin guards');
