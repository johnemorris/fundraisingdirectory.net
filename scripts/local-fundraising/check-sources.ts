import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {readCatalog, readLocations} from './intake.ts';
export function normalizeSourceText(html:string){return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();}
export async function inspectSource(source:{url:string;checked_at:string}, baseline:Record<string,string>, fetcher:typeof fetch=fetch, today=new Date().toISOString().slice(0,10), staleDays=90){
 const stale=(Date.parse(today)-Date.parse(source.checked_at))/86400000>staleDays;
 try{
  const response=await fetcher(source.url,{signal:AbortSignal.timeout(10000),headers:{'User-Agent':'FundraisingDirectory-SourceReview/1.0'}});
  if([401,403,429].includes(response.status))return{url:source.url,status:'uncheckable',http_status:response.status,stale,note:'Access/rate limit; requires human review, not evidence of closure.'};
  if(!response.ok)return{url:source.url,status:'broken',http_status:response.status,stale};
  const reader=response.body?.getReader();let size=0,html='';const decoder=new TextDecoder();const chunks:Uint8Array[]=[];
  if(reader){while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>1048576){await reader.cancel();throw new Error('Source exceeds 1 MiB review limit');}chunks.push(value);html+=decoder.decode(value,{stream:true});}html+=decoder.decode();}
  const documentBytes=(response.headers.get('content-type')??'').includes('application/pdf')?Buffer.concat(chunks):null;const text=normalizeSourceText(html);if(!documentBytes&&text.length<80)return{url:source.url,status:'uncheckable',http_status:response.status,stale,note:'Empty, script-only or insufficient public content.'};
  const hash=createHash('sha256').update(documentBytes??text).digest('hex');
  return{url:source.url,status:!baseline[source.url]?'unbaselined':baseline[source.url]===hash?'unchanged':'changed',hash,http_status:response.status,stale};
 }catch(error){return{url:source.url,status:'uncheckable',stale,note:error instanceof Error?error.message:'Network error'};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const providers=await readCatalog(),locations=await readLocations();
 const sourceMap=new Map<string,{url:string;checked_at:string}>();
 for(const p of providers.filter(p=>p.programs.some(g=>g.local_discovery)))for(const source of p.verification.sources)if(source.url.startsWith('https://'))sourceMap.set(source.url,{url:source.url,checked_at:source.checked_at.slice(0,10)});
 for(const p of providers)for(const program of p.programs)if(program.local_discovery?.booking_url.startsWith('https://'))sourceMap.set(program.local_discovery.booking_url,{url:program.local_discovery.booking_url,checked_at:p.status.last_verified_at.slice(0,10)});
 for(const l of locations)for(const s of l.sources)sourceMap.set(s.url,{url:s.url,checked_at:s.checked_at});
 let baseline:Record<string,string>={};try{baseline=JSON.parse(await readFile('src/data/local/source-baselines.json','utf8'));}catch{}
 const pending=[...sourceMap.values()];const results:Awaited<ReturnType<typeof inspectSource>>[]=[];
 await Promise.all(Array.from({length:4},async()=>{while(pending.length){const source=pending.shift()!;results.push(await inspectSource(source,baseline));}}));
 results.sort((a,b)=>a.url.localeCompare(b.url));
 const report={checked_at:new Date().toISOString(),note:'Machine observation only. No provider, location, source verification date or factual status is changed. Changes require editorial review. Hashes can change because of site chrome; blocked pages are not closures.',results};
 const at=process.argv.indexOf('--output');const output=at>=0?process.argv[at+1]:'/private/tmp/frd-local-source-check.json';await writeFile(output,JSON.stringify(report,null,2)+'\n');
 if(process.argv.includes('--accept-baseline')){for(const row of results)if('hash'in row&&row.hash)baseline[row.url]=row.hash;await writeFile('src/data/local/source-baselines.json',JSON.stringify(baseline,null,2)+'\n');}
 console.log(`Observed ${results.length} sources. ${results.filter(r=>r.stale||['changed','broken','uncheckable'].includes(r.status)).length} flagged for editorial review. Report: ${output}. No factual verification dates changed.`);
}
