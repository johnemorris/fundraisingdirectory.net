import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const origin=process.env.WORKER_PREVIEW_ORIGIN??'http://127.0.0.1:8789',phase=process.env.QA_PHASE??'after';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname)||/^https:\/\/fundraisingdirectory-net-staging\.[a-z0-9-]+\.workers\.dev$/.test(origin));
const output=process.env.QA_OUTPUT??`reports/local-card-refinement-${phase}`;await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});const checks=[],measurements=[],errors=[];
try{
 const context=await browser.newContext({reducedMotion:'reduce'});await context.addInitScript(()=>localStorage.setItem('fdn_analytics_consent','denied'));const page=await context.newPage();await page.clock.install({time:new Date('2026-11-30T12:00:00Z')});page.on('pageerror',error=>errors.push(error.message));
 for(const width of [1440,820,390]){
  await page.setViewportSize({width,height:1000});assert.equal((await page.goto(origin+`/providers/local/?zip=27610&radius=50&visual=${width}#local-results`)).status(),200);
  await page.waitForFunction(()=>document.querySelector('#local-results').getAttribute('aria-busy')==='false');await page.locator('[data-brand-image]').evaluateAll(images=>images.forEach(image=>image.loading='eager'));await page.waitForFunction(()=>[...document.querySelectorAll('[data-brand-image]')].every(image=>image.complete&&image.naturalWidth>0));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:`${output}/${width}-results.png`});
  const metrics=await page.locator('[data-local-results=nearby] > li').evaluateAll(cards=>cards.map(card=>{
   const base=card.getBoundingClientRect(),box=selector=>{const node=card.querySelector(selector);if(!node)return null;const b=node.getBoundingClientRect();return {top:Math.round((b.top-base.top)*10)/10,height:Math.round(b.height*10)/10,width:Math.round(b.width*10)/10};};
   return {brand:card.dataset.localBrand,height:Math.round(base.height*10)/10,rowTop:Math.round(base.top*10)/10,header:box('.local-card-header'),logo:box('[data-brand-logo]'),program:box('.local-program-region'),location:box('.local-address'),financial:box('.local-financial'),footer:box('.local-card-footer')};
  }));measurements.push({width,cards:metrics,heading:await page.locator(':focus').evaluate(node=>({id:node.id,outline:getComputedStyle(node).outlineStyle,outlineColor:getComputedStyle(node).outlineColor}))});
  const nearby=page.locator('[data-local-results=nearby]');await nearby.screenshot({path:`${output}/${width}-nearby-cards.png`});
  const dark=page.locator('[data-local-brand=chuck-e-cheese]');await dark.scrollIntoViewIfNeeded();await dark.screenshot({path:`${output}/${width}-contrasting-logo.png`});
  if(phase==='after'){
   assert.ok(metrics.every(m=>m.logo.width===144&&m.logo.height===56),'Identical 9rem × 3.5rem logo regions');
   const rows=Map.groupBy(metrics,m=>m.rowTop);for(const cards of rows.values())if(cards.length>1){for(const region of ['header','program','location','financial','footer']){const tops=cards.map(card=>card[region]?.top);assert.ok(tops.every(top=>top!==undefined&&Math.abs(top-tops[0])<=1),`${width}px ${region} alignment`);}}
   assert.equal(await page.locator('[data-local-results=nearby] .local-distance').count(),0);
   assert.equal(await page.locator('[data-local-results=nearby] .local-address > .location-label').count()+await page.locator('[data-local-results=nearby] .location-selector .location-label').count(),metrics.length);
   assert.equal(await page.locator('#local-nearby-title').evaluate(node=>getComputedStyle(node).outlineStyle),'none');
   assert.equal(await page.locator('#local-nearby-title').evaluate(node=>getComputedStyle(node,'::after').width),'48px');
   await page.getByRole('combobox').first().focus();assert.notEqual(await page.locator(':focus').evaluate(node=>getComputedStyle(node).outlineStyle),'none');
   const link=page.locator('[data-local-brand=smithfield-s-chicken-n-bar-b-q] h4 a');assert.equal(await link.evaluate(node=>getComputedStyle(node).overflowWrap),'normal');
   const labels=await page.locator('[data-local-brand] .local-address .location-label').count();assert.equal(labels,await page.locator('[data-local-brand]').count());
   checks.push(`${width}px: equal logo boxes, aligned card regions, one distance, consistent Location label, no overflow, accessible control focus`);
  }
 }
 if(phase==='after'){
  const sizing=await context.newPage();await sizing.goto(origin+'/providers/local/');await sizing.waitForFunction(()=>document.querySelector('#local-results').getAttribute('aria-busy')==='false');const mark=sizing.locator('[data-brand-logo]').first();await mark.scrollIntoViewIfNeeded();
  for(const [size,width,height]of [['compact',80,40],['profile',192,80],['card',144,56]]){
   await mark.evaluate((node,size)=>node.dataset.logoSize=size,size);
   // The site's global reduced-motion rule still has a tiny CSS transition.
   await sizing.waitForFunction(({width,height})=>{const b=document.querySelector('[data-brand-logo]').getBoundingClientRect();return b.width===width&&b.height===height;},{width,height});
   assert.equal(await mark.locator('img').evaluate(node=>getComputedStyle(node).objectFit),'contain');
  }
  const contrasts=await sizing.locator('.local-benefit-value').evaluateAll(nodes=>{const luminance=color=>{const a=color.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2];};return nodes.map(n=>{const style=getComputedStyle(n),fg=luminance(style.color),bg=luminance(getComputedStyle(n.closest('.local-financial')).backgroundColor),large=parseFloat(style.fontSize)>=24||(parseFloat(style.fontSize)>=18.66&&Number(style.fontWeight)>=700);return {ratio:(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05),required:large?3:4.5};});});assert.ok(contrasts.every(c=>c.ratio>=c.required));
  await sizing.close();checks.push('Financial emphasis meets size-appropriate WCAG contrast');checks.push('Reusable compact/profile/card logo variants preserve proportions');
  await page.goto(origin+'/providers/local/?zip=27502&radius=50#local-results');await page.waitForFunction(()=>document.querySelector('#local-results').getAttribute('aria-busy')==='false');
  const sky=page.locator('[data-local-brand=sky-zone]');await sky.getByRole('combobox').scrollIntoViewIfNeeded();await sky.getByRole('combobox').click();const previous=await sky.locator('[data-local-maps]').getAttribute('href');await sky.locator('[role=option][aria-selected=false]').first().click();assert.notEqual(await sky.locator('[data-local-maps]').getAttribute('href'),previous);assert.equal(await sky.locator('.local-distance').count(),0);checks.push('Location switching keeps Maps/terms safeguards and a single selected distance');
 }
 assert.deepEqual(errors,[]);await writeFile(`${output}/results.json`,JSON.stringify({result:'PASS',phase,origin,checks,measurements,pageErrors:errors},null,2)+'\n');console.log(`Card visual ${phase} QA passed: ${measurements.length} viewport measurements; ${checks.length} checks.`);
}finally{await browser.close();}
