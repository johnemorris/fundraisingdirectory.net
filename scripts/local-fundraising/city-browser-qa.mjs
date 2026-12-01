/** Pilot city shortcut regression; read-only local/staging pages and native controls. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {assertQaOrigin} from '../qa-origin.mjs';
import {PILOT_CITIES} from '../../src/data/localCities.ts';
import {LOCAL_MARKETS} from '../../src/data/localMarkets.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const origin=process.env.WORKER_PREVIEW_ORIGIN??'http://127.0.0.1:8789';assertQaOrigin(origin);
const output=process.env.QA_OUTPUT??'/private/tmp/pilot-city-qa';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
const observations=[],errors=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await context.addInitScript(()=>localStorage.setItem('fdn_analytics_consent','denied'));
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 const visit=async path=>{assert.equal((await page.goto(origin+path)).status(),200);await page.locator('[data-pilot-city]:visible').waitFor();if(path.startsWith('/providers/local/'))await page.waitForFunction(()=>document.querySelector('#local-results').getAttribute('aria-busy')==='false');};
 const searchReady=zip=>page.waitForFunction(zip=>document.querySelector('#local-results').getAttribute('aria-busy')==='false'&&document.querySelector('[data-local-status]').textContent.includes(zip),zip);
 const city=page.locator('[data-pilot-city]'),zip=page.locator('input[name=zip]'),radius=page.locator('select[name=radius]');
 for(const path of ['/','/providers/local/']){
  await visit(path);assert.equal(await zip.inputValue(),'27610');assert.equal(await radius.inputValue(),'50');assert.equal(await city.inputValue(),'');
  assert.deepEqual(await city.locator('optgroup').evaluateAll(nodes=>nodes.map(n=>n.label)),LOCAL_MARKETS.map(c=>c.name));
  assert.equal(await city.locator('option').count(),PILOT_CITIES.length+1);
  assert.equal(await city.getAttribute('name'),null,'ZIP remains the only geographic URL state');
  for(const entry of PILOT_CITIES){await city.selectOption(entry.zip);assert.equal(await zip.inputValue(),entry.zip);assert.equal(await radius.inputValue(),'50');}
  await radius.selectOption('25');await city.selectOption('27701');assert.equal(await radius.inputValue(),'25');
  await city.selectOption('');assert.equal(await zip.inputValue(),'27701','Optional placeholder retains manual ZIP');
  await zip.fill('10001');assert.equal(await city.inputValue(),'');await zip.fill('27513');assert.equal(await city.inputValue(),'27513');await zip.fill('2751');assert.equal(await city.inputValue(),'');
  await zip.fill('27610');await city.focus();await page.keyboard.press('a');assert.equal(await city.inputValue(),'27502');assert.equal(await zip.inputValue(),'27502');
  await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');await page.keyboard.press('c');assert.equal(await city.inputValue(),'27513');assert.equal(await zip.inputValue(),'27513');
  await page.keyboard.press('Tab');assert.equal(await zip.evaluate(e=>document.activeElement===e),true);await page.keyboard.press('Shift+Tab');assert.equal(await city.evaluate(e=>document.activeElement===e),true);
  observations.push({path,cities:PILOT_CITIES.length,groups:5,defaults:'27610 / 50',nativeKeyboard:true,manualZipSync:true,radiusPreserved:true});
 }
 await visit('/?zip=10001&radius=25&campaign=city-review&category=retail');
 assert.equal(await zip.inputValue(),'10001');assert.equal(await radius.inputValue(),'25');await city.selectOption('27701');
 await page.locator('[data-home-local-form] button').click();await page.waitForURL('**/providers/local/?**#local-results');await searchReady('27701');
 assert.equal(await city.inputValue(),'27701');assert.equal(await radius.inputValue(),'25');assert.equal(new URL(page.url()).searchParams.get('campaign'),'city-review');assert.equal(new URL(page.url()).searchParams.get('category'),'retail');
 assert.match(await page.evaluate(()=>document.activeElement.id),/^local-.*-title$/);
 observations.push({homepageEntry:'city -> ZIP -> direct results',campaignPreserved:true,categoryPreserved:true});
 await visit('/providers/local/?zip=27513&radius=25&campaign=history#local-results');
 for(const value of ['27701','27514']){await city.selectOption(value);assert.equal(await radius.inputValue(),'25');await page.locator('[data-local-form] button').click();await searchReady(value);assert.equal(new URL(page.url()).searchParams.get('campaign'),'history');}
 await page.goBack();await searchReady('27701');assert.equal(await zip.inputValue(),'27701');assert.equal(await city.inputValue(),'27701');assert.equal(await radius.inputValue(),'25');
 await page.goBack();await searchReady('27513');assert.equal(await city.inputValue(),'27513');
 await page.goForward();await searchReady('27701');assert.equal(await city.inputValue(),'27701');
 await zip.fill('10001');assert.equal(await city.inputValue(),'');await page.locator('[data-local-form] button').click();await searchReady('10001');assert.match(await page.locator('[data-local-status]').innerText(),/outside our populated/);
 await radius.selectOption('10');await city.selectOption('27596');assert.equal(await radius.inputValue(),'10');await page.locator('[data-local-form] button').click();await searchReady('27596');
 assert.equal(new URL(page.url()).searchParams.has('city'),false);await page.reload();await searchReady('27596');assert.equal(await city.inputValue(),'27596');assert.equal(await radius.inputValue(),'10');
 observations.push({history:'Back/Forward/reload restore city from ZIP',nationwideManualZip:true,unrelatedParameters:true});
 for(const width of [320,390,820,1280,1440]){
  await page.setViewportSize({width,height:1000});
  for(const path of ['/','/providers/local/?zip=27701&radius=25']){
   await visit(path);await city.selectOption('27571');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}: ${path}`);
   assert.ok(await city.evaluate(e=>e.getBoundingClientRect().height>=44));
   await page.locator(path==='/'?'[data-home-local-form]':'[data-local-form]').screenshot({path:`${output}/${width}-${path==='/'?'home':'local'}-city-form.png`});
   observations.push({width,path,overflow:false,touchTarget:true});
  }
 }
 for(const slug of ['buds-tavern','quail-ridge','shake-shack']){
  await page.goto(origin+'/providers/'+slug+'/');const logo=page.locator(`[data-brand-logo="brand-${slug}"]`);assert.equal(await logo.getAttribute('data-logo-state'),'ready');
  await logo.locator('img').evaluate(image=>image.loading='eager');await page.waitForFunction(slug=>{const i=document.querySelector(`[data-brand-logo="brand-${slug}"] img`);return i?.complete&&i.naturalWidth>0;},slug);
  await logo.screenshot({path:`${output}/${slug}-logo.png`});
 }
 observations.push({authenticNewLogos:3,decoded:true});
 const nojs=await browser.newContext({javaScriptEnabled:false});const fallback=await nojs.newPage();
 for(const path of ['/','/providers/local/']){await fallback.goto(origin+path);assert.equal(await fallback.locator('[data-pilot-city-control]').isVisible(),false);assert.equal(await fallback.locator('input[name=zip]').inputValue(),'27610');assert.equal(await fallback.locator('select[name=radius]').inputValue(),'50');}
 await nojs.close();assert.deepEqual(errors,[]);
 const result={result:'PASS',origin,observations,pageErrors:errors,sourceMappings:PILOT_CITIES.length};await writeFile(`${output}/results.json`,JSON.stringify(result,null,2)+'\n');console.log(`City browser QA passed: ${observations.length} observations; all 20 mappings, native keyboard, manual nationwide ZIP, history, direct results, five viewport widths, three new logos and no-JS fallback.`);
}finally{await browser.close();}
