import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { z } from 'astro/zod';
const dir=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(dir,'../../../..');
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const data=read('candidates.json'), baseline=read('baseline-reference.json');
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const schema=z.object({
  schema_version:z.literal('1.0.0'), research_date:date, baseline_commit:z.string().regex(/^[a-f0-9]{40}$/),
  scope:z.string(), candidate_unit:z.string(), verification_policy:z.string(),
  counties:z.array(z.object({fips:z.string().regex(/^37\d{3}$/),name:z.string(),market:z.string(),land_area_sq_mi:z.number().positive().nullable(),area_vintage:z.string(),area_source_url:z.string().url().nullable()})),
  businesses:z.array(z.object({key:z.string(),name:z.string(),category:z.enum(['restaurants','independent-restaurants','retailers','entertainment','car-washes','service-businesses']),website:z.string().url(),canonical_provider_slug:z.string().nullable(),canonical_brand_id:z.string().nullable(),identity_action:z.enum(['reuse-existing','review-new-canonical-provider']),proposed_slug:z.string().nullable()})),
  programs:z.array(z.object({key:z.string(),business_key:z.string(),name:z.string(),canonical_program_id:z.string().regex(/^prog_\d{6}$/).nullable(),status:z.enum(['confirmed','unverified','in-kind-only','restricted-beneficiary']),benefit:z.object({kind:z.enum(['unknown','variable','percentage','discount','per-item','in-kind','restricted-beneficiary'])}).passthrough(),eligibility:z.array(z.string()).min(1),application_url:z.string().url(),application_instructions:z.string(),terms:z.array(z.string()).min(1),source_ids:z.array(z.string()).min(1),checked_at:date})),
  sources:z.array(z.object({id:z.string(),url:z.string().url(),title:z.string(),checked_at:date,access:z.string(),authority:z.enum(['official','secondary','beneficiary-primary']),finding:z.string()})),
  candidates:z.array(z.object({id:z.string().regex(/^dec26_\d{3}$/),business_key:z.string(),program_key:z.string(),kind:z.enum(['storefront','territory']),name:z.string(),county_fips:z.string(),market:z.string(),address:z.string().nullable(),city:z.string(),state:z.literal('NC'),zip:z.string().regex(/^\d{5}$/).nullable(),county_assignment:z.object({method:z.enum(['address-desk-review','operator-target-review']),status:z.enum(['provisional','unresolved']),notes:z.string()}).passthrough(),participation:z.enum(['confirmed','location-dependent','unverified','in-kind-only','restricted-beneficiary']),identity_source_ids:z.array(z.string()).min(1),participation_source_ids:z.array(z.string()),checked_at:date,verified_at:date.nullable(),disposition:z.enum(['review-for-ingestion','hold','in-kind-review','exclude-from-open-fundraisers']),notes:z.string(),unresolved_fields:z.array(z.string()).min(1)}).passthrough())
});
schema.parse(data);
const unique=(xs,fn,label)=>assert.equal(new Set(xs.map(fn)).size,xs.length,'Duplicate '+label);
unique(data.businesses,b=>b.key,'business key');
unique(data.businesses,b=>new URL(b.website).hostname.replace(/^www\./,''),'business domain');
unique(data.programs,p=>p.key,'program');unique(data.sources,s=>s.id,'source');unique(data.sources,s=>s.url,'source URL');unique(data.candidates,c=>c.id,'candidate');
const norm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');
unique(data.candidates,c=>[c.business_key,norm(c.address)||c.name,c.kind].join('|'),'business/location');
const sources=new Map(data.sources.map(s=>[s.id,s]));
const businesses=new Map(data.businesses.map(b=>[b.key,b]));
const programs=new Map(data.programs.map(p=>[p.key,p]));
const providerBySlug=new Map(baseline.providers.map(p=>[p.slug,p]));
assert.equal(data.baseline_commit,baseline.baseline_commit);
for(const b of data.businesses){
 if(b.canonical_provider_slug){const existing=providerBySlug.get(b.canonical_provider_slug);assert(existing,'Unknown provider');assert.equal(b.canonical_brand_id,existing.brand_id);assert(baseline.brand_ids.includes(b.canonical_brand_id));}
 else{assert.equal(b.canonical_brand_id,null);assert(!providerBySlug.has(b.proposed_slug),'New provider slug already exists');}
}
for(const p of data.programs){const b=businesses.get(p.business_key);assert(b);if(p.canonical_program_id)assert(providerBySlug.get(b.canonical_provider_slug)?.programs.some(x=>x.id===p.canonical_program_id),'Program does not belong to canonical provider');for(const id of p.source_ids)assert(sources.has(id));}
let checkedZips=0;
for(const c of data.candidates){
 const b=businesses.get(c.business_key),p=programs.get(c.program_key);assert(b&&p);assert.equal(p.business_key,c.business_key);
 assert(data.counties.some(co=>co.fips===c.county_fips&&co.market===c.market));
 for(const id of [...c.identity_source_ids,...c.participation_source_ids])assert(sources.has(id),'Missing source '+id);
 if(c.participation==='confirmed'){
   assert.equal(p.status,'confirmed');assert.equal(c.verified_at,data.research_date);
   assert(c.participation_source_ids.some(id=>{const s=sources.get(id);return s.authority==='official'&&!['fetch-failed','not-retrieved','third-party-discovery'].includes(s.access);}), 'Official participation evidence required');
 }else assert.equal(c.verified_at,null,'Held leads must not carry a participation verification date');
 if(b.canonical_provider_slug&&c.address)assert(!baseline.locations.some(l=>l.provider_slug===b.canonical_provider_slug&&norm(l.address)===norm(c.address)),'Candidate already present in baseline: '+c.id);
 if(c.kind==='territory'){assert.equal(c.area.type,'unresolved');assert.equal(c.area.counties.length,0);assert.equal(c.area.zips.length,0);assert.equal(c.density_eligible,false);}
 if(c.zip){const f=path.join(root,'public/data/zcta',c.zip.slice(0,3)+'.json');if(fs.existsSync(f)){const zcta=JSON.parse(fs.readFileSync(f))[c.zip];if(zcta){assert(zcta[2].includes(c.county_fips),'Assigned county incompatible with existing ZCTA county intersections: '+c.id);checkedZips++;}}}
}
const comparison=read('county-comparison.json');
for(const co of comparison.counties){const cs=data.candidates.filter(c=>c.county_fips===co.fips);const verified=cs.filter(c=>c.participation==='confirmed'&&c.density_eligible!==false);assert.equal(co.research_candidates,cs.length);assert.equal(co.confirmed_local_opportunities,verified.length);assert.equal(co.confirmed_unique_businesses,new Set(verified.map(c=>c.business_key)).size);if(co.land_area_sq_mi)assert.equal(co.confirmed_per_100_sq_mi,Number((100*verified.length/co.land_area_sq_mi).toFixed(2)));}
const batch=read('existing-provider-locations.batch.json');
assert.equal(batch.providers.length,0);assert.equal(batch.approval,undefined);
for(const l of batch.locations){const c=data.candidates.find(c=>'loc_'+c.id===l.id);assert.equal(c?.participation,'confirmed');assert.equal(l.provider_slug,businesses.get(c.business_key).canonical_provider_slug);assert(l.local_terms_override?.economics,'Avoid accidental brand-rate inheritance');}
console.log(JSON.stringify({result:'pass',businesses:data.businesses.length,candidates:data.candidates.length,officially_confirmed:data.candidates.filter(c=>c.participation==='confirmed').length,host_locations:comparison.counties.reduce((s,c)=>s+c.confirmed_local_opportunities,0),zcta_county_compatibility_checks:checkedZips,existing_provider_batch_locations:batch.locations.length},null,2));
