import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {sanitizeSvg,inspectSvg,optimizeOfficialAsset,validateImageIntegrity} from '../scripts/branding/assets.ts';
import {inspectAsset} from '../scripts/branding/catalog.ts';
import {candidateScore} from '../scripts/branding/discover.mjs';
import {brandAsset} from '../src/data/branding.ts';
const ledger=JSON.parse(await readFile('docs/provider-logo-acquisition.json','utf8'));
test('canonical businesses record acquired assets or explicit acquisition backlog',async()=>{
 const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));
 assert.equal(ledger.brands.length,catalog.length);assert.equal(new Set(ledger.brands.map(r=>r.brand_id)).size,catalog.length);
 for(const record of ledger.brands){
  assert.ok(catalog.some(b=>b.id===record.brand_id));assert.match(record.official_page,/^https?:\/\//);if(record.status==='unavailable'){assert.ok(record.notes);assert.equal(brandAsset(record.brand_id),undefined);continue;}assert.match(record.source_url,/^https?:\/\//);assert.match(record.acquired_at,/^\d{4}-\d{2}-\d{2}$/);
  assert.ok(record.notes);assert.ok(record.asset);const bytes=await readFile(record.asset.path.startsWith('/')?'public'+record.asset.path:record.asset.path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),record.asset.sha256);assert.ok(record.asset.optimization.output_bytes<=250000);
 }
});
test('all acquired assets integrate while explicit usage restrictions remain separately recorded',async()=>{
 const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));
 assert.equal(ledger.brands.filter(r=>r.status==='integrated').length,catalog.filter(brand=>brand.variants.primary).length);
 assert.equal(catalog.find(brand=>brand.id==='brand-beacon-design').usage.status,'restricted');
 assert.equal(catalog.find(brand=>brand.id==='brand-tom-pollard-designs').usage.status,'pending');
 assert.equal(ledger.brands.filter(r=>r.status==='review-needed').length,0);
 const restrictions=ledger.brands.filter(r=>r.restrictions.length);
 assert.deepEqual(restrictions.map(r=>r.brand_id).sort(),['brand-beacon-design','brand-bojangles','brand-charleston-wrap','brand-chuck-e-cheese','brand-every-org','brand-give-inkind','brand-jason-s-deli','brand-shake-shack'].sort());
 for(const record of ledger.brands.filter(r=>r.status==='integrated')){assert.match(record.asset.path,/^\/brands\//);assert.ok(brandAsset(record.brand_id));await access('public'+record.asset.path);}
 for(const record of restrictions.filter(r=>r.status==='integrated')){assert.equal(record.publication_decision.basis,'owner-directed-editorial-identification');assert.ok(record.publication_decision.notes);assert.ok(record.restrictions.every(r=>r.url));}
 assert.equal(brandAsset('brand-chuck-e-cheese').surface,'dark','Official white wordmark requires a contrasting backing');
});
test('Harris Teeter uses the current official market identity, retaining source and transparent-canvas provenance',()=>{
 const record=ledger.brands.find(r=>r.brand_id==='brand-harris-teeter');assert.match(record.source_url,/kroger\.com.*harristeeterlogo-white/);assert.equal(record.asset.surface,'dark');assert.equal(record.restrictions.length,0);assert.equal(record.extraction.crop.output_viewBox,'59 243 455 89');assert.ok(record.extraction.raw_sha256);assert.match(record.notes,/resolves the identity/);
});
test('SVG sanitizer removes active content while preserving official geometry, color and local definitions',async()=>{
 const input=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40"><script>alert(1)</script><foreignObject><p>unsafe</p></foreignObject><defs><path id="mark" d="M0 0h80v30H0z"/></defs><use href="#mark" fill="#f04a31" onclick="alert(1)"/></svg>');
 const result=sanitizeSvg(input);assert.doesNotMatch(result.toString(),/script|foreignObject|onclick/);assert.match(result.toString(),/#f04a31/);assert.match(result.toString(),/href="#mark"/);assert.deepEqual(inspectSvg(result),{width:100,height:40});await validateImageIntegrity(result);
});
test('SVG sanitizer inlines official CSS and rejects external artwork instead of silently dropping part of a logo',()=>{
 const result=sanitizeSvg(Buffer.from('<svg viewBox="0 0 80 20"><style>.brand{fill:#123456}</style><path class="brand" d="M0 0h80v20H0z"/></svg>'));
 assert.match(result.toString(),/#123456/);assert.doesNotMatch(result.toString(),/<style/);
 assert.throws(()=>sanitizeSvg(Buffer.from('<svg viewBox="0 0 80 20"><use href="https://example.com/sprite.svg#logo"/></svg>')),/External SVG artwork/);
 assert.throws(()=>sanitizeSvg(Buffer.from('<!DOCTYPE svg [<!ENTITY x "unsafe">]><svg viewBox="0 0 80 20"/>')),/document declarations/);
});
test('full image integrity validation rejects truncated and entirely transparent files',async()=>{
 const transparent=await sharp({create:{width:100,height:40,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).png().toBuffer();await assert.rejects(()=>validateImageIntegrity(transparent),/transparent/);
 const image=await sharp({create:{width:100,height:40,channels:4,background:'#123456'}}).png().toBuffer();await assert.rejects(()=>validateImageIntegrity(image.subarray(0,40)));
});
test('lossless raster optimization preserves decoded logo colors, alpha and proportions',async()=>{
 const image=await sharp({create:{width:200,height:80,channels:4,background:{r:4,g:120,b:86,alpha:.7}}}).png().toBuffer();const output=await optimizeOfficialAsset(image);
 assert.equal(output.width,200);assert.equal(output.height,80);assert.deepEqual(await sharp(output.bytes).raw().toBuffer(),await sharp(image).raw().toBuffer());
 assert.deepEqual(inspectAsset(output.bytes,'primary.'+output.extension),{width:200,height:80});
});
test('candidate ranking prefers real official header marks over partner logos and app-store icons',()=>{
 const logo={header:true,label:'Fundraiser official logo',src:'https://official.example/logo.svg',visible:true};
 assert.ok(candidateScore(logo,'Fundraiser')>candidateScore({header:true,label:'Partner logo'},'Fundraiser'));
 assert.ok(candidateScore(logo,'Fundraiser')>candidateScore({header:true,label:'Apple touch icon favicon'},'Fundraiser'));
});
