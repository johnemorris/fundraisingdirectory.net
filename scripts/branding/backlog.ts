/** Editorial backlog snapshot; generating it never changes source verification dates. */
import { readFile, writeFile } from 'node:fs/promises';
const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));
const report={
  generated_at:new Date().toISOString(),
  note:'Unresolved assets are editorial tasks, not assertions that logo use is prohibited. Explicit restrictions remain separate from undelivered/unreviewed assets.',
  unresolved:catalog.filter((brand:any)=>!Object.keys(brand.variants).length).map((brand:any)=>({
    brand_id:brand.id,name:brand.name,category:brand.category,status:brand.usage.status,
    next_action:brand.usage.status==='restricted'?'Obtain the required authorization or retain the category icon.':'Locate an authentic official asset and review any actual usage restrictions; missing published guidelines alone do not prohibit editorial identification.',
    existing_review:brand.usage.basis,
  })),
};
if(process.argv.includes('--write'))await writeFile('docs/provider-branding-unresolved.json',JSON.stringify(report,null,2)+'\n');
else console.log(JSON.stringify(report,null,2));
