import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire('/home/eacastel/Avanti/clients/keanyassociates/package.json');
const {chromium}=require('playwright-core');
const root='/home/eacastel/Avanti/worktrees/chickzen-editorial-strategy-20261108';
const [origin,stage,output,sourceCommit]=process.argv.slice(2);
assert.match(sourceCommit,/^[a-f0-9]{7,40}$/);
assert.ok(['candidate','live','preview'].includes(stage));
assert.match(origin,/^https:\/\/(chickzen\.com|chickzen-preview\.vercel\.app|chickzen-[a-z0-9]+-emilio-castellanos-projects\.vercel\.app)$/);
const {bypass}=JSON.parse(await fs.readFile(root+'/.review/production/access.json','utf8'));
const headers=stage==='candidate'?{'x-vercel-protection-bypass':bypass}:{};
const missing=['/this-page-does-not-exist-404-review','/blog/this-article-does-not-exist-404-review','/missing/nested/page-404-review'];
const http=[],screens=[],errors=[];
let blockedCollectors=0,blockedMutations=0,stubbedGoogle=0;
async function get(path){const r=await fetch(origin+path,{headers,redirect:'manual'});return {r,body:await r.text()};}
const illustrationPath='/brand/chickzen-strategy-notebook.svg';
const asset=await get(illustrationPath);
assert.equal(asset.r.status,200);assert.ok(asset.r.headers.get('content-type').includes('image/svg+xml'));
const illustrationBytes=Buffer.byteLength(asset.body);assert.ok(illustrationBytes<8192);
assert.ok(!/<script|<foreignObject|onload=|(?:href|src)=["'](?:https?:|\/\/)/i.test(asset.body));
for(const path of missing){
 const {r,body}=await get(path);assert.equal(r.status,404,path);assert.equal(r.headers.get('location'),null);assert.ok(body.includes('This page couldn’t be found.'));assert.ok(/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(body));assert.ok(!body.includes('rel="canonical"'));
 http.push({path,status:r.status,redirect:false,brandedBody:true,noindex:true,canonicalAbsent:true});
}
for(const path of ['/','/services','/blog']){const {r,body}=await get(path);assert.equal(r.status,200);const canonical=body.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/);assert.ok(canonical);assert.equal(new URL(canonical[1]).href,'https://chickzen.com'+path);http.push({path,status:r.status,canonical:true});}
for(const [path,dest] of Object.entries({'/origin-story':'/about','/good-vibes':'/about#recommendations','/lets-begin':'/contact','/shop':'/services','/home':'/','/journal':'/blog','/services/checkout':'/services/lets-begin','/journal/a-case-for-strawberry-lemonade':'/blog/a-case-for-strawberry-lemonade'})){
 const {r}=await get(path);assert.equal(r.status,308);const location=r.headers.get('location');assert.equal(new URL(location,origin).href,origin+dest);http.push({path,status:r.status,location});
}
for(const path of ['/services/lets-begin','/success']){const {r,body}=await get(path);assert.ok(/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(body));http.push({path,status:r.status,noindex:true});}
const browser=await chromium.launch({executablePath:'/home/eacastel/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',headless:true,args:['--no-sandbox']});
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',async route=>{
   const request=route.request(),u=new URL(request.url());
   if(!['GET','HEAD'].includes(request.method())){blockedMutations++;return route.abort('blockedbyclient');}
   if(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtm.js'){stubbedGoogle++;return route.fulfill({status:200,contentType:'application/javascript',body:'/* collector-blocked 404 QA */'});}
   if(/google-analytics|googletagmanager|doubleclick|googleadservices|google\.com/.test(u.hostname)){blockedCollectors++;return route.abort('blockedbyclient');}
   if(u.origin===origin){if(stage==='candidate')return route.continue({headers:{...request.headers(),...headers}});return route.continue();}
   if(u.hostname==='images.ctfassets.net')return route.continue();
   return route.abort('blockedbyclient');
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
  const response=await page.goto(origin+missing[0],{waitUntil:'networkidle'});assert.equal(response.status(),404);
  await page.getByRole('button',{name:'Reject',exact:true}).click();
  await page.locator('.cookie-settings').waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'),'en');assert.equal(await page.getByRole('main').count(),1);assert.equal(await page.getByRole('heading',{level:1}).count(),1);
  assert.equal(await page.getByRole('heading',{level:1}).innerText(),'This page couldn’t be found.');
  assert.equal(await page.locator('link[rel="canonical"]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const card=page.locator('.not-found-card');const bounds=await card.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width);
  assert.equal(await card.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(247, 239, 243)');
  const links=page.getByRole('navigation',{name:'Page recovery'}).getByRole('link');assert.equal(await links.count(),3);
  const hrefs=await links.evaluateAll(els=>els.map(el=>el.getAttribute('href')));assert.deepEqual(hrefs,['/','/services','/blog']);
  for(const a of await links.all()){assert.ok(await a.isVisible());assert.ok((await a.boundingBox()).height>=44);}
  const illustration=page.getByRole('img',{name:'An open strategy notebook, connected idea cards and a pencil, ready to map the next step.',exact:true});
  assert.ok(await illustration.isVisible());const imageUrl=new URL(await illustration.getAttribute('src'),origin);assert.equal(imageUrl.origin,origin);assert.equal(imageUrl.pathname,illustrationPath);
  assert.ok(await illustration.evaluate(el=>el.complete&&el.naturalWidth===600&&el.naturalHeight===460));
  const artBounds=await illustration.boundingBox();assert.ok(artBounds.width>=150&&artBounds.x>=0&&artBounds.x+artBounds.width<=width);
  await page.screenshot({path:output.replace('.json',`-${width}.png`),fullPage:true});
  await page.getByRole('link',{name:'Return home',exact:true}).focus();
  await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
  const outline=await page.getByRole('link',{name:'Return home',exact:true}).evaluate(el=>getComputedStyle(el).outlineStyle);assert.notEqual(outline,'none');
  await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Explore services');
  await page.keyboard.press('Enter');await page.waitForURL(origin+'/services');
  assert.equal(await page.locator('.not-found-card').count(),0);
  if(width===1440){
   for(const [name,path] of [['Return home','/'],['Read the journal','/blog']]){
    await page.goto(origin+missing[0],{waitUntil:'networkidle'});await page.getByRole('link',{name,exact:true}).click();await page.waitForURL(origin+path);assert.equal(await page.locator('.not-found-card').count(),0);
   }
   if(stage==='live'){
    await page.goto(origin+missing[0]+'?qa_private=synthetic-canary',{waitUntil:'networkidle'});
    await page.getByRole('button',{name:'Change analytics cookie settings',exact:true}).click();await page.getByRole('checkbox',{name:'Analytics',exact:true}).check();await page.getByRole('button',{name:'Save preferences',exact:true}).click();
    await page.waitForFunction(()=>window.dataLayer?.some(e=>e?.event==='ck_page_view'));
    const event=await page.evaluate(()=>window.dataLayer.find(e=>e?.event==='ck_page_view'));
    assert.equal(event.page_path,'/404');assert.equal(event.page_location,'https://chickzen.com/404');assert.equal(event.page_title,'Page not found | chickzen');assert.ok(!JSON.stringify(event).includes('synthetic-canary'));assert.ok(!JSON.stringify(event).includes('this-page-does-not-exist'));
   }
  }
  screens.push({width,status:404,english:true,oneMain:true,oneH1:true,brandPalette:true,noOverflow:true,recoveryLinks:hrefs,keyboardNavigation:true});
  await context.close();
 }
 assert.deepEqual(errors,[]);
 const report={checkedAt:new Date().toISOString(),stage,origin,sourceCommit,http,screens,analytics404Sanitized:stage==='live',illustration:{path:illustrationPath,bytes:illustrationBytes,selfHosted:true,descriptiveAlt:true,scriptFree:true},googleScriptsStubbed:true,stubbedGoogle,blockedCollectors,blockedMutations,realCollectorRequests:0,realProviderMutations:0,browserErrors:errors};
 await fs.writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}catch(error){console.error(String(error?.stack||error).replaceAll(bypass,'[redacted]'));process.exitCode=1;}finally{await browser.close();}
