import {readFile, readdir} from 'node:fs/promises';
import {readCatalog, readLocations} from './intake.ts';
import {validateLocalReferences} from '../../src/data/localRecords.ts';
const providers=await readCatalog(), locations=await readLocations();
validateLocalReferences(providers,locations);
const ledger=JSON.parse(await readFile('docs/local-fundraising-import.json','utf8'));
const research=JSON.parse(await readFile('docs/research/local-fundraising/wake-county-candidates.json','utf8'));
if(ledger.candidates.length!==research.candidates.length||new Set(ledger.candidates.map((c:any)=>c.research_id)).size!==research.candidates.length)throw new Error('Incomplete candidate disposition ledger');
for(const row of ledger.candidates.filter((r:any)=>r.disposition!=='deferred')){
 const provider=providers.find(p=>p.identity.slug===row.provider_slug);if(!provider)throw new Error(`Missing imported provider ${row.research_id}`);
 for(const id of row.program_ids)if(!provider.programs.some(p=>p.id===id))throw new Error(`Missing imported program ${id}`);
}
const ids=new Set(providers.map(p=>p.identity.slug));
if(ids.has('local')||ids.has('schools'))throw new Error('Provider slug collides with directory route');
const manifest=JSON.parse(await readFile('public/data/zcta/manifest.json','utf8'));
const chunks=(await readdir('public/data/zcta')).filter(f=>/^\d{3}\.json$/.test(f));let count=0;
for(const file of chunks){const chunk=JSON.parse(await readFile('public/data/zcta/'+file,'utf8'));for(const[zip,point]of Object.entries(chunk)as[string,[number,number,string[]]][]){if(!zip.startsWith(file.slice(0,3))||!Number.isFinite(point[0])||!Number.isFinite(point[1]))throw new Error('Corrupt ZIP chunk');count++;}}
if(count!==manifest.records||chunks.length!==manifest.chunks)throw new Error('Incomplete geographic dataset');
console.log(`Local validation passed: ${providers.length} canonical providers; ${locations.length} location/territory records; ${ledger.candidates.length} dispositions; ${count} ZCTAs in ${chunks.length} chunks.`);
