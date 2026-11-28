import { getCollection } from 'astro:content';
import { validateLocalReferences } from './localRecords.ts';
import type { LocalIndex } from '../lib/localMatching.ts';
export async function getLocalIndex(): Promise<LocalIndex> {
  const providers=(await getCollection('providers')).map(p=>p.data).filter(p=>!p.meta.deleted&&p.status.lifecycle==='active');
  const files=await getCollection('locations');
  const locations=files.flatMap(file=>file.data.locations);
  if(files.some(file=>file.data.locations.some(l=>l.provider_slug!==file.data.provider_slug))) throw new Error('Location file brand mismatch');
  validateLocalReferences(providers,locations);
  const programs=providers.flatMap(provider=>provider.programs.flatMap(program=>{
    if(program.local_discovery?.program_status==='unverified')return [];
    const national=program.local_discovery?.reach==='national-online' || (!program.local_discovery && !program.geographic_restriction?.location_participation_required && provider.geography.scope.includes('us-nationwide') && program.channels.includes('online') && ['direct-donations','crowdfunding','peer-to-peer','grant-seeking'].includes(program.method));
    if(!national&&!program.local_discovery) return [];
    return [{key:`${provider.identity.slug}:${program.id}`,providerSlug:provider.identity.slug,providerName:provider.identity.name,programId:program.id,name:program.name,href:`/providers/${provider.identity.slug}/`,summary:program.summary,verified:provider.status.last_verified_at,local:program.local_discovery,national,states:provider.geography.states,reviewStatus:provider.verification.review_status}];
  })).sort((a,b)=>a.providerName.localeCompare(b.providerName)||a.name.localeCompare(b.name));
  return {programs,locations};
}
