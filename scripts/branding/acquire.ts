/** Publish only reviewed acquisition manifests. Discovery never writes the canonical catalog. */
import {readFile,writeFile,mkdir,readdir,unlink} from 'node:fs/promises';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {optimizeOfficialAsset} from './assets.ts';
import {brandSchema} from '../../src/data/brandSchema.ts';
import {validateBrands} from './catalog.ts';
import {readCatalog} from '../local-fundraising/intake.ts';
const args=process.argv.slice(2),manifestPath=args.find(arg=>!arg.startsWith('--'));
if(!manifestPath||args.some(arg=>arg.startsWith('--')&&!['--write','--partial','--update'].includes(arg)))throw new Error('Usage: node scripts/branding/acquire.ts reviewed-manifest.json [--write] [--partial (dry run only)] [--update (reviewed incremental update)]');
if(args.includes('--write')&&args.includes('--partial'))throw new Error('Publication requires a complete inventory manifest');
const input=JSON.parse(await readFile(manifestPath,'utf8'));
const manifest=Array.isArray(input)?input:input.brands;
const runDate=Array.isArray(input)?new Date().toISOString().slice(0,10):input.acquired_at;
const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));
if(new Set(manifest.map((row:any)=>row.id)).size!==manifest.length)throw new Error('Duplicate acquisition rows');
if(!args.includes('--partial')&&!args.includes('--update')&&(manifest.length!==catalog.length||catalog.some((brand:any)=>!manifest.some((row:any)=>row.id===brand.id))))throw new Error('Manifest must account for every canonical brand');
const next=structuredClone(catalog),files=new Map<string,Buffer>(),ledger:any[]=[],errors:any[]=[];
for(const row of manifest){
  const date=row.acquired_at??runDate;
  const brand=next.find((brand:any)=>brand.id===row.id);if(!brand)throw new Error(`Unknown brand ${row.id}`);
  const restrictions=(Array.isArray(row.explicit_restrictions)?row.explicit_restrictions:row.explicit_restrictions?[row.explicit_restrictions]:[]);
  const restricted=restrictions.some((item:any)=>item.kind!=='identity-currency');
  try{
    if(!row.official_page||!/^https?:\/\//.test(row.official_page))throw new Error('Official website visit/provenance required');
    const record:any={brand_id:brand.id,name:brand.name,official_page:row.official_page,source_url:row.source_url??null,acquired_at:date,status:row.status,notes:row.notes??'',restrictions,attempts:row.attempts??[]};
    if(row.original_path){
      if(row.reviewed!==true)throw new Error('Candidate must be explicitly reviewed before ingestion');
      if(!/^https?:\/\//.test(row.source_url??''))throw new Error('Original official asset source URL required');
      const ownerDirected=row.publication_decision?.basis==='owner-directed-editorial-identification'&&row.publication_decision?.notes;
      const original=await readFile(row.original_path),asset=await optimizeOfficialAsset(original),review=row.status==='review-needed'||(restrictions.length>0&&!ownerDirected);
      const path=review?`brand-review-assets/${brand.id}/primary.${asset.extension}`:`public/brands/${brand.id}/primary.${asset.extension}`;
      files.set(path,asset.bytes);
      const source={url:row.source_url,checked_at:runDate,notes:row.notes||'Authentic logo acquired from the official business website; source artwork retained without redrawing.'};
      const metadata={path:path.replace(/^public/,''),width:asset.width,height:asset.height,sha256:createHash('sha256').update(asset.bytes).digest('hex'),surface:row.suggested_surface??'light',source,acquired_at:date,original_sha256:createHash('sha256').update(original).digest('hex'),optimization:{method:asset.method,original_bytes:original.length,output_bytes:asset.bytes.length}};
      Object.assign(record,{status:review?'review-needed':'integrated',asset:metadata});
      if(ownerDirected)record.publication_decision=row.publication_decision;
      if(row.source_selector)record.source_selector=row.source_selector;
      if(row.raw_original_path){const raw=await readFile(row.raw_original_path);record.extraction={raw_sha256:createHash('sha256').update(raw).digest('hex'),raw_bytes:raw.length,crop:row.crop??null,presentation_styles_materialized:row.presentation_styles_materialized??false};}
      if(row.usage_notes_url)record.usage_notes_url=row.usage_notes_url;
      if(!review){
        brand.variants.primary=metadata;
        const media=brand.usage.status==='editorial-media';
        const basis=[...(media?brand.usage.basis:[]),{url:row.official_page,checked_at:runDate,notes:'Public official business logo acquired for independent editorial identification. No media kit or affirmative permission required; no express license asserted beyond documented source guidance.'}];
        if(ownerDirected)basis.push({url:row.official_page,checked_at:runDate,notes:row.publication_decision.notes});
        brand.usage={status:media?'editorial-media':'editorial-identification',basis:[...new Map(basis.map(item=>[JSON.stringify(item),item])).values()],restrictions:restrictions.length?restrictions.map((item:any)=>`${item.url}: ${item.notes??item.text}`).join('\n'):media?brand.usage.restrictions:'Preserve the official proportions, colors and identity. Independent business identification only; no affiliation or endorsement implied. Any identified source-specific restriction is recorded in the acquisition ledger.'};
      }else{
        brand.variants={};brand.usage={status:restricted?'restricted':'pending',basis:restrictions.filter((r:any)=>r.url).map((r:any)=>({url:r.url,checked_at:date,notes:r.notes??r.text??'Explicit source restriction requires owner review.'})),restrictions:row.notes||'Asset acquired privately; owner review required before visitor-page use.'};
      }
    }else{
      if(row.status!=='unavailable')throw new Error('No original asset supplied');
      record.status='unavailable';
    }
    brandSchema.parse(brand);ledger.push(record);
  }catch(error){errors.push({brand_id:row.id,error:(error as Error).message});}
}
if(!errors.length)try{await validateBrands(next,await readCatalog(),path=>files.get('public'+path)??readFile('public'+path));}catch(error){errors.push({brand_id:'catalog',error:(error as Error).message});}
let outputLedger=ledger,completedAt=runDate;
if(args.includes('--update')&&!errors.length){
  const previous=JSON.parse(await readFile('docs/provider-logo-acquisition.json','utf8'));completedAt=previous.completed_at;
  outputLedger=next.map((brand:any)=>ledger.find(row=>row.brand_id===brand.id)??previous.brands.find((row:any)=>row.brand_id===brand.id));
  if(outputLedger.some(row=>!row))throw new Error('Incremental update leaves a canonical brand unaccounted for; run a full acquisition manifest');
}
if(errors.length){console.log(JSON.stringify({result:'needs-attention',processed:ledger.length,errors},null,2));process.exitCode=1;}
else if(args.includes('--write')){
  for(const [path,bytes]of files){await mkdir(dirname(path),{recursive:true});await writeFile(path,bytes);}
  const used=new Set(next.flatMap((b:any)=>Object.values(b.variants).map((a:any)=>'public'+a.path)));
  const reviewUsed=new Set(outputLedger.filter(row=>row.asset&&!row.asset.path.startsWith('/')).map(row=>row.asset.path));
  // Only managed canonical asset directories are pruned; acquisition originals remain outside them.
  for(const brand of next)for(const [dir,registered]of [[`public/brands/${brand.id}`,used],[`brand-review-assets/${brand.id}`,reviewUsed]] as const){let entries:string[]=[];try{entries=await readdir(dir);}catch{}for(const entry of entries){const path=`${dir}/${entry}`;if(!registered.has(path))await unlink(path);}}
  await writeFile('src/data/branding/catalog.json',JSON.stringify(next,null,2)+'\n');
  await writeFile('docs/provider-logo-acquisition.json',JSON.stringify({completed_at:completedAt,updated_at:runDate,brands:outputLedger},null,2)+'\n');
  console.log(JSON.stringify({result:'published-to-checkout',total:ledger.length,integrated:ledger.filter(r=>r.status==='integrated').length,reviewNeeded:ledger.filter(r=>r.status==='review-needed').length,unavailable:ledger.filter(r=>r.status==='unavailable').length,bytes:[...files.values()].reduce((sum,b)=>sum+b.length,0)},null,2));
}else console.log(JSON.stringify({result:'validated-dry-run',total:ledger.length,integrated:ledger.filter(r=>r.status==='integrated').length,reviewNeeded:ledger.filter(r=>r.status==='review-needed').length,assets:[...files.keys()]},null,2));
