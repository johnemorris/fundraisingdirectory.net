/** Reproducible import of the supplied research, never a scrape or guessed store expansion.
 * Default: validate and report. --write: publish only new canonical providers and metadata.
 */
import {readFile, writeFile, access} from 'node:fs/promises';
import {dump, load} from 'js-yaml';
import {providerSchema} from '../../src/data/providerSchema.ts';
import {slugify} from '../../src/lib/provider-intake/normalize.ts';
import {validateLocalReferences, locationSchema} from '../../src/data/localRecords.ts';
import {readCatalog, readLocations} from './intake.ts';
const corrections = JSON.parse(await readFile('src/data/local/publication-corrections.json','utf8'));
const inventory = JSON.parse(await readFile('docs/research/local-fundraising/wake-county-candidates.json', 'utf8'));
const catalog = await readCatalog();
const additions: any[] = []; const patches: any[] = []; const ledger: any[] = [];
const date = '2026-11-26';
const sourceFor = (c: any, id: string) => ({id, type:'official-program',url:c.official_source_url,title:`${c.business_name}: program source supplied by Wake County research`,checked_at:date,status:'current',supports:[{path:'programs',status:'current',notes:`Imported from supplied research ${c.id}; brand program evidence does not confirm every store.`}],notes:`Research inventory ${c.id}. Local participation and uncertain terms retain their qualifications.`});
const localFor = (c: any, sourceId: string, extra: any = {}) => ({
 participation_model:c.id==='wc_042'?'territory-service-area':c.verification_status.includes('in-kind')?'in-kind-or-corporate-only':c.verification_status.includes('location-dependent')?'franchise-location-verified':/regional|local-service/.test(c.category)?'regional-store-network':'corporate-standardized',
 program_status:c.id==='wc_032'||c.verification_status.includes('in-kind')?'in-kind-only':c.verification_status.includes('location-dependent')?'location-dependent':'confirmed',
 reach:c.id==='wc_042'?'territory':/US|nationwide/.test(c.geographic_availability)?'national-network':'regional-network',
 markets:['wake-county-nc'],booking_url:c.application_url?.startsWith('https:')||c.application_url?.startsWith('mailto:')?c.application_url:c.official_source_url,
 scheduling:{booking:'required',days:c.id==='wc_015'?['mon','tue','wed']:[],time_blocks:c.id==='wc_015'?['11:00–14:00','14:00–17:00','17:00–20:00']:[],notes:c.scheduling_restrictions},
 ...(c.id==='wc_029'?{seasonal:{start:'08-01',end:'05-31'}}:{}),seasonal_notes:c.seasonal_availability,participation_notes:c.participating_location_restrictions,source_ids:[sourceId],research_id:c.id,...extra,
});
for(const c of inventory.candidates){
 const key=Number(c.id.slice(3)); const sourceId=`src_${500000+key}`;
 if(c.verification_status==='unverified-candidate'||c.id==='wc_022') {ledger.push({research_id:c.id,business:c.business_name,disposition:'deferred',reason:c.id==='wc_022'?'No open fundraising program established; corporate/ad-hoc only.':'Unverified program; do not publish as an opportunity.'});continue;}
 if(c.existing_provider_slug){
  const old=catalog.find(p=>p.identity.slug===c.existing_provider_slug)!;
  const updated=structuredClone(old); const source=sourceFor(c,sourceId);updated.verification.sources.push(source);
  updated.programs[0].local_discovery=localFor(c,sourceId,{reach:'national-network'});
  providerSchema.parse(updated); patches.push({old,updated,source});
  ledger.push({research_id:c.id,business:c.business_name,provider_slug:old.identity.slug,program_ids:[old.programs[0].id],disposition:'reuse-existing',reason:'Add local discovery metadata and source; preserve existing sourced program facts and dates.'});continue;
 }
 const slug=slugify(c.business_name);
 if(catalog.some(p=>p.identity.slug===slug||new URL(p.identity.website).hostname===new URL(c.official_source_url).hostname))throw new Error(`Duplicate brand ${slug}`);
 const ink=c.verification_status.includes('in-kind')||c.id==='wc_032';
 const method=ink?'in-kind-resource-fundraising':['wc_029','wc_030','wc_031'].includes(c.id)?'everyday-passive-fundraising':c.fundraising_method;
 const eligibility=c.eligible_organizations.join('; ');
 const groups = [...new Set([/school|teacher|Pre-K/i.test(eligibility)?'schools':null,/PTA|PTO/i.test(eligibility)?'pto-pta':null,/sport|athletic/i.test(eligibility)?'sports-athletics':null,/nonprofit|501|charit/i.test(eligibility)?'nonprofits-charities':null,/church/i.test(eligibility)?'churches-faith':null,/club|community|civic/i.test(eligibility)?'clubs-community':null].filter(Boolean))];
 if(!groups.length)throw new Error(`Unmapped eligibility ${slug}`);
 const geoRegional=!/US|nationwide/i.test(c.geographic_availability);
 const program:any={id:`prog_${500000+key*2}`,name:c.program_name,slug:slugify(c.program_name),...(c.application_url?.startsWith('https:')?{url:c.application_url}:{}),method,products_services:[],channels:['in-person'],online_ordering:null,fulfillment:['varies'],inventory_model:'unknown',upfront_cost:'unknown',ease_to_raise:null,
 summary:ink?`${c.program_name}: in-kind support; not an open cash give-back event.`:`${c.program_name}. ${c.participating_location_restrictions}`,
 outcomes:[ink?'supplies':'cash'],economics_mode:'program-specific',
 economics:c.verification_status==='confirmed-location-dependent'||c.id==='wc_040'?{status:'researched-unknown',arrangements:[],notes:[]}:{status:'known',arrangements:[{type:'other',value:{kind:'variable',description:c.giveback_or_financial_terms},basis:'Program-specific qualifying activity described by the provider',conditions:[c.minimum_requirements],caveats:['Terms are from the November 26 research snapshot; confirm your format and location before booking.']}],notes:[]},
 requirements:{status:'known',legal_status:[],age_range:null,grade_range:null,participation_requirements:[eligibility,c.minimum_requirements],minimum_group_size:null,minimum_order:null,minimum_sales:null,other_restrictions:[c.participating_location_restrictions],editorial_summary:eligibility},
 timing:{status:'known',notes:[c.scheduling_restrictions,c.seasonal_availability]},logistics:{status:'known',notes:[c.participating_location_restrictions]},local_discovery:localFor(c,sourceId),
 };
 if(c.id==='wc_035'){program.name='Spirit nights (participation varies by park)';program.slug='spirit-nights';program.summary='Raleigh publishes Spirit Night terms; other parks, including Apex, require separate confirmation. The Raleigh terms are not inherited by other parks.';program.local_discovery.scheduling.notes='Raleigh offers Monday–Thursday Open Jump hours. Ask other parks about their own availability.';}
 const programs=[program];
 if(c.id==='wc_003'){
  program.name='Neighborhood Fundraiser';program.slug='neighborhood-fundraiser';program.economics.arrangements[0].value.description='20% of qualifying pre-tax sales; $100 minimum qualifying sales. Confirm participating restaurant and exclusions.';
  const virtual=structuredClone(program);virtual.id=`prog_${500001+key*2}`;virtual.name='Virtual Community Fundraiser';virtual.slug='virtual-community-fundraiser';virtual.channels=['online'];virtual.online_ordering=true;virtual.fulfillment=['digital'];virtual.inventory_model='not-applicable';virtual.summary='A nationwide online-order fundraising event at participating Panda Express restaurants; does not establish a nearby participating store.';virtual.local_discovery.reach='national-online';virtual.economics.arrangements[0].value.description='28% of qualifying pre-tax online orders; $150 minimum qualifying sales. Gift cards and School Lunch orders excluded.';programs.push(virtual);
 }
 const variants: Record<string, {name:string; method:string; finance?:string; ink?:boolean}[]> = {
  wc_005:[{name:'Give-Back Fundraising',method:'restaurant-business-partnerships',finance:'20% of eligible net food sales; $200 minimum qualifying event sales. Exclusions and restaurant approval apply.'},{name:'Bulk Gift Card Program',method:'product-sales',finance:'10% bulk gift-card discount; $500 minimum purchase in $25 increments. This is a purchase discount, not an event donation percentage.'}],
  wc_006:[{name:'Fundraiser Nights',method:'restaurant-business-partnerships',finance:'25%–30% of net sales depending on the approved location and format; check mailed 4–6 weeks after event.'},{name:'Noodles for a Cause',method:'product-sales',finance:'50% of digital bowl voucher price through the designated campaign; confirm participating redemption locations.'}],
  wc_013:[{name:'Gift Card Fundraising',method:'product-sales'},{name:'Dine to Donate',method:'restaurant-business-partnerships'}],
  wc_017:[{name:'Share Nights',method:'restaurant-business-partnerships'},{name:'Bo Flavor Coupon Book Resale',method:'product-sales'}],
  wc_034:[{name:'Power Card Fundraising',method:'product-sales',finance:'50% profit on $10 or $20 Power Card sales; research reports no expiration and waived activation fees. Confirm campaign terms.'},{name:'Spirit Nights',method:'events-activities',finance:'Approximately 20% on qualifying food, non-alcoholic drinks and game play; local event approval required.'}],
  wc_036:[{name:'Spirit Nights',method:'events-activities',finance:'20% of qualifying Spirit Night proceeds, subject to local park participation and approval.'},{name:'Charitable Pass Donations',method:'in-kind-resource-fundraising',ink:true,finance:'In-kind passes by approved donation request; no cash give-back rate.'}],
  wc_037:[{name:'Spirit Nights',method:'events-activities',finance:'15% of qualifying Monday–Friday purchases excluding alcohol; booking approval required.'},{name:'Arcade Game Card Fundraising',method:'product-sales',finance:'$10 arcade game cards purchased at $5 for resale: 50% gross profit before organizer expenses. Research reports no expiration.'},{name:'Bowling Package Fundraising',method:'product-sales',finance:'Discounted two-hour bowling-package resale; current package price and proceeds require a quote.'}],
  wc_042:[{name:'Event-Day Giveback',method:'events-activities',finance:'Locally agreed percentage of shaved-ice sales; event ZIP must be assigned to an accepting operator.'},{name:'Pre-Paid Kona Cards',method:'product-sales',finance:'Pre-paid card fundraising terms and participating territory are set by the local operator.'}],
 };
 if(variants[c.id]) {
  programs.splice(0,programs.length,...variants[c.id].map((variant,index)=>{
   const copy=structuredClone(program); copy.id=`prog_${510000+key*10+index}`;copy.name=variant.name;copy.slug=slugify(variant.name);copy.method=variant.method;
   copy.summary=`${variant.name}. ${c.participating_location_restrictions}`;
   if(variant.finance)copy.economics={status:'known',arrangements:[{type:'other',value:{kind:'variable',description:variant.finance},basis:'Program-specific qualifying activity',conditions:[c.minimum_requirements],caveats:['Confirm current written terms and location availability.']}],notes:[]};
   if(variant.ink){copy.outcomes=['supplies'];copy.local_discovery.program_status='in-kind-only';copy.summary='Approved in-kind pass donations; not a cash fundraiser.';}
   return copy;
  }));
 }
 const data=providerSchema.parse({
 meta:{id:`prov_${500000+key}`,schema_version:2,created_at:'2026-11-28',created_by:'user_000001',modified_at:'2026-11-28',modified_by:'user_000001',deleted:false,deleted_at:null,deleted_by:null,deletion_reason:null},
 identity:{name:c.business_name,slug,legal_name:null,aliases:[],website:c.official_source_url,fundraising_url:c.application_url?.startsWith('https:')?c.application_url:c.official_source_url,logo:null},
 classification:{methods:[...new Set(programs.map(p=>p.method))],products_services:[],organizations:groups,outcomes:[...new Set(programs.flatMap(p=>p.outcomes))]},programs,
 geography:{scope:[geoRegional?'us-regional':'us-nationwide'],countries:['US'],states:geoRegional?['NC']:[],regions:[],notes:`${c.geographic_availability}. Research reports Wake County presence; this does not certify all stores participate.`},
 content:{summary:program.summary,how_it_works:`Request the provider's approval using its application or local contact process. ${c.scheduling_restrictions}`,best_for:[],considerations:[c.participating_location_restrictions,c.minimum_requirements,`Seasonal availability: ${c.seasonal_availability}`]},
 status:{lifecycle:'active',first_verified_at:date,last_verified_at:date,next_review_at:null,inactive_since:null,inactive_reason:null},
 verification:{level:'partially-verified',review_status:'current',completeness:'standard',first_researched_at:date,reviewed_by:'Wake County supplied research',verified_by:null,sources:[sourceFor(c,sourceId)]},
 provenance:{discovered_via:['editorial-research'],intake_origins:['internal-research'],legacy:{listed:false,name:null,url:null}},
 commercial_research:{affiliate_status:'unknown',affiliate_program_url:null,affiliate_network:null,commission_structure:null,cookie_duration_days:null,eligibility_requirements:null,checked_at:null,approved_destination_url:null,internal_notes:'No referral eligibility or commercial relationship established by this import.'},affiliation:{type:'none',disclosure_required:false},editorial:{featured:false}
 });
 const correction=corrections[slug];
 if(correction){
  data.identity.website=correction.website;data.identity.fundraising_url=correction.booking_url;
  data.verification.sources[0].status='needs-recheck';data.verification.sources.push({id:correction.source_id,type:'official-program-page',url:correction.source_url,title:correction.source_title,checked_at:'2026-11-28',status:'current',supports:[{path:'programs',status:'current',notes:correction.note}],notes:correction.note});
  for(const program of data.programs){program.url=correction.booking_url;program.local_discovery!.booking_url=correction.booking_url;program.local_discovery!.source_ids=[correction.source_id];}
  if(correction.review_status){data.verification.review_status=correction.review_status;data.content.considerations.push(correction.note);data.programs[0].local_discovery!.participation_notes+=' '+correction.note;}
 }
 additions.push(data);ledger.push({research_id:c.id,business:c.business_name,provider_slug:slug,program_ids:programs.map(p=>p.id),disposition:'publish',classification:program.local_discovery.program_status,reason:'Supplied official program research; incomplete and location-dependent fields remain qualified. No stores inferred.'});
}
const full=[...catalog.map(p=>patches.find(x=>x.old.identity.slug===p.identity.slug)?.updated??p),...additions];
const locations:any[]=[];
const seeds=JSON.parse(await readFile('src/data/local/locations-seed.json','utf8'));
const geocodes=JSON.parse(await readFile('src/data/local/geocoding-evidence.json','utf8'));
for(const seed of seeds){
 const provider=full.find(p=>p.identity.slug===seed.provider_slug);if(!provider)throw new Error(`Unresolved brand ${seed.provider_slug}`);
 const geo=geocodes.find((g:any)=>g.id===seed.id);const match=geo?.matches?.length===1?geo.matches[0]:null;
 const street = seed.address.replace(/ Suite.*/, '').replace(/^\d+\s+/, '').replace(/\s+(Rd|Blvd|Dr)$/i, '').toUpperCase();
 const coordinateMatch=match&&match.addressComponents.zip===seed.zip&&match.addressComponents.state===seed.state&&match.addressComponents.streetName===street;
 locations.push(locationSchema.parse({id:seed.id,kind:'storefront',provider_slug:seed.provider_slug,program_id:provider.programs[0].id,name:seed.name,address:seed.address,city:seed.city,state:seed.state,zip:seed.zip,market:'wake-county-nc',participation:seed.participation,verified_at:seed.id==='loc_skyzone_raleigh'?'2026-11-28':date,
 ...(coordinateMatch?{coordinates:{lat:match.coordinates.y,lng:match.coordinates.x,precision:'census-address-match',source_url:geo.source_url,checked_at:geo.checked_at}}:{}),booking_url:seed.booking_url,
 sources:[{url:seed.identity_url,title:'Business location source (see research ID)',checked_at:seed.checked_at??date,supports:['identity']},{url:seed.source_url,title:'Program participation research',checked_at:seed.checked_at??(seed.id==='loc_skyzone_raleigh'?'2026-11-28':date),supports:seed.participation==='confirmed'?['participation','terms','booking']:['booking']}],notes:`${seed.notes} Research ${seed.research_id}.${match&&!coordinateMatch?' Census matched a different street name; no distance coordinate is published.':''}`,
 ...(seed.override_percent?{local_terms_override:{economics:{status:'known',arrangements:[{type:'proceeds',value:{kind:'percentage',percent:seed.override_percent},basis:'Raleigh qualifying ticket sales',conditions:['Approved Spirit Night'],caveats:['This Raleigh rate does not apply to Apex.']}],notes:[]},scheduling:{booking:'required',days:['mon','tue','wed','thu'],time_blocks:[],notes:'During Raleigh Open Jump hours.'},notes:['Raleigh-specific terms only.']}}:{})}));
}
const kona=full.find(p=>p.identity.slug==='kona-ice')!;
for(const [id,name,url] of [['loc_kona_raleigh','Kona Ice of Raleigh','https://www.kona-ice.com/local-site/kona-ice-of-raleigh/'],['loc_kona_western_wake','Kona Ice of Western Wake','https://www.kona-ice.com/local-site/kona-ice-of-western-wake/']])locations.push(locationSchema.parse({id,kind:'territory',provider_slug:'kona-ice',program_id:kona.programs[0].id,name,market:'wake-county-nc',participation:'confirmed',verified_at:'2026-11-28',booking_url:url,notes:'Operator advertises fundraising; use its event-ZIP booking process. Exact territory ZIP boundaries are not published in the supplied evidence.',area:{type:'unresolved',zips:[],counties:[],notes:'No exclusive territory boundaries inferred from the name.'},sources:[{url,title:'Official operator fundraising page',checked_at:'2026-11-28',supports:['identity','participation','booking']}]}));
validateLocalReferences(full,locations);
if(process.argv.includes('--write')){
 for(const p of additions){const path=`src/content/providers/${p.identity.slug}.yaml`;try{await access(path);throw new Error(`Refuse overwrite ${path}`);}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}}
 for(const p of additions)await writeFile(`src/content/providers/${p.identity.slug}.yaml`,dump(p,{lineWidth:-1,noRefs:true}),{flag:'wx'});
 for(const {old,updated,source}of patches){const path=`src/content/providers/${old.identity.slug}.yaml`;let raw=await readFile(path,'utf8');raw=raw.replace('    economics_mode:',dump({local_discovery:updated.programs[0].local_discovery},{lineWidth:-1}).trimEnd().split('\n').map(l=>'    '+l).join('\n')+'\n    economics_mode:');raw=raw.replace('\nprovenance:', '\n'+dump([source],{lineWidth:-1}).trimEnd().split('\n').map(l=>'    '+l).join('\n')+'\n\nprovenance:');providerSchema.parse(load(raw));await writeFile(path,raw);}
 for(const [slug,records]of Map.groupBy(locations,l=>l.provider_slug))await writeFile(`src/content/locations/${slug}.json`,JSON.stringify({provider_slug:slug,locations:records},null,2)+'\n',{flag:'wx'});
 await writeFile('docs/local-fundraising-import.json',JSON.stringify({date:'2026-11-28',research_candidates:inventory.candidates.length,metadata_count:inventory.metadata.total_candidates,new_providers:additions.length,reused_providers:patches.length,locations:locations.length,candidates:ledger},null,2)+'\n');
}
console.log(JSON.stringify({new_providers:additions.length,reused:patches.length,programs:additions.reduce((n,p)=>n+p.programs.length,0),locations:locations.length,dispositions:ledger.map(l=>[l.research_id,l.disposition])}));
