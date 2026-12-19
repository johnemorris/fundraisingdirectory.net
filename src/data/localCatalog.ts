import { getCollection } from 'astro:content';
import { brandsById } from './branding.ts';
import { validateLocalReferences } from './localRecords.ts';
import type { LocalIndex } from '../lib/localMatching.ts';
import { resolveProgramEconomics, type CanonicalProgram } from './providerSchema.ts';
import { formatEconomicValue, formatEconomicArrangement, formatLegalStatus, formatAgeRange, formatGradeRange } from './providerPresentation.ts';
const financialRow = (term: Parameters<typeof formatEconomicArrangement>[0]) => ({...formatEconomicArrangement(term),type:term.type,amount:formatEconomicValue(term.value)});
const eligibility = (r: CanonicalProgram['requirements']) => r.status !== 'known' ? ['Eligibility details are not established; check with the provider.'] : [
  r.editorial_summary, ...r.legal_status.map(formatLegalStatus), formatAgeRange(r.age_range), formatGradeRange(r.grade_range),
  ...r.participation_requirements, ...r.other_restrictions,
  r.minimum_group_size ? `Minimum group size: ${r.minimum_group_size}` : null,
  r.minimum_order ? 'Minimum order: see program requirements in the profile.' : null,
  r.minimum_sales ? 'Minimum sales: see program requirements in the profile.' : null,
].filter((value): value is string => Boolean(value));
export async function getLocalIndex(): Promise<LocalIndex> {
  const providers=(await getCollection('providers')).map(p=>p.data).filter(p=>!p.meta.deleted&&p.status.lifecycle==='active');
  const files=await getCollection('locations');
  const locations=files.flatMap(file=>file.data.locations);
  if(files.some(file=>file.data.locations.some(l=>l.provider_slug!==file.data.provider_slug))) throw new Error('Location file brand mismatch');
  validateLocalReferences(providers,locations);
  const programs=providers.flatMap(provider=>provider.programs.flatMap(program=>{
    if((program.lifecycle ?? 'active') !== 'active' || program.local_discovery?.program_status==='unverified')return [];
    const national=program.local_discovery?.reach==='national-online' || (!program.local_discovery && !program.geographic_restriction?.location_participation_required && provider.geography.scope.includes('us-nationwide') && program.channels.includes('online') && ['direct-donations','crowdfunding','peer-to-peer','grant-seeking'].includes(program.method));
    if(!national&&!program.local_discovery) return [];
    const economics=resolveProgramEconomics(provider,program,{includeExpired:true});
    const terms=economics?.status==='known'?economics.arrangements.map(financialRow):[];
    const localLocations=locations.filter(l=>l.provider_slug===provider.identity.slug && l.program_id===program.id);
    const locationTerms=Object.fromEntries(localLocations.filter(l=>l.local_terms_override?.economics).map(l=>[l.id,l.local_terms_override!.economics!.arrangements.map(financialRow)]));
    const locationEligibility=Object.fromEntries(localLocations.filter(l=>l.local_terms_override?.requirements).map(l=>[l.id,eligibility(l.local_terms_override!.requirements!)]));
    return [{category:brandsById.get(provider.identity.brand_id??'')?.category??'fundraising',terms,eligibility:eligibility(program.requirements),locationTerms,locationEligibility,key:`${provider.identity.slug}:${program.id}`,providerSlug:provider.identity.slug,providerName:provider.identity.name,programId:program.id,name:program.name,href:`/providers/${provider.identity.slug}/`,summary:program.summary,verified:provider.status.last_verified_at,local:program.local_discovery,national,states:provider.geography.states,reviewStatus:provider.verification.review_status}];
  })).sort((a,b)=>a.providerName.localeCompare(b.providerName)||a.name.localeCompare(b.name));
  return {programs,locations};
}
