/** Editorial backlog snapshot; generating it never changes source verification dates. */
import { readFile, writeFile } from 'node:fs/promises';
const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));
let acquisitions:any[]=[];try{acquisitions=JSON.parse(await readFile('docs/provider-logo-acquisition.json','utf8')).brands;}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
const report={
  generated_at:new Date().toISOString(),
  note:'Unresolved assets are editorial tasks, not assertions that logo use is prohibited. Explicit restrictions remain separate from undelivered/unreviewed assets.',
  usage_reviews:acquisitions.filter((record:any)=>record.restrictions?.some((restriction:any)=>restriction.kind!=='identity-currency')).map((record:any)=>({brand_id:record.brand_id,name:record.name,acquisition_status:record.status,publication_decision:record.publication_decision,restrictions:record.restrictions})),
  unresolved:catalog.filter((brand:any)=>!Object.keys(brand.variants).length).map((brand:any)=>{
    const acquisition=acquisitions.find(record=>record.brand_id===brand.id);
    return {
    brand_id:brand.id,name:brand.name,category:brand.category,status:brand.usage.status,
    acquisition_status:acquisition?.status??'not-acquired',
    next_action:brand.usage.status==='restricted'?'Review the recorded explicit restriction with the owner; retain the acquired review asset and category icon until resolved.':acquisition?.restrictions.some((restriction:any)=>restriction.kind==='identity-currency')?'Confirm the current official identity before promoting the acquired mark; this is not a licensing prohibition.':'Locate an authentic official asset and review any actual usage restrictions; missing published guidelines alone do not prohibit editorial identification.',
    existing_review:brand.usage.basis,
  };}),
};
if(process.argv.includes('--write'))await writeFile('docs/provider-branding-unresolved.json',JSON.stringify(report,null,2)+'\n');
else console.log(JSON.stringify(report,null,2));
