import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {sanitizeSvg,inspectSvg,optimizeOfficialAsset,validateImageIntegrity} from '../scripts/branding/assets.ts';
import {inspectAsset} from '../scripts/branding/catalog.ts';
import {candidateScore} from '../scripts/branding/discover.mjs';
import {brandAsset} from '../src/data/branding.ts';
const ledger=JSON.parse(await readFile('docs/provider-logo-acquisition.json','utf8'));
test('all 84 canonical businesses have visited official sources and acquired authentic assets',async()=>{
 const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));
 assert.equal(ledger.brands.length,84);assert.equal(new Set(ledger.brands.map(r=>r.brand_id)).size,84);
 for(const record of ledger.brands){
  assert.ok(catalog.some(b=>b.id===record.brand_id));assert.match(record.official_page,/^https?:\/\//);assert.match(record.source_url,/^https?:\/\//);assert.match(record.acquired_at,/^2026-11-(28|29)$/);
  assert.ok(record.attempts.length);assert.ok(record.asset);const bytes=await readFile(record.asset.path.startsWith('/')?'public'+record.asset.path:record.asset.path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),record.asset.sha256);assert.ok(record.asset.optimization.output_bytes<=250000);
 }
});
test('explicit restrictions and identity-review assets are retained privately, never visitor logo candidates',async()=>{
 const review=ledger.brands.filter(r=>r.status==='review-needed');assert.equal(review.length,7);
 assert.deepEqual(review.map(r=>r.brand_id).sort(),['brand-bojangles','brand-charleston-wrap','brand-chuck-e-cheese','brand-every-org','brand-give-inkind','brand-harris-teeter','brand-jason-s-deli'].sort());
 for(const record of review){assert.match(record.asset.path,/^brand-review-assets\//);await access(record.asset.path);assert.equal(brandAsset(record.brand_id),undefined);await assert.rejects(()=>access('public/'+record.asset.path));}
 const files=(await readdir('brand-review-assets',{recursive:true,withFileTypes:true})).filter(entry=>entry.isFile()).map(entry=>`${entry.parentPath}/${entry.name}`);assert.deepEqual(files.sort(),review.map(record=>record.asset.path).sort());
 assert.equal(ledger.brands.filter(r=>r.status==='integrated').length,77);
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
