import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const origin=process.env.WORKER_PREVIEW_ORIGIN??'http://127.0.0.1:8789';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname)||/^https:\/\/fundraisingdirectory-net-staging\.[a-z0-9-]+\.workers\.dev$/.test(origin));
const output=process.env.QA_OUTPUT??'reports/local-visual-review-v2-interactions';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
const errors=[],checks=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await context.addInitScript(()=>localStorage.setItem('fdn_analytics_consent','denied'));
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 const loaded=async()=>page.waitForFunction(()=>document.querySelector('#local-results')?.getAttribute('aria-busy')==='false');
 const visit=async(path)=>{const response=await page.goto(origin+path);if(response)assert.equal(response.status(),200);if(path.startsWith('/providers/local/'))await loaded();};
 const focusedResults=async()=>{await page.waitForFunction(()=>/^local-(nearby|dependent|national|inKind)-title$/.test(document.activeElement.id));const rect=await page.locator(':focus').boundingBox();assert.ok(rect.y>=50&&rect.y<180,`Results heading visible: ${rect.y}`);assert.ok(await page.locator('[data-local-brand]:visible').count()>0);};
 // Delay geographic loading to prove focus/scroll follow asynchronous results.
 await page.route('**/data/zcta/275.json',async route=>{await new Promise(resolve=>setTimeout(resolve,350));await route.continue();});
 await visit('/?campaign=owner-review');await page.locator('#home-local-zip').fill('27587');await page.locator('#home-local-zip').press('Enter');await page.waitForURL('**/providers/local/?**#local-results');await loaded();await focusedResults();
 assert.equal(new URL(page.url()).searchParams.get('campaign'),'owner-review');assert.equal(new URL(page.url()).searchParams.get('zip'),'27587');assert.equal(new URL(page.url()).searchParams.get('radius'),'50');
 assert.ok((await page.locator('[data-local-results=nearby] > li').first().boundingBox()).y<844,'Populated provider card is in the landing viewport');
 await page.screenshot({path:`${output}/mobile-home-handoff.png`});checks.push('Homepage Enter handoff waits for populated results, preserves parameters and shows a card');
 await page.goBack();await page.waitForURL(origin+'/?campaign=owner-review');checks.push('Native Back returns to homepage');
 await visit('/finder/?group=schools&method=product-sales&zip=27587');const link=page.locator('[data-finder-local]:visible').first();await link.click();await page.waitForURL('**/providers/local/?**#local-results');await loaded();await focusedResults();assert.equal(new URL(page.url()).searchParams.get('group'),'schools');checks.push('Finder handoff lands at results with ZIP/group state');
 await page.unroute('**/data/zcta/275.json');
 await visit('/providers/local/');assert.notEqual(await page.evaluate(()=>document.activeElement.id),'local-nearby-title');assert.ok((await page.locator('#local-zip').boundingBox()).y>0);checks.push('Direct navigation retains the search/pilot introduction');
 const pilot=await page.locator('.pilot-notice').evaluate(node=>({bg:getComputedStyle(node).backgroundColor,fg:getComputedStyle(node).color}));assert.equal(pilot.fg,'rgb(255, 255, 255)');assert.notEqual(pilot.bg,'rgb(255, 255, 255)');
 await page.locator('button[data-local-category=services]').click();assert.ok(await page.locator('[data-local-brand]:visible').count()>0);assert.ok(await page.locator('[data-local-brand]:visible').evaluateAll(cards=>cards.every(card=>card.dataset.localCategory==='services')));assert.equal(new URL(page.url()).searchParams.get('category'),'services');
 const count=await page.locator('[data-local-brand]:visible').count();assert.match(await page.locator('[data-local-total]').innerText(),new RegExp(`^${count} businesses shown`));
 await page.goBack();await loaded();await page.waitForFunction(()=>document.querySelector('[data-local-category=all]').getAttribute('aria-pressed')==='true');checks.push('Category filters, visible counts, URL state and Back restoration');
 // Native validation never navigates or silently substitutes a default ZIP.
 await visit('/?campaign=invalid');await page.locator('#home-local-zip').fill('abc');await page.locator('#home-local-zip').press('Enter');assert.equal(new URL(page.url()).pathname,'/');assert.equal(await page.locator('#home-local-zip').evaluate(input=>input.validity.valid),false);
 await visit('/providers/local/?zip=abcde&radius=50#local-results');assert.match(await page.locator('[data-local-status]').innerText(),/five-digit/);assert.equal(await page.evaluate(()=>document.activeElement.id),'local-zip');assert.equal(await page.locator('[data-local-results=nearby] li').count(),0);checks.push('Invalid ZIP stays at the accessible error/input; no default local results inferred');
 await visit('/providers/local/?zip=27502&radius=50&campaign=selector#local-results');await focusedResults();
 const sky=page.locator('[data-local-brand=sky-zone]'),trigger=sky.getByRole('combobox');await trigger.scrollIntoViewIfNeeded();await trigger.focus();await trigger.press('Enter');assert.equal(await trigger.getAttribute('aria-expanded'),'true');
 let popup=sky.getByRole('listbox');assert.ok(await popup.isVisible());assert.equal(await sky.locator('select[data-local-location]').count(),0);
 const bounds=await popup.boundingBox(),cardBounds=await sky.boundingBox();assert.ok(bounds.width<=cardBounds.width);assert.ok(bounds.height<=Math.min(17*16,844*.45)+1);
 const before=await sky.locator('[data-local-maps]').innerText();await trigger.press('End');assert.equal(await sky.locator('[data-local-maps]').innerText(),before,'Arrow navigation does not prematurely change terms');await trigger.press('Escape');assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.equal(await sky.locator('[data-local-maps]').innerText(),before);
 await trigger.press('ArrowDown');await trigger.press('a');assert.match(await sky.locator('[role=option][data-active=true]').innerText(),/Apex/);await trigger.press('Enter');await page.waitForFunction(()=>document.querySelector('[data-local-brand=sky-zone]').dataset.localSection==='dependent');
 assert.match(await sky.locator('[data-local-maps]').innerText(),/Apex/);assert.doesNotMatch(await sky.locator('[data-local-terms]').innerText(),/20%/);assert.ok(await sky.locator('[data-local-participation=location-dependent]').isVisible());assert.equal(await page.evaluate(()=>document.activeElement.hasAttribute('data-local-location')),true);
 await sky.getByRole('combobox').press('Enter');await sky.getByRole('combobox').press('Tab');assert.equal(await sky.getByRole('combobox').getAttribute('aria-expanded'),'false');assert.equal(await sky.locator('[data-local-maps]').evaluate(a=>a===document.activeElement),true);checks.push('Mac Chrome DOM dropdown: bounded popup, deferred keyboard commit, typeahead, Escape, Tab and location safeguards');
 await page.locator('button[data-local-category=dining]').click();const panera=page.locator('[data-local-brand=panera-bread-fundraising]');await panera.getByRole('combobox').scrollIntoViewIfNeeded();await panera.getByRole('combobox').click();
 assert.ok(await panera.locator('[role=option]').evaluateAll(nodes=>nodes.every(node=>!node.textContent.includes('Panera'))));assert.ok(await panera.locator('.location-option-distance').count()>1);
 assert.ok(await panera.getByRole('listbox').evaluate(node=>node.scrollHeight>node.clientHeight),'Long location lists scroll within the bounded popup');
 const unselected=panera.locator('[role=option][aria-selected=false]').first();const oldAddress=await panera.locator('[data-local-maps]').getAttribute('href');await unselected.click();assert.notEqual(await panera.locator('[data-local-maps]').getAttribute('href'),oldAddress);checks.push('Pointer switching updates the full Maps address; concise labels and separate distances');
 await panera.getByRole('combobox').click();await page.screenshot({path:`${output}/mobile-location-options.png`});await page.locator('#local-results-title').click();assert.equal(await panera.getByRole('combobox').getAttribute('aria-expanded'),'false');
 for(const width of [390,820,1280,1440]){
  await page.setViewportSize({width,height:1000});await visit('/providers/local/?zip=27610&radius=50#local-results');await focusedResults();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.doesNotMatch(await page.locator('body').innerText(),/Logo unavailable|Other financial term|Upfront cost:/i);
  await page.screenshot({path:`${output}/${width}-results.png`});checks.push(`${width}px results: no overflow or technical/missing-logo copy`);
 }
 await page.setViewportSize({width:1440,height:1000});await visit('/providers/local/');await page.screenshot({path:`${output}/desktop-search-pilot.png`});
 for(const path of ['/providers/','/providers/sky-zone/','/search/?q=sky','/ideas/','/finder/?group=schools&method=events-activities']){await visit(path);assert.doesNotMatch(await page.locator('body').innerText(),/Logo unavailable/i);}
 checks.push('Shared category-icon fallback across directory/profile/search/seasonal/Finder');
 const normal=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'no-preference'});await normal.addInitScript(()=>localStorage.setItem('fdn_analytics_consent','denied'));const n=await normal.newPage();await n.goto(origin+'/providers/local/?zip=27587&radius=50#local-results');await n.waitForFunction(()=>document.querySelector('#local-results').getAttribute('aria-busy')==='false');const normalHeading=await n.locator(':focus').boundingBox();assert.ok(normalHeading.y>=50&&normalHeading.y<180);assert.ok((await n.locator('[data-local-results=nearby] > li').first().boundingBox()).y<844);await normal.close();checks.push('Default-motion handoff lands immediately, without a smooth-scroll delay');
 assert.deepEqual(errors,[]);await writeFile(`${output}/results.json`,JSON.stringify({result:'PASS',origin,platform:await page.evaluate(()=>navigator.platform),checks,pageErrors:errors},null,2)+'\n');console.log(`Visual review QA passed: ${checks.length} checks; handoffs/history, custom selector, category filters, icon fallbacks and responsive layouts.`);
}finally{await browser.close();}
