import { LOCAL_MARKETS } from '../data/localMarkets.ts';
import type { LocalLocation } from '../data/localRecords.ts';
import type { LocalDiscovery } from '../data/localMetadata.ts';
export type ZipPoint = [number, number, string[]];
export interface LocalProgram {
  category?: import('../data/businessCategories.ts').BusinessCategory;
  key: string; providerSlug: string; providerName: string; programId: string; name: string; href: string;
  summary: string; verified: string; local?: LocalDiscovery; national: boolean; states: string[];
  reviewStatus?: string;
  terms?: LocalTerm[]; eligibility?: string[];
  locationTerms?: Record<string, LocalTerm[]>; locationEligibility?: Record<string, string[]>;
}
export interface LocalTerm { label: string; value: string; type?:string; amount?:string; basis?: string | null; conditions: string[]; caveats: string[]; effectiveWindow?: {start_date?: string | null; end_date?: string | null} | null }
export interface LocalIndex { programs: LocalProgram[]; locations: LocalLocation[] }
export interface LocalResult { program: LocalProgram; location?: LocalLocation; distance?: number; reason: string; season: string }
export const RADIUS_OPTIONS = [5, 10, 25, 50] as const;
export function parseLocalQuery(params: URLSearchParams) {
  const zip = (params.get('zip') ?? '').trim(); const radius = Number(params.get('radius') ?? '10');
  if (!/^\d{5}$/.test(zip)) throw new Error('Enter a five-digit US ZIP code.');
  if (!(RADIUS_OPTIONS as readonly number[]).includes(radius)) throw new Error('Choose a radius of 5, 10, 25 or 50 miles.');
  return {zip, radius};
}
export function haversineMiles(a: [number, number], b: [number, number]) {
  const rad = (n: number) => n * Math.PI / 180;
  const dlat = rad(b[0]-a[0]), dlng = rad(b[1]-a[1]);
  const h = Math.sin(dlat/2)**2 + Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dlng/2)**2;
  return 3958.7613 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
export function seasonalStatus(season: LocalDiscovery['seasonal'], date: string) {
  if (!season) return '';
  const today = date.slice(5,10);
  const active = season.start <= season.end ? today >= season.start && today <= season.end : today >= season.start || today <= season.end;
  return active ? 'Within published seasonal dates; confirm participation.' : 'Outside published seasonal dates; plan ahead and verify availability.';
}
const stateFips: Record<string,string> = {NC:'37',SC:'45',VA:'51',MD:'24',DE:'10',DC:'11',FL:'12',GA:'13',AL:'01',TN:'47',KY:'21'};
export function matchLocal(index: LocalIndex, zip: string, radius: number, point: ZipPoint | null, today = new Date().toISOString().slice(0,10)) {
  const nearby: LocalResult[] = [], dependent: LocalResult[] = [], national: LocalResult[] = [], inKind: LocalResult[] = [];
  const covered = Boolean(point && LOCAL_MARKETS.some(m => point[2].includes(m.fips)));
  const us = point ? !point[2].some(county => county.startsWith('72')) : true;
  for(const program of index.programs) {
    if(program.local?.program_status === 'unverified') continue;
    const season = seasonalStatus(program.local?.seasonal, today);
    if(program.national) { if(us) national.push({program,reason:'National/online program; eligibility and geographic exclusions still apply.',season}); continue; }
    if(!program.local) continue;
    const regionApplies = program.local.reach === 'national-network' ? us : covered || Boolean(point && program.states.some(state => point[2].some(county => county.startsWith(stateFips[state] ?? '!'))));
    if(program.local.program_status==='in-kind-only') {
      if(regionApplies) inKind.push({program,reason:'In-kind support, not a cash give-back fundraiser.',season});
      continue;
    }
    // Location evidence can match across a state/market boundary. Brand footprint
    // metadata only controls generic booking suggestions, not sourced locations.
    let hasLocationMatch = false;
    for(const location of index.locations.filter(l => l.provider_slug===program.providerSlug && (l.program_id===program.programId || l.additional_program_ids?.includes(program.programId)))) {
      if(['closed','not-participating','unverified'].includes(location.participation)) continue;
      if(location.kind==='storefront') {
        if(!point||!location.coordinates) continue;
        const distance=haversineMiles([point[0],point[1]],[location.coordinates.lat,location.coordinates.lng]);
        if(distance>radius) continue;
        const confirmedReason=location.participation_basis==='booking-directory'?'Listed in the provider’s fundraising request directory; event approval is still required.':location.participation_basis==='card-redemption'?'Local shopping/redemption location for the published program; group enrollment and program conditions still apply.':'This location advertises fundraising; date and event approval are still required.';
        const result={program,location,distance,season,reason:location.participation==='confirmed'?confirmedReason:'Nearby address; fundraising participation and local terms need confirmation.'};
        hasLocationMatch=true;
        if(location.participation==='confirmed') nearby.push(result); else dependent.push(result);
      } else {
        const matches=(location.area.type==='zip-list'&&location.area.zips.includes(zip)) || Boolean(point && location.area.type==='county-list'&&point[2].length>0&&point[2].every(c=>location.area.counties.includes(c)));
        if(matches && location.participation==='confirmed') {nearby.push({program,location,season,reason:'Published service territory matches this ZIP area; confirm event acceptance.'});hasLocationMatch=true;}
        else if(point && LOCAL_MARKETS.some(m=>m.name.toLowerCase().replace(' county','-county-nc')===location.market && point[2].includes(m.fips)) && location.area.type==='unresolved') {dependent.push({program,location,season,reason:'Confirmed mobile operator; exact event-ZIP assignment is not verified. No distance or coverage boundary is inferred.'});hasLocationMatch=true;}
      }
    }
    if(regionApplies && !hasLocationMatch) dependent.push({program,season,reason:program.local.participation_notes});
  }
  nearby.sort((a,b)=>(a.distance??Infinity)-(b.distance??Infinity)||a.program.providerName.localeCompare(b.program.providerName));
  dependent.sort((a,b)=>(a.location?0:1)-(b.location?0:1)||(a.distance??Infinity)-(b.distance??Infinity)||a.program.providerName.localeCompare(b.program.providerName));
  return {nearby, dependent, national, inKind, covered};
}
