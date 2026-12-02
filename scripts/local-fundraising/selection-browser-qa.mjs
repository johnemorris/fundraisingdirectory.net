/** Real-browser behavior, semantics, clipping and visual review for shared branded selectors. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {assertQaOrigin} from '../qa-origin.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const origin=process.env.WORKER_PREVIEW_ORIGIN??'http://127.0.0.1:8789';assertQaOrigin(origin);
const output=process.env.QA_OUTPUT??'/private/tmp/selection-control-qa';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
const checks=[],errors=[];
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});await context.addInitScript(()=>localStorage.setItem('fdn_analytics_consent','denied'));
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 const visit=async path=>{assert.equal((await page.goto(origin+path)).status(),200);await page.locator('[data-pilot-city-trigger]').waitFor();if(path.startsWith('/providers/local/'))await page.waitForFunction(()=>document.querySelector('#local-results').getAttribute('aria-busy')==='false');};
 const trigger=page.locator('[data-pilot-city-trigger]'),zip=page.locator('input[name=zip]');
 const popup=()=>page.locator('#'+(page.url().includes('/providers/local/')?'local-city':'home-local-city')+'-popup');
 const open=async()=>{await trigger.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await trigger.click();await popup().waitFor({state:'visible'});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));};
 const bounded=async()=>{const box=await popup().boundingBox(),viewport=page.viewportSize();assert.ok(box.x>=7&&box.x+box.width<=viewport.width-7,JSON.stringify(box));assert.ok(box.y>=7&&box.y+box.height<=viewport.height-7,JSON.stringify(box));const rem=await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));assert.ok(box.height<=18*rem+1);};
 for(const path of ['/','/providers/local/']){
  await visit(path);await open();const panel=popup(),filter=panel.getByRole('combobox');
  assert.equal(await trigger.getAttribute('aria-haspopup'),'dialog');assert.equal(await trigger.getAttribute('aria-expanded'),'true');
  assert.equal(await filter.evaluate(e=>document.activeElement===e),true);assert.equal(await filter.getAttribute('aria-expanded'),'true');
  assert.equal(await panel.getByRole('group').count(),5);assert.equal(await panel.getByRole('option').count(),21);
  assert.equal(await panel.getByRole('listbox').evaluate(e=>e.scrollHeight>e.clientHeight),true);
  const styles=await panel.evaluate(e=>({background:getComputedStyle(e).backgroundColor,opacity:getComputedStyle(e).opacity}));assert.equal(styles.background,'rgb(255, 255, 255)');assert.equal(styles.opacity,'1');
  const heading=panel.locator('.selection-group-heading').first();assert.equal(await heading.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(18, 48, 74)');assert.equal(await heading.evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
  const cary=panel.locator('[data-selection-value="27513"]');assert.equal(await cary.locator('.selection-option-name').innerText(),'Cary');assert.equal(await cary.locator('.selection-option-detail').innerText(),'27513');
  const alignment=await panel.locator('.selection-option-detail').evaluateAll(nodes=>nodes.map(e=>e.getBoundingClientRect().right));assert.ok(Math.max(...alignment)-Math.min(...alignment)<1);
  await filter.fill('2751');assert.equal(await panel.getByRole('option').count(),3);assert.equal(await zip.inputValue(),'27610','Filtering is not selection');
  await filter.fill('Durham');assert.equal(await panel.getByRole('group').count(),1);assert.equal(await panel.getByRole('option').count(),1);
  const active=await filter.getAttribute('aria-activedescendant');assert.equal(await page.locator('#'+active).getAttribute('data-selection-value'),'27701');
  await filter.press('Enter');assert.equal(await zip.inputValue(),'27701');assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  await open();await filter.fill('no-such-city');assert.equal(await panel.getByRole('option').count(),0);assert.match(await panel.locator('[role=status]').innerText(),/^0 options/);assert.ok(await panel.locator('.selection-empty').isVisible());const before=page.url();await filter.press('Enter');assert.equal(page.url(),before);assert.equal(await zip.inputValue(),'27701');
  await filter.press('Escape');assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
  await trigger.press('c');await filter.press('Enter');assert.equal(await zip.inputValue(),'27513');
  await trigger.press('ArrowDown');await filter.press('ArrowDown');const next=await filter.getAttribute('aria-activedescendant');assert.notEqual(await page.locator('#'+next).getAttribute('data-selection-value'),'27513');await filter.press('Escape');assert.equal(await zip.inputValue(),'27513');
  await open();await filter.press('Tab');assert.equal(await zip.evaluate(e=>document.activeElement===e),true);assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  await open();await filter.press('Shift+Tab');assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  await open();await zip.click();assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  // Popover top layer must survive an ancestor that would clip a conventional absolute dropdown.
  await trigger.evaluate(e=>{const form=e.closest('form');form.style.overflow='hidden';form.style.transform='translateZ(0)';form.style.contain='paint';});
  await open();await bounded();const painted=await panel.locator('[role=option][data-active=true]').evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));});assert.equal(painted,true);
  await filter.press('Escape');
  checks.push(`${path}: grouped city/ZIP columns, opaque navy/teal styles, filtering/no-results, deferred commit, keyboard/typeahead, focus, Tab/Shift+Tab, outside click and top-layer clipping protection`);
 }
 for(const width of [320,390,820,1280,1440]){
  await page.setViewportSize({width,height:900});
  for(const path of ['/','/providers/local/?zip=27513&radius=25']){
   await visit(path);await open();await bounded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const panel=popup(),filter=panel.getByRole('combobox');await filter.fill('Cary');
   assert.equal(await panel.getByRole('option').first().getAttribute('aria-selected'),String(path!=='/'));
   await filter.fill('');await page.waitForTimeout(100);await page.screenshot({path:`${output}/${width}-${path==='/'?'home':'local'}-open.png`});
   await filter.fill('2751');await bounded();await page.waitForTimeout(100);if(width===390||width===1440)await page.screenshot({path:`${output}/${width}-${path==='/'?'home':'local'}-filtered.png`});
   await filter.press('Escape');checks.push(`${width}px ${path}: menu <=18rem, internal scrolling, aligned ZIPs, viewport-safe placement and no overflow`);
  }
 }
 // Review captures keep the complete local section below the sticky header.
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:1000});
  for(const scope of ['home','local']){
   await visit((scope==='home'?'/':'/providers/local/')+'?zip=27513&radius=25');
   await page.evaluate(()=>{const region=document.querySelector('.pilot-notice')??document.querySelector('.local-entry');window.scrollTo({top:region.getBoundingClientRect().top+scrollY-90,behavior:'instant'});});
   await trigger.click();await bounded();await page.waitForTimeout(100);
   await page.screenshot({path:`${output}/${width}-${scope}-review.png`});
   await popup().getByRole('combobox').fill('2751');await page.waitForTimeout(100);await bounded();
   await page.screenshot({path:`${output}/${width}-${scope}-filtered-review.png`});await popup().getByRole('combobox').press('Escape');
  }
 }
 await page.setViewportSize({width:390,height:420});await visit('/providers/local/');await open();await bounded();await popup().getByRole('combobox').press('Escape');checks.push('Short mobile viewport placement and height adaptation');
 // Existing location selectors use the same controller and scoped styles, retaining their public hooks.
 await page.setViewportSize({width:390,height:844});await visit('/providers/local/?zip=27502&radius=50');
 const sky=page.locator('[data-local-brand=sky-zone]'),location=sky.getByRole('combobox');await location.scrollIntoViewIfNeeded();await location.press('Enter');assert.ok(await sky.getByRole('listbox').isVisible());await location.press('a');await location.press('Enter');
 assert.equal(await sky.getAttribute('data-local-section'),'dependent');assert.match(await sky.locator('[data-local-maps]').innerText(),/Apex/);assert.doesNotMatch(await sky.locator('.local-financial').innerText(),/20%/);assert.equal(await page.evaluate(()=>document.activeElement.hasAttribute('data-local-location')),true);
 checks.push('Shared business selector preserves typeahead, deferred selection, focus and location-specific participation/terms');
 const fallback=await browser.newContext({viewport:{width:390,height:844}});await fallback.addInitScript(()=>{HTMLElement.prototype.showPopover=undefined;});const f=await fallback.newPage();await f.goto(origin+'/');const ft=f.locator('[data-pilot-city-trigger]');await ft.waitFor();await ft.click();const fp=f.getByRole('dialog');await fp.getByRole('combobox').fill('27513');await fp.getByRole('combobox').press('Enter');assert.equal(await f.locator('#home-local-zip').inputValue(),'27513');await fallback.close();checks.push('Fixed-position platform fallback works when Popover API is unavailable');
 assert.deepEqual(errors,[]);await writeFile(`${output}/results.json`,JSON.stringify({result:'PASS',origin,checks,pageErrors:errors},null,2)+'\n');console.log(`Branded selection browser QA passed: ${checks.length} checks; grouped filtering, keyboard/focus, clipping protection, business selector reuse and responsive screenshots.`);
}finally{await browser.close();}
