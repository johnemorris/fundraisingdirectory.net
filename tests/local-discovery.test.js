import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {providerSchema} from '../src/data/providerSchema.ts';
import {localDiscoverySchema, localDateSchema} from '../src/data/localMetadata.ts';
import {locationSchema, validateLocalReferences} from '../src/data/localRecords.ts';
import {readCatalog, readLocations, validateBatch} from '../scripts/local-fundraising/intake.ts';
import {haversineMiles, parseLocalQuery, matchLocal, seasonalStatus} from '../src/lib/localMatching.ts';
import {inspectSource, normalizeSourceText} from '../scripts/local-fundraising/check-sources.ts';
import {processIntakeRecords, loadExistingProviders} from '../src/lib/provider-intake/index.ts';
const providers=await readCatalog(); const locations=await readLocations();
const program=(slug)=>{const p=providers.find(p=>p.identity.slug===slug);return {key:p.identity.slug+':'+p.programs[0].id,providerSlug:p.identity.slug,providerName:p.identity.name,programId:p.programs[0].id,name:p.programs[0].name,href:`/providers/${p.identity.slug}/`,summary:p.programs[0].summary,verified:p.status.last_verified_at,local:p.programs[0].local_discovery,national:false,states:p.geography.states};};
const zip=async(code)=>JSON.parse(await readFile(`public/data/zcta/${code.slice(0,3)}.json`,'utf8'))[code];
const sky=program('sky-zone'),kona=program('kona-ice');
const baseIndex={programs:[sky,kona],locations};
test('all 44 supplied candidates have one disposition without arbitrary publication cap',async()=>{
 const inventory=JSON.parse(await readFile('docs/research/local-fundraising/wake-county-candidates.json','utf8'));
 const ledger=JSON.parse(await readFile('docs/local-fundraising-import.json','utf8'));
 assert.equal(inventory.candidates.length,44);assert.equal(ledger.candidates.length,44);
 assert.equal(ledger.new_providers,35);assert.equal(ledger.reused_providers,2);assert.ok(providers.length>=84);
 assert.equal(ledger.candidates.filter(c=>c.disposition==='deferred').length,7);
 assert.equal(new Set(providers.map(p=>p.identity.slug)).size,providers.length);
 assert.ok(providers.reduce((n,p)=>n+p.programs.length,0)>=116);
 assert.equal(providers.filter(p=>p.meta.id.startsWith('prov_500')).length,35);
 assert.ok(providers.filter(p=>p.meta.id.startsWith('prov_500')).every(p=>p.content.best_for.length===0),'Eligibility alone is not a preferred-audience claim');
});
test('all legacy provider schemas remain valid and existing facts are unchanged',()=>{
 // Canonical semantic fingerprints from e3a7cf4f. Keep this check independent
 // of Git history so it also works in shallow CI checkouts.
 const baseline={
  'chipotle-community-fundraising':'8d162c35647a911880e5fe40f8ee305580c2923157f7aa3e7b32059399cfba57',
  'panera-bread-fundraising':'51c1b6a743b5bbb8fff4c9c0d4f50ae2845028aad84325b3dc60586e7ff91163',
 };
 for(const slug of ['chipotle-community-fundraising','panera-bread-fundraising']){
  const now=structuredClone(providers.find(p=>p.identity.slug===slug));
  now.programs.forEach(p=>delete p.local_discovery);now.verification.sources=now.verification.sources.filter(s=>!s.id.startsWith('src_500'));
  assert.equal(createHash('sha256').update(JSON.stringify(providerSchema.parse(now))).digest('hex'),baseline[slug]);
 }
});
test('schema rejects invalid scheduling, dates, participation models and bad reference IDs',()=>{
 assert.equal(localDateSchema.safeParse('2026-02-30').success,false);
 assert.equal(localDiscoverySchema.safeParse({...sky.local,booking_url:'javascript:alert(1)'}).success,false);
 assert.equal(localDiscoverySchema.safeParse({...sky.local,seasonal:{start:'02-30',end:'05-31'}}).success,false);
 assert.equal(localDiscoverySchema.safeParse({...sky.local,participation_model:'all-stores-participate'}).success,false);
 assert.equal(localDiscoverySchema.safeParse({...sky.local,scheduling:{...sky.local.scheduling,days:['monday']}}).success,false);
 const wrong=structuredClone(providers);wrong.find(p=>p.identity.slug==='sky-zone').programs[0].local_discovery.source_ids=['src_999999'];
 assert.throws(()=>validateLocalReferences(wrong,locations),/source reference/);
});
test('locations reference the owning brand and program and reject duplicate identities',()=>{
 validateLocalReferences(providers,locations);
 const wrong=structuredClone(locations);wrong[0].provider_slug='givebutter';assert.throws(()=>validateLocalReferences(providers,wrong),/provider\/program/);
 assert.throws(()=>validateLocalReferences(providers,[...locations,locations[0]]),/Duplicate location/);
 const noEvidence=structuredClone(locations.find(l=>l.id==='loc_skyzone_raleigh'));noEvidence.sources=noEvidence.sources.filter(s=>!s.supports.includes('participation'));
 assert.equal(locationSchema.safeParse(noEvidence).success,false);
 const wrongCoordinates=structuredClone(noEvidence);wrongCoordinates.coordinates.lat=NaN;assert.equal(locationSchema.safeParse(wrongCoordinates).success,false);
});
test('Census chunks retain leading zero ZIPs, nationwide fallback, county intersections and provenance',async()=>{
 assert.ok(await zip('00601'));assert.ok(await zip('10001'));assert.ok((await zip('27604'))[2].includes('37183'));
 const manifest=JSON.parse(await readFile('public/data/zcta/manifest.json','utf8'));
 assert.equal(manifest.records,33791);assert.ok(manifest.max_chunk_bytes<5000);assert.match(manifest.license,/public-domain/);assert.match(manifest.limitations,/omit some/);
});
test('distance handles identical points, known city distance and antimeridian',()=>{
 assert.equal(haversineMiles([35,-78],[35,-78]),0);
 assert.ok(haversineMiles([40.7128,-74.0060],[34.0522,-118.2437])>2400);
 assert.ok(haversineMiles([0,179.9],[0,-179.9])<15);
});
test('query validation rejects malformed ZIPs and unbounded/unsupported radii',()=>{
 assert.deepEqual(parseLocalQuery(new URLSearchParams('zip=00601&radius=10')),{zip:'00601',radius:10});
 for(const q of ['zip=abcde','zip=27604&radius=999','zip=27604&radius=NaN','zip=27604&radius=-1','zip=27604&radius=0'])assert.throws(()=>parseLocalQuery(new URLSearchParams(q)));
});
test('nearby confirmation comes from Raleigh location evidence, never the brand alone',async()=>{
 const result=matchLocal(baseIndex,'27604',10,await zip('27604'),'2026-11-28');
 assert.ok(result.nearby.some(r=>r.location.id==='loc_skyzone_raleigh'));
 assert.ok(!result.nearby.some(r=>r.location.id==='loc_skyzone_apex'));
 assert.ok(!matchLocal({programs:[sky],locations:[]},'27604',10,await zip('27604')).nearby.length);
});
test('radius changes real results and Apex does not inherit Raleigh financial terms',async()=>{
 const broad=matchLocal(baseIndex,'27502',50,await zip('27502'));
 const narrow=matchLocal(baseIndex,'27502',5,await zip('27502'));
 assert.ok(broad.nearby.length>narrow.nearby.length);
 const apex=locations.find(l=>l.id==='loc_skyzone_apex');assert.equal(apex.local_terms_override,undefined);
 assert.equal(locations.find(l=>l.id==='loc_skyzone_raleigh').local_terms_override.economics.arrangements[0].value.percent,20);
});
test('unresolved mobile territories never get guessed distances or exclusive ZIP assignments',async()=>{
 const result=matchLocal(baseIndex,'27604',50,await zip('27604'));
 const ops=result.dependent.filter(r=>r.location?.kind==='territory');assert.equal(ops.length,2);assert.ok(ops.every(r=>r.distance===undefined));
 assert.ok(!result.nearby.some(r=>r.location.kind==='territory'));
});
test('explicit territory ZIP coverage is reusable and closed/unverified locations are excluded',async()=>{
 const operator=structuredClone(locations.find(l=>l.kind==='territory'));operator.area={type:'zip-list',zips:['27604'],counties:[],notes:'Test published territory'};
 const result=matchLocal({programs:[kona],locations:[operator]},'27604',5,await zip('27604'));assert.equal(result.nearby.length,1);assert.equal(result.nearby[0].distance,undefined);
 for(const state of ['closed','not-participating','unverified']){const row=structuredClone(locations.find(l=>l.id==='loc_skyzone_raleigh'));row.participation=state;assert.equal(matchLocal({programs:[sky],locations:[row]},'27604',50,await zip('27604')).nearby.length,0);}
});
test('outside-market and missing-ZCTA fallback keeps national programs separate from local claims',async()=>{
 const national={...sky,key:'national',national:true,local:undefined};
 for(const point of [await zip('10001'),null]){const result=matchLocal({programs:[sky,national],locations},'10001',10,point);assert.equal(result.covered,false);assert.equal(result.nearby.length,0);assert.equal(result.national.length,1);}
});
test('sourced locations cross market boundaries and explicit ZIP territories need no centroid',()=>{
 const row=structuredClone(locations.find(l=>l.id==='loc_skyzone_raleigh'));
 const acrossBoundary=[row.coordinates.lat,row.coordinates.lng,['51001']];
 assert.equal(matchLocal({programs:[sky],locations:[row]},'23301',5,acrossBoundary).nearby.length,1);
 const operator=structuredClone(locations.find(l=>l.kind==='territory'));
 operator.area={type:'zip-list',zips:['99999'],counties:[],notes:'Explicit test territory'};
 assert.equal(matchLocal({programs:[kona],locations:[operator]},'99999',5,null).nearby.length,1);
 operator.area={type:'county-list',zips:[],counties:['37183'],notes:'Explicit test county'};
 assert.equal(matchLocal({programs:[kona],locations:[operator]},'27604',5,[35,-78,['37183','37063']]).nearby.length,0);
 assert.equal(matchLocal({programs:[kona],locations:[operator]},'27604',5,[35,-78,['37183']]).nearby.length,1);
});
test('in-kind programs never enter cash nearby or national results',async()=>{
 const ink=program('biscuitville');const result=matchLocal({programs:[ink],locations:[]},'27604',10,await zip('27604'));assert.equal(result.inKind.length,1);assert.equal(result.nearby.length,0);assert.equal(result.national.length,0);
});
test('school-year seasonal windows work across year end and never hide their restrictions',()=>{
 const season={start:'08-01',end:'05-31'};
 for(const d of ['2026-08-01','2026-12-01','2027-05-31'])assert.match(seasonalStatus(season,d),/^Within/);
 for(const d of ['2026-06-01','2026-07-31'])assert.match(seasonalStatus(season,d),/^Outside/);
});
test('local intake is read-only by default, rejects existing brands and validates linkage',async()=>{
 const fresh=structuredClone(providers.find(p=>p.identity.slug==='sky-zone'));fresh.identity.slug='new-test-brand';fresh.identity.website='https://new-test.example/';fresh.meta.id='prov_990001';fresh.programs[0].id='prog_990001';
 const batch=await validateBatch({providers:[fresh],locations:[]},providers,locations);assert.equal(batch.providers.length,1);
 await assert.rejects(()=>validateBatch({providers:[providers[0]],locations:[]},providers,locations),/Existing brand/);
 await assert.rejects(()=>validateBatch({providers:[fresh,fresh],locations:[]},providers,locations),/Existing brand/);
});
test('canonical intake engine preserves local metadata through existing-provider publication preview',async()=>{
 const p=providers.find(p=>p.identity.slug==='sky-zone');const entry={record_type:'provider',origin:'internal-research',identity:{name:p.identity.name,slug:p.identity.slug,website:p.identity.website},programs:[{id:p.programs[0].id,name:p.programs[0].name,slug:p.programs[0].slug,local_discovery:p.programs[0].local_discovery}]};
 const result=processIntakeRecords([entry],await loadExistingProviders(process.cwd()),{runId:'local_roundtrip',date:'2026-11-28'});
 assert.deepEqual(result.records[0].publication.candidate.programs[0].local_discovery, p.programs[0].local_discovery);
});
test('source checks flag changed, broken, stale and script-only pages without changing verification dates',async()=>{
 const source={url:'https://example.com/program',checked_at:'2020-01-01'};const snapshot=JSON.stringify(source);
 const body='<main>'+('Program information, booking terms and eligibility. '.repeat(4))+'</main>';
 const first=await inspectSource(source,{},async()=>new Response(body));assert.equal(first.status,'unbaselined');assert.equal(first.stale,true);
 const same=await inspectSource(source,{[source.url]:first.hash},async()=>new Response(body));assert.equal(same.status,'unchanged');
 assert.equal((await inspectSource(source,{[source.url]:'different'},async()=>new Response(body))).status,'changed');
 assert.equal((await inspectSource(source,{},async()=>new Response('',{status:404}))).status,'broken');
 assert.equal((await inspectSource(source,{},async()=>new Response('',{status:403}))).status,'uncheckable');
 assert.equal((await inspectSource(source,{},async()=>new Response('<script>data</script>'))).status,'uncheckable');
 const pdf=new Uint8Array([37,80,68,70,0,255,1]);
 const pdfResult=await inspectSource(source,{},async()=>new Response(pdf,{headers:{'content-type':'application/pdf'}}));
 assert.equal(pdfResult.status,'unbaselined');assert.ok(pdfResult.hash);
 assert.equal(JSON.stringify(source),snapshot);assert.equal(normalizeSourceText('<b>A</b><script>secret</script>'),'A');
});
test('matching stays inexpensive for the static pilot',async()=>{
 const point=await zip('27604');const before=performance.now();for(let i=0;i<1000;i++)matchLocal(baseIndex,'27604',25,point,'2026-11-28');assert.ok(performance.now()-before<2000);
});
