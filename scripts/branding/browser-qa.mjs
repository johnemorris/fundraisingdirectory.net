/** Real-browser checks for all acquired marks and existing shared logo consumers. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertQaOrigin} from '../qa-origin.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const origin=process.env.WORKER_PREVIEW_ORIGIN??'http://127.0.0.1:8789';
const {production}=assertQaOrigin(origin);
const output=process.env.QA_OUTPUT??'reports/provider-logo-qa';await mkdir(output,{recursive:true});
const ledger=JSON.parse(await readFile('docs/provider-logo-acquisition.json','utf8'));
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
const checks=[],errors=[];
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});await context.addInitScript(()=>localStorage.setItem('fdn_analytics_consent','denied'));
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 const rendered=async()=>{
  await page.locator('img[data-brand-image]').evaluateAll(images=>images.forEach(image=>image.loading='eager'));
  await page.waitForFunction(()=>[...document.querySelectorAll('img[data-brand-image]')].every(image=>image.complete&&image.naturalWidth>0));
  assert.equal(await page.locator('[data-brand-image]').evaluateAll(images=>images.every(image=>image.src.startsWith(location.origin+'/brands/'))),true);
  assert.doesNotMatch(await page.locator('body').innerText(),/Logo unavailable/i);
 };
 const changed=ledger.brands.filter(record=>record.publication_decision?.basis==='owner-directed-editorial-identification');assert.equal(changed.length,8);
 if(production){
  assert.equal((await context.request.get(origin+'/branding-review/')).status(),404);
  checks.push('Production branding review gallery returns 404');
 }else{
 await page.goto(origin+'/branding-review/');await rendered();
 assert.equal(await page.locator('[data-gallery-brand]').count(),ledger.brands.length);assert.equal(await page.locator('img[data-brand-image]').count(),ledger.brands.filter(r=>r.status==='integrated').length);assert.equal(await page.locator('[data-logo-state=missing]').count(),ledger.brands.filter(r=>r.status==='unavailable').length);
 assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
 assert.equal(await page.locator('img[data-brand-image]').evaluateAll(images=>images.every(image=>image.alt.endsWith(' logo'))),true);
 await page.screenshot({path:`${output}/desktop-gallery.png`});
 await page.locator('[data-gallery-brand]').evaluateAll((cards,ids)=>cards.forEach(card=>card.hidden=!ids.includes(card.dataset.galleryBrand)),changed.map(record=>record.brand_id));
 await page.locator('.brand-gallery-grid').screenshot({path:`${output}/owner-directed-logos.png`});
 assert.equal(await page.locator('[data-gallery-brand=brand-harris-teeter] [data-brand-logo]').getAttribute('data-surface'),'dark');
 assert.equal(await page.locator('[data-gallery-brand=brand-chuck-e-cheese] [data-brand-logo]').getAttribute('data-surface'),'dark');
 // Four compact contact sheets retain every rendered identity at a reviewable size.
 for(let start=0;start<ledger.brands.length;start+=24){await page.locator('[data-gallery-brand]').evaluateAll((cards,start)=>cards.forEach((card,index)=>card.hidden=index<start||index>=start+24),start);await page.locator('.brand-gallery-grid').screenshot({path:`${output}/gallery-${start+1}-${Math.min(start+24,ledger.brands.length)}.png`});}
 await page.locator('#brand-gallery-status').selectOption('usage-review');assert.equal(await page.locator('[data-gallery-brand]:visible').count(),ledger.brands.filter(r=>r.restrictions.length).length);
 await page.locator('#brand-gallery-status').focus();await page.keyboard.press('Tab');assert.ok(await page.locator(':focus').count());
 await page.locator('#brand-gallery-status').selectOption('all');await page.locator('#brand-gallery-query').fill('Panera');await page.locator('#brand-gallery-query').press('Enter');assert.equal(await page.locator('[data-gallery-brand]:visible').count(),1);
 await page.setViewportSize({width:390,height:844});await page.locator('#brand-gallery-query').fill('');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:`${output}/mobile-gallery.png`});checks.push(`${ledger.brands.length} gallery entries; ${ledger.brands.filter(r=>r.status==='integrated').length} decoded local logos; ${ledger.brands.filter(r=>r.status==='unavailable').length} intentional category fallbacks; accessible filters; desktop/mobile layout`);
 }
 const paths=['/providers/local/?zip=27610&radius=50#local-results','/providers/','/providers/panda-express/','/finder/?group=schools&method=events-activities','/providers/?compare=panera-bread-fundraising&compare=culver-s','/search/?q=panera','/'];
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:1000});
  for(const [index,path]of paths.entries()){
   assert.equal((await page.goto(origin+path)).status(),200);if(path.startsWith('/providers/local/'))await page.waitForFunction(()=>document.querySelector('#local-results').getAttribute('aria-busy')==='false');await page.waitForTimeout(150);await rendered();
   const count=await page.locator('[data-brand-image]').count();assert.ok(count>0,`Shared logos rendered: ${path}`);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path);
   await page.screenshot({path:`${output}/${width}-consumer-${index+1}.png`});checks.push(`${width}px ${path}: ${count} decoded logos, no horizontal overflow`);
  }
 }
 const map=await context.request.get(origin+'/sitemap.xml');assert.ok(!(await map.text()).includes('/branding-review/'));
 for(const record of changed){const extension=record.brand_id==='brand-chuck-e-cheese'?'svg':'webp';assert.equal((await context.request.get(`${origin}/brand-review-assets/${record.brand_id}/primary.${extension}`)).status(),404,record.name);}
 checks.push('Gallery excluded from sitemap; no private review assets published');
 for(const record of changed){await page.goto(origin+'/providers/'+record.brand_id.replace(/^brand-/,'')+'/');await rendered();assert.equal(await page.locator(`[data-brand-logo="${record.brand_id}"]`).getAttribute('data-logo-state'),'ready');}
 checks.push(`All ${changed.length} owner-directed integrations render authentic logos on existing provider profiles`);
 // The owner artifact, unlike the staging route, includes all 84 acquired logos.
 await page.goto(pathToFileURL(resolve('reports/provider-brand-gallery-2026-11.html')).href);
 await page.waitForFunction(()=>[...document.images].every(image=>image.complete&&image.naturalWidth>0));assert.equal(await page.locator('img').count(),84);
 await page.setViewportSize({width:1440,height:1000});
 for(let start=0;start<84;start+=24){await page.locator('[data-review-brand]').evaluateAll((cards,start)=>cards.forEach((card,index)=>card.hidden=index<start||index>=start+24),start);await page.locator('main').screenshot({path:`${output}/owner-all-${start+1}-${Math.min(start+24,84)}.png`});}
 checks.push('Standalone owner artifact: all 84 acquired assets decode');
 assert.deepEqual(errors,[]);await writeFile(`${output}/results.json`,JSON.stringify({result:'PASS',origin,checks,pageErrors:errors},null,2)+'\n');console.log(`Brand browser QA passed: ${checks.length} checks; all original owner assets and current visitor logos render.`);
}finally{await browser.close();}
