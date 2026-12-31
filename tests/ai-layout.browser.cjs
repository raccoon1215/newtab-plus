// Integration test uses only controlled, synthetic Google homepage HTML (no account access).
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'), profile=fs.mkdtempSync(path.join(os.tmpdir(),'ntp-ai-test-'));
(async()=>{
  const ctx=await chromium.launchPersistentContext(profile,{...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chromium'}),headless:true,
    viewport:{width:1600,height:1000},ignoreDefaultArgs:['--disable-extensions'],args:['--no-sandbox','--disable-extensions-except='+root,'--load-extension='+root]});
  try{
    await ctx.route('https://www.google.com/**',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><style>
      html,body{margin:0;height:100%;background:#fff} #rail{position:fixed;left:0;top:0;bottom:0;width:64px;background:#f2f5f7;z-index:4;display:none}
      #rail button{display:block;margin:16px 5px} #main{margin-left:0;display:flex;flex-direction:column;align-items:center;padding-top:310px}
      form{height:54px;width:min(650px,94%);display:flex;align-items:center;border:1px solid #ccc;border-radius:30px}
      input{border:none;margin:0 20px;width:80%;height:42px}
      #chips,#lang{margin-top:24px}
      footer{position:fixed;bottom:0;left:0;right:0;height:55px;background:#eee}
      .dark{background:#202124;color:white}
    </style><body><div id="rail"><button id="toggle">Toggle</button><button>New chat</button></div>
    <main id="main"><h1>Google Test Fixture</h1><form role="search"><input name="q"></form>
    <div id="chips"><button>Image</button><button>Ask</button></div><div id="lang"><a href="#lang">日本語</a></div></main><footer></footer>
    <script>let expanded=false;toggle.onclick=()=>{expanded=!expanded;rail.style.width=expanded?'260px':'64px';main.style.marginLeft=rail.style.width};</script>
    </body></html>`}));
    const page=ctx.pages()[0];await page.goto('https://www.google.com/?raccoon_ntp=1#raccoon-newtab');
    const locator=page.locator('iframe[title^="NewTab Plus"]');await locator.waitFor({state:'visible'});
    const frame=page.frameLocator('iframe[title^="NewTab Plus"]');
    await frame.locator('.page-row').first().waitFor();
    const sidebar=frame.locator('.sidebar');
    async function left(x){await page.waitForFunction(v=>{const e=document.querySelector('iframe[title^="NewTab Plus"]');return e&&e.style.clipPath.includes('M '+v+' 0 H '+(v+178))},x);const b=await sidebar.boundingBox();assert.equal(b.x,x);}
    await left(0);
    // The native rail may be inside a layout that keeps its old margin.
    await page.evaluate(()=>{rail.style.display='block';main.style.marginLeft='64px';});
    await page.waitForFunction(()=>getComputedStyle(rail).display==='none');
    await left(0);
    async function aligned(){
      const grid=await frame.locator('.main').boundingBox(),form=await page.locator('form').boundingBox();
      assert.ok(Math.abs(grid.x+grid.width/2-form.x-form.width/2)<=1);
      const lang=await page.locator('#lang').boundingBox();
      assert.ok(grid.y>=lang.y+lang.height+20);
    }
    await aligned();
    await page.evaluate(()=>{rail.style.display='block';rail.style.width='260px';main.style.marginLeft='260px';});
    await page.waitForFunction(()=>getComputedStyle(rail).display==='none');
    await aligned();
    await frame.locator('#addPage').click();await frame.locator('#editor[open]').waitFor();
    await frame.locator('#editor [data-close]').first().click();
    await page.evaluate(()=>{main.style.marginLeft='0'});
    await page.setViewportSize({width:600,height:800});
    await page.getByRole('button',{name:'NewTab Plus · 打开本地管理'}).waitFor({state:'visible'});
    assert.equal(await locator.evaluate(e=>getComputedStyle(e).visibility),'hidden');
    await page.setViewportSize({width:1600,height:1000});await left(0);await aligned();
    await page.goto('https://www.google.com/');assert.equal(await locator.count(),0);
    console.log('PASS: real Chromium unpacked extension on synthetic classic and AI homepage, hidden rail, search center alignment, chips/grid separation, modal, compact fallback and recovery');
  }finally{await ctx.close();fs.rmSync(profile,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1)});
