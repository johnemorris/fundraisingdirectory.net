import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { brandSchema } from '../src/data/brandSchema.ts';
import { brandAsset } from '../src/data/branding.ts';
import { inspectAsset, validateBrands } from '../scripts/branding/catalog.ts';
import { readCatalog, readLocations } from '../scripts/local-fundraising/intake.ts';
import { localSearchParams, LOCAL_PILOT } from '../src/data/localPilot.ts';
import { matchLocal, parseLocalQuery } from '../src/lib/localMatching.ts';
import { groupLocalCards, localCardState, mapsUrl } from '../src/lib/localCards.ts';
const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));
const providers=await readCatalog();const locations=await readLocations();
test('one canonical business branding record per provider, with validated local assets',async()=>{
 const result=await validateBrands(catalog,providers);assert.equal(result.brands,providers.length);assert.ok(result.withAssets>=1);assert.ok(result.assets>=2);
 assert.equal(new Set(providers.map(p=>p.identity.brand_id)).size,providers.length);
});
test('brand variants reuse canonical assets and owner-directed official logos render',()=>{
 assert.ok(brandAsset('brand-culver-s','compact'));assert.match(brandAsset('brand-culver-s','dark').path,/dark.png$/);
 assert.match(brandAsset('brand-chuck-e-cheese').path,/primary\.svg$/);assert.equal(brandAsset('unknown'),undefined);
 assert.match(brandAsset('brand-panera-bread-fundraising').path,/primary\.svg$/);
});
test('asset provenance, reviewed usage and valid dates are mandatory',()=>{
 const b=structuredClone(catalog.find(b=>b.id==='brand-culver-s'));b.usage.basis=[];assert.equal(brandSchema.safeParse(b).success,false);
 b.usage.status='pending';assert.equal(brandSchema.safeParse(b).success,false);
 b.usage.status='editorial-media';b.usage.basis=[{url:'https://example.com',checked_at:'2026-02-30',notes:'Invalid date'}];assert.equal(brandSchema.safeParse(b).success,false);
});
test('brand validation rejects duplicate identities, cross-brand paths and changed assets',async()=>{
 await assert.rejects(()=>validateBrands([...catalog,catalog[0]],providers),/Duplicate brand/);
 const p=structuredClone(providers);p[0].identity.brand_id=p[1].identity.brand_id;await assert.rejects(()=>validateBrands(catalog,p),/share a brand|Orphan/);
 const c=structuredClone(catalog);c.find(b=>b.id==='brand-culver-s').variants.primary.sha256='0'.repeat(64);await assert.rejects(()=>validateBrands(c,providers),/checksum/);
 const x=structuredClone(catalog);x.find(b=>b.id==='brand-culver-s').variants.primary.path='/brands/brand-other/primary.png';await assert.rejects(()=>validateBrands(x,providers),/canonical brand directory/);
});
test('SVG intake rejects scripts, handlers, embedded images and remote references',()=>{
 for(const body of ['<script/>','<foreignObject/>','<image href="https://example.com/x"/>','<path onclick="alert(1)"/>','<path fill="url(https://example.com/x)"/>','<style>@import "x";</style>'])assert.throws(()=>inspectAsset(Buffer.from(`<svg viewBox="0 0 100 50">${body}</svg>`),'logo.svg'),/Unsafe/);
 assert.deepEqual(inspectAsset(Buffer.from('<svg viewBox="0 0 100 50"><path fill="url(#safe)"/></svg>'),'logo.svg'),{width:100,height:50});
});
test('pilot defaults are centralized and preserve explicit URL state',()=>{
 assert.deepEqual(parseLocalQuery(localSearchParams(new URLSearchParams())),{zip:LOCAL_PILOT.zip,radius:50});
 const p=localSearchParams(new URLSearchParams('zip=27587&radius=5&campaign=school'));assert.equal(p.get('campaign'),'school');assert.deepEqual(parseLocalQuery(p),{zip:'27587',radius:5});
 assert.throws(()=>parseLocalQuery(localSearchParams(new URLSearchParams('zip=bad'))),/five-digit/);
 assert.throws(()=>parseLocalQuery(localSearchParams(new URLSearchParams('radius=999'))),/radius/);
 assert.equal(localSearchParams(new URLSearchParams('zip=')).get('zip'),'');
});
const program={key:'sky:one',providerSlug:'sky-zone',providerName:'Sky Zone',programId:'prog_500001',name:'Spirit Night',href:'/providers/sky-zone/',summary:'Program',verified:'2026-11-01',national:false,states:['NC'],terms:[{label:'Proceeds',value:'Varies',conditions:[],caveats:[]}],eligibility:['Program eligibility'],local:{booking_url:'https://example.com/program'}};
const raleigh=structuredClone(locations.find(l=>l.provider_slug==='sky-zone'&&l.participation==='confirmed'));
const apex=structuredClone(locations.find(l=>l.provider_slug==='sky-zone'&&l.participation==='location-dependent'));
const nearby={program,location:raleigh,distance:4,reason:'Confirmed Raleigh',season:''};
const dependent={program,location:apex,distance:2,reason:'Unconfirmed Apex',season:''};
test('multiple programs and locations make one card per business, preferring confirmed participation',()=>{
 const cards=groupLocalCards({nearby:[nearby],dependent:[dependent],national:[{...nearby,location:undefined,program:{...program,key:'sky:online',national:true}}],inKind:[]});
 assert.equal(cards.length,1);assert.equal(cards[0].length,3);assert.equal(cards[0][0].location.id,raleigh.id);
 assert.equal(cards[0][1].section,'dependent');
});
test('location switching updates every location-sensitive field without leaking Raleigh terms to Apex',()=>{
 program.locationTerms={[raleigh.id]:[{label:'Local proceeds',value:'20%',conditions:[],caveats:['Raleigh only']}]};
 const a=localCardState({...nearby,section:'nearby'}),b=localCardState({...dependent,section:'dependent'});
 assert.match(a.terms[0].value,/20%/);assert.equal(b.terms[0].value,'Varies');
 assert.notEqual(a.address,b.address);assert.notEqual(a.mapsUrl,b.mapsUrl);assert.equal(a.distance,4);assert.equal(b.distance,2);
 assert.equal(a.status,'confirmed');assert.equal(b.status,'location-dependent');assert.equal(a.booking,raleigh.booking_url);assert.equal(b.booking,apex.booking_url);
 assert.equal(a.checked,raleigh.verified_at);assert.equal(b.checked,apex.verified_at);assert.deepEqual(b.eligibility,['Program eligibility']);assert.notDeepEqual(a.scheduling,b.scheduling);
});
test('Maps links encode the verified street address and never fabricate territory pins',()=>{
 const url=new URL(mapsUrl({...nearby,section:'nearby'}));assert.equal(url.hostname,'www.google.com');assert.equal(url.searchParams.get('query'),localCardState({...nearby,section:'nearby'}).address);
 assert.equal(mapsUrl({...nearby,location:locations.find(l=>l.kind==='territory'),section:'dependent'}),null);
});
test('location-specific eligibility applies only to the selected location',()=>{
 const p=structuredClone(program),loc=structuredClone(apex);loc.local_terms_override={notes:[],requirements:{status:'known'}};p.locationEligibility={[loc.id]:['Location-specific restriction']};
 assert.deepEqual(localCardState({...dependent,program:p,location:loc,section:'dependent'}).eligibility,['Location-specific restriction']);
 assert.deepEqual(localCardState({...nearby,program:p,section:'nearby'}).eligibility,['Program eligibility']);
});
