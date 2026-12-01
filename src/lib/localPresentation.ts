import type { LocalChoice } from './localCards.ts';
import type { LocalTerm } from './localMatching.ts';
import { dateWindowStatus } from './dateWindow.ts';
export function programLabel(name:string,business:string) {
  const words=name.split(/\s+/),brand=business.split(/\s+/);let shared=0;
  while(shared<Math.min(words.length,brand.length)&&words[shared].toLowerCase()===brand[shared].toLowerCase())shared++;
  return shared<words.length?words.slice(shared).join(' '):name;
}
export function termHeadline(term:LocalTerm) {
  const value=term.amount??term.value;
  if(term.type!=='other')return value;
  const sentence=value.split(/(?<=[.!?])\s+(?=[A-Z])/)[0];
  // Keep material uncertainty visible; complete conditions always remain in the disclosure.
  return /no fixed|requires? a quote|unknown|not established/i.test(sentence)?sentence:sentence.split(';')[0];
}
export function locationOption(choice:LocalChoice) {
  const location=choice.location!;
  const label=location.kind==='storefront'
    ? `${location.city} · ${location.address.replace(/^\d+[A-Za-z-]*\s+/, '')}`
    : location.name.replace(new RegExp(`^${choice.program.providerName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\s*(?:of\\s+)?`,'i'),'').trim() || location.name;
  return { value:location.id,label,distance:choice.distance!==undefined?`${choice.distance.toFixed(1)} mi`:undefined,warning:choice.section==='dependent'?'Participation unconfirmed':undefined };
}
export const financialLabel = (term:LocalTerm) => ({
  'upfront-cost':'Cost to get started','platform-fee':'Platform cost','processing-fee':'Payment processing','transaction-fee':'Transaction cost',
  'restaurant-give-back':'Of qualifying sales',proceeds:'Of proceeds retained','revenue-share':'Share of funds raised','fixed-payout':'Your group receives',
  'product-sale-profit':'Profit on sales','product-sale-margin':'Product margin','minimum-payout':'Minimum payout','minimum-order':'Minimum purchase',
  'minimum-sales':'Sales needed to qualify',other:'How it works',
} as Record<string,string>)[term.type??''] ?? term.label;
export function benefitLabel(term:LocalTerm) {
  if(term.type==='proceeds'&&/donations?/i.test(term.basis??''))return 'Of qualifying donations';
  if(term.type==='proceeds'&&/ticket sales/i.test(term.basis??''))return 'Of qualifying ticket sales';
  if(term.type==='proceeds'&&/\bsales\b/i.test(term.basis??''))return 'Of qualifying sales';
  return financialLabel(term);
}
export function headlineTerms(terms:LocalTerm[], today=new Date().toISOString().slice(0,10)) {
  const undated=terms.filter(term=>!term.effectiveWindow);
  const rank=(term:LocalTerm)=>['restaurant-give-back','proceeds','revenue-share','product-sale-profit','product-sale-margin','fixed-payout','other'].includes(term.type??'')?0:['minimum-sales','minimum-order'].includes(term.type??'')?1:2;
  return [...undated.sort((a,b)=>rank(a)-rank(b)).slice(0,2),...terms.filter(term=>term.effectiveWindow&&dateWindowStatus(term.effectiveWindow,today)!=='expired')];
}
export function termDateLabel(term:LocalTerm) {
  const window=term.effectiveWindow;if(!window)return '';
  const format=(value?:string|null)=>value?new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(`${value.slice(0,10)}T12:00:00Z`)):'';
  return [format(window.start_date),format(window.end_date)].filter(Boolean).join(' – ');
}
export function participationLabel(choice:LocalChoice) {
  if(choice.section==='national')return 'Online or nationwide · eligibility applies';
  if(choice.section==='inKind')return 'In-kind support · not cash fundraising';
  if(choice.section==='dependent')return choice.location?.kind==='territory'?'Service area needs confirmation':'Participation needs confirmation';
  return choice.location?.participation_basis==='card-redemption'?'Confirmed shopping/redemption location':choice.location?.participation_basis==='booking-directory'?'Listed for fundraiser requests · approval required':'Fundraising offered here · approval required';
}
