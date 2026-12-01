import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {readCatalog,readLocations,planLocationAppend,publishBatch} from '../scripts/local-fundraising/intake.ts';
import {providerOutboundDestination} from '../src/data/providerLinks.ts';
const catalog=await readCatalog(),locations=await readLocations();
const sample=locations.find(l=>l.id==='loc_skyzone_raleigh');
test('append planning rejects collisions and preserves exact retries',()=>{
 assert.deepEqual(planLocationAppend([sample],[sample]),{additions:[],skipped:[sample.id]});
 assert.throws(()=>planLocationAppend([{...sample,name:'changed'}],[sample]),/Conflicting/);
 assert.throws(()=>planLocationAppend([{...sample,id:'loc_alias'}],[sample]),/Duplicate provider\/address/);
 assert.throws(()=>planLocationAppend([sample,sample],[]),/Duplicate location/);
});
test('publication appends without losing records or metadata; rerun is a no-op; unapproved batch cannot write',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'frd-intake-'));
 try{
  await mkdir(root+'/src/content/providers',{recursive:true});await mkdir(root+'/src/content/locations');
  const provider=catalog.find(p=>p.identity.slug===sample.provider_slug);
  const {dump}=await import('js-yaml');await writeFile(root+'/src/content/providers/'+sample.provider_slug+'.yaml',dump(provider));
  const file=root+'/src/content/locations/'+sample.provider_slug+'.json';await writeFile(file,JSON.stringify({provider_slug:sample.provider_slug,editorial_note:'preserve',locations:[sample]}));
  const next={...sample,id:'loc_test_append',address:'123 Different Street'};
  const batch={providers:[],locations:[next],approval:{approved:true,basis:'isolated test'}};
  assert.deepEqual(await publishBatch(batch,root),{providersAdded:0,locationsAdded:1,locationsSkipped:0});
  const text=await readFile(file,'utf8'),saved=JSON.parse(text);assert.equal(saved.editorial_note,'preserve');assert.deepEqual(saved.locations[0],sample);
  assert.deepEqual(await publishBatch(batch,root),{providersAdded:0,locationsAdded:0,locationsSkipped:1});assert.equal(await readFile(file,'utf8'),text);
  await assert.rejects(()=>publishBatch({providers:[],locations:[{...next,id:'loc_other',address:'Other'}]},root),/approval/);assert.equal(await readFile(file,'utf8'),text);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('commercial readiness never activates an unapproved or undisclosed link',()=>{
 const p={identity:{website:'https://example.org/',fundraising_url:'https://example.org/program'},affiliation:{type:'none',disclosure_required:false},commercial_research:{affiliate_status:'available',approved_destination_url:'https://example.org/approved'}};
 assert.equal(providerOutboundDestination(p),p.identity.fundraising_url);
 p.commercial_research.affiliate_status='approved';p.affiliation.type='affiliate';assert.equal(providerOutboundDestination(p),p.identity.fundraising_url);
 p.affiliation.disclosure_required=true;assert.equal(providerOutboundDestination(p),'https://example.org/approved');
 p.commercial_research.approved_destination_url='http://example.org/insecure';assert.equal(providerOutboundDestination(p),p.identity.fundraising_url);
});
test('every researched opportunity has a single decision and held participation remains excluded',async()=>{
 const ledger=JSON.parse(await readFile('docs/releases/december-2026/opportunity-ledger.json','utf8')).filter(x=>x.candidate_id);
 assert.equal(ledger.length,67);assert.equal(new Set(ledger.map(x=>x.candidate_id)).size,67);
 assert.equal(ledger.filter(x=>x.disposition==='import').length,56);
 assert.equal(locations.filter(l=>l.id.startsWith('loc_dec26_')&&l.participation==='confirmed').length,21);
 for(const p of catalog)assert.equal(p.commercial_research.approved_destination_url,null);
});

import {dateWindowStatus} from '../src/lib/dateWindow.ts';
import {isDateWindowActive,dateWindowSchema} from '../src/data/providerSchema.ts';
test('timestamp offers expire at their exact Eastern-time cutoff while date-only windows remain inclusive',()=>{
 const offer=catalog.find(p=>p.identity.slug==='givebutter').programs[0].economics.arrangements.find(a=>a.basis.includes('promotional match')).effective_window;
 for(const [instant,status] of [['2026-12-01T04:59:59Z','upcoming'],['2026-12-01T05:00:00Z','active'],['2026-12-02T10:59:59Z','active'],['2026-12-02T11:00:00Z','expired']]){
  assert.equal(dateWindowStatus(offer,instant),status);assert.equal(isDateWindowActive(offer,instant),status==='active');
 }
 assert.equal(dateWindowStatus({end_date:'2026-12-21'},'2026-12-21T23:59:59Z'),'active');
 assert.equal(dateWindowSchema.safeParse({start_date:'2026-12-01T12:00:00Z',end_date:'2026-12-01T11:00:00Z'}).success,false);
});
