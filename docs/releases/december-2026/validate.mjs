/** Read-only reconciliation against the owner-specified production baseline. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {load} from 'js-yaml';
import {readCatalog,readLocations} from '../../../scripts/local-fundraising/intake.ts';
const baseline='4798765e667e79284cb183b29ffd64c051575d0e';
const old=path=>execFileSync('git',['show',`${baseline}:${path}`],{encoding:'utf8'});
const paths=execFileSync('git',['ls-tree','-r','--name-only',baseline,'src/content/providers','src/content/locations'],{encoding:'utf8'}).trim().split('\n');
const providers=await readCatalog(),locations=await readLocations();
const beforeProviders=paths.filter(p=>p.endsWith('.yaml')).map(p=>load(old(p)));
const beforeLocations=paths.filter(p=>p.endsWith('.json')).flatMap(p=>JSON.parse(old(p)).locations);
for(const p of beforeProviders){const now=providers.find(n=>n.meta.id===p.meta.id);assert.ok(now,p.identity.slug);assert.equal(now.identity.slug,p.identity.slug);assert.equal(now.identity.brand_id,p.identity.brand_id);assert.deepEqual(now.affiliation,p.affiliation);for(const program of p.programs)assert.ok(now.programs.some(n=>n.id===program.id));}
for(const l of beforeLocations)assert.deepEqual(locations.find(n=>n.id===l.id),l,`Existing record changed: ${l.id}`);
const ledger=JSON.parse(await readFile('docs/releases/december-2026/opportunity-ledger.json','utf8'));
const candidates=ledger.filter(r=>r.candidate_id),identities=ledger.filter(r=>r.business);
assert.equal(candidates.length,67);assert.equal(new Set(candidates.map(r=>r.candidate_id)).size,67);assert.equal(identities.length,33);
assert.equal(identities.filter(r=>r.identity_decision==='created').length,16);assert.equal(identities.filter(r=>r.identity_decision==='deferred').length,4);assert.equal(identities.filter(r=>r.identity_decision==='reused').length,13);
assert.equal(candidates.filter(r=>r.disposition==='import').length,56);assert.equal(candidates.filter(r=>r.disposition==='deferred').length,11);
for(const r of candidates)assert.equal(locations.some(l=>l.id==='loc_'+r.candidate_id),r.disposition==='import');
const batch=JSON.parse(await readFile('docs/releases/december-2026/local-batch.json','utf8'));assert.equal(batch.providers.length,16);assert.equal(batch.locations.length,56);
for(const p of providers)assert.equal(p.commercial_research.approved_destination_url,null);
const brands=JSON.parse(await readFile('src/data/branding/catalog.json','utf8')),oldBrands=JSON.parse(old('src/data/branding/catalog.json'));
for(const b of oldBrands)assert.deepEqual(brands.find(n=>n.id===b.id),b,`Existing branding changed: ${b.id}`);
const inventory=p=>({providers:p.length,programs:p.reduce((n,p)=>n+p.programs.length,0)});
console.log(JSON.stringify({result:'PASS',baseline,before:{...inventory(beforeProviders),locations:beforeLocations.length,brands:oldBrands.length},after:{...inventory(providers),locations:locations.length,brands:brands.length},decisions:{opportunities:67,imported:56,deferred:11,newIdentities:20,created:16,deferredIdentities:4,reused:13},preserved:{existingLocations:beforeLocations.length,providerIdentities:beforeProviders.length,brandRecords:oldBrands.length,allProgramIds:true,allAffiliations:true},checks:['No original location mutated or removed','Existing provider/program/brand identities retained','All 67 opportunities and 20 potential new identities reconciled','No affiliate destination activated']},null,2));
