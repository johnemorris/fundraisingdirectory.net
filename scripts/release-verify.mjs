/** Read-only release checks: deployed metadata, exact hosted brand bytes and source-backed local data. */
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertQaOrigin} from './qa-origin.mjs';
import {assertSearchCrawlerPolicy} from './qa-robots.mjs';
import {readCatalog} from './local-fundraising/intake.ts';
const origin=process.env.WORKER_PREVIEW_ORIGIN??'http://127.0.0.1:8789';assertQaOrigin(origin);
const expected=process.env.EXPECTED_RELEASE_SHA;assert.match(expected??'',/^[a-f0-9]{40}$/);
const production=new URL(origin).hostname==='fundraisingdirectory.net',staging=new URL(origin).hostname.includes('-staging.');
const output=process.env.QA_OUTPUT??'reports/local-phase1-release-preflight';await mkdir(output,{recursive:true});
const get=async path=>{const r=await fetch(origin+path,{signal:AbortSignal.timeout(25000)});assert.equal(r.status,200,path);if(staging)assert.match(r.headers.get('x-robots-tag')??'',/noindex/,path);return r;};
const status=await(await get('/status')).json();assert.equal(status.version,expected.slice(0,8));assert.equal(status.location,staging?'preview':'production');
const home=await(await get('/')).text(),pkg=JSON.parse(await readFile('package.json','utf8'));assert.ok(home.includes(`${pkg.version}.${status.version}`));assert.equal(/name="fdn-ga-measurement-id"/.test(home),!staging);
const localResponse=await get('/providers/local/?zip=27610&radius=50'),local=await localResponse.text();assert.ok(local.includes('content="noindex, follow"'));assert.ok(local.includes('href="https://fundraisingdirectory.net/providers/local/"'));
if(production)assert.ok(!localResponse.headers.get('x-robots-tag')?.includes('noindex'),'Production must not inherit staging noindex headers');
const index=html=>JSON.parse(html.match(/<script[^>]*data-local-index[^>]*>([\s\S]*?)<\/script>/)[1]);const deployedIndex=index(local),builtIndex=index(await readFile('dist/providers/local/index.html','utf8'));assert.deepEqual(deployedIndex,builtIndex);
const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8')),ledger=JSON.parse(await readFile('docs/provider-logo-acquisition.json','utf8'));assert.equal(catalog.length,(await readCatalog()).length);assert.equal(ledger.brands.length,catalog.length);const integrated=ledger.brands.filter(r=>r.status==='integrated').length;assert.equal(catalog.filter(b=>b.variants.primary).length,integrated);
const assets=[...new Map(catalog.flatMap(b=>Object.values(b.variants)).map(a=>[a.path,a])).values()];
async function batches(rows,fn){const result=[];for(let i=0;i<rows.length;i+=8)result.push(...await Promise.all(rows.slice(i,i+8).map(fn)));return result;}
const assetChecks=await batches(assets,async a=>{const bytes=Buffer.from(await(await get(a.path)).arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256,a.path);return {path:a.path,bytes:bytes.length,sha256:a.sha256};});
const providers=(await readCatalog()).filter(p=>!p.meta.deleted);const profiles=await batches(providers,async p=>{const html=await(await get(`/providers/${p.identity.slug}/`)).text(),brand=catalog.find(b=>b.id===p.identity.brand_id);assert.ok(brand,p.identity.slug);if(brand.variants.primary)assert.ok(html.includes(brand.variants.primary.path),p.identity.slug);else {assert.ok(html.includes(`data-brand-logo="${brand.id}"`),p.identity.slug);assert.match(html,/data-logo-state="missing"/);}return p.identity.slug;});
const gallery=await fetch(origin+'/branding-review/');assert.equal(gallery.status,staging?200:404);
const sitemap=await(await get('/sitemap.xml')).text(),urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);const builtSitemap=await readFile('dist/sitemap.xml','utf8');assert.deepEqual(urls,[...builtSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));assert.equal(new Set(urls).size,urls.length);assert.ok(!sitemap.includes('/branding-review/'));assert.ok(sitemap.includes('/local/wake-county-nc/'));
const robots=await(await get('/robots.txt')).text();if(production){assertSearchCrawlerPolicy(robots);assert.match(robots,/Sitemap: https:\/\/fundraisingdirectory.net\/sitemap.xml/);}
if(staging)assert.match(robots,/Disallow: \//);
const result={result:'PASS',checked_at:new Date().toISOString(),origin,expected_sha:expected,status,footer_matches:true,analytics_environment_correct:true,gallery_status:gallery.status,brands:catalog.length,authentic_logos:integrated,brand_files:assetChecks.length,asset_bytes:assetChecks.reduce((n,a)=>n+a.bytes,0),profiles:profiles.length,local_payload_matches:true,locations:deployedIndex.locations.length,programs:deployedIndex.programs.length,sitemap_urls:urls.length,checks:assetChecks};await writeFile(`${output}/release-verification.json`,JSON.stringify(result,null,2)+'\n');console.log(`Release verification passed: ${status.version}, ${catalog.length} brands, ${integrated} authentic logos / ${assets.length} exact assets, ${profiles.length} profiles, ${deployedIndex.locations.length} geographic records, ${urls.length} sitemap URLs; gallery ${gallery.status}.`);
