import { matchLocal, parseLocalQuery, type LocalIndex, type ZipPoint } from './localMatching';
import { groupLocalCards, localCardState, type LocalChoice, type LocalSection } from './localCards';
import { cloneBrandLogo } from './brandLogo';
import { localSearchParams } from '../data/localPilot';
import { dateWindowState, dateWindowStatus } from './dateWindow';

const element = <T extends keyof HTMLElementTagNameMap>(tag:T, text?:string, className?:string) => {
  const node=document.createElement(tag); if(text)node.textContent=text; if(className)node.className=className; return node;
};
export function initializeLocalSearch() {
  const form=document.querySelector<HTMLFormElement>('[data-local-form]')!;
  const status=document.querySelector<HTMLElement>('[data-local-status]')!;
  const zipInput=form.querySelector<HTMLInputElement>('[name=zip]')!;
  const radiusInput=form.querySelector<HTMLSelectElement>('[name=radius]')!;
  const index:LocalIndex=JSON.parse(document.querySelector('[data-local-index]')!.textContent!);
  const sections=['nearby','dependent','national','inKind'] as const;
  const lists=Object.fromEntries(sections.map(key=>[key,document.querySelector<HTMLElement>(`[data-local-results=${key}]`)!])) as Record<LocalSection,HTMLElement>;
  const nationalOptions=element('details');nationalOptions.open=true;
  nationalOptions.append(element('summary','Browse national and online programs'));
  lists.national.before(nationalOptions);nationalOptions.append(lists.national);
  let generation=0;
  function counts() {
    for(const key of sections){
      const count=lists[key].children.length;
      document.querySelector(`[data-local-count=${key}]`)!.textContent=count?`${count} ${count===1?'business':'businesses'}. Choose a program or location within each card; approval and eligibility still apply.`:'No matches in our current research. This is not evidence that no opportunities exist.';
    }
  }
  function render(results:ReturnType<typeof matchLocal>, zip:string) {
    sections.forEach(key=>lists[key].replaceChildren());
    for(const choices of groupLocalCards(results)) {
      const card=element('li',undefined,'local-card');card.dataset.localBrand=choices[0].program.providerSlug;
      const header=element('header',undefined,'local-card-header');header.append(cloneBrandLogo(choices[0].program.providerSlug));
      const heading=element('h4'), profile=element('a',choices[0].program.providerName);profile.href=choices[0].program.href;heading.append(profile);header.append(heading);card.append(header);
      const programKeys=[...new Set(choices.map(c=>c.program.key))];
      const programLabel=element('label','Fundraising program');
      const programSelect=element('select');programSelect.dataset.localProgram='';programSelect.setAttribute('aria-label',`Program for ${choices[0].program.providerName}`);
      for(const key of programKeys){const c=choices.find(c=>c.program.key===key)!;const o=element('option',c.program.name);o.value=key;programSelect.append(o);}
      if(programKeys.length>1){programLabel.append(programSelect);card.append(programLabel);}
      const body=element('div',undefined,'local-card-body');card.append(body);
      function select(choice:LocalChoice, focus?:'program'|'location') {
        const {program,location}=choice, state=localCardState(choice);
        programSelect.value=program.key;body.replaceChildren();card.dataset.localSection=choice.section;
        if(programKeys.length===1)body.append(element('p',program.name,'local-program-name'));
        const warning=element('p',choice.reason,choice.section==='dependent'?'local-warning':'local-participation');warning.dataset.localParticipation=state.status;body.append(warning);
        const address=element('div',undefined,'local-address');
        const locations=choices.filter(c=>c.program.key===program.key && c.location);
        let locationSelect:HTMLSelectElement|undefined;
        if(locations.length>1){
          const label=element('label','Location');locationSelect=element('select');locationSelect.dataset.localLocation='';locationSelect.setAttribute('aria-label',`Location for ${program.providerName}`);
          for(const c of locations){const o=element('option',`${c.location!.name}${c.distance!==undefined?` · approx. ${c.distance.toFixed(1)} mi`:''}${c.section==='dependent'?' · participation unconfirmed':''}`);o.value=c.location!.id;locationSelect.append(o);}
          locationSelect.value=location?.id??locations[0].location!.id;label.append(locationSelect);address.append(label);
          locationSelect.addEventListener('change',()=>select(locations.find(c=>c.location!.id===locationSelect!.value)!,'location'));
        }
        if(state.address){const a=element('a',state.address);a.href=state.mapsUrl!;a.dataset.localMaps='';address.append(a);}
        else if(location)address.append(element('p',location.name));
        if(state.distance!==undefined)address.append(element('p',`Approx. ${state.distance.toFixed(1)} mi from ZIP ${zip} area`,'local-distance'));
        body.append(address);
        const financial=element('div',undefined,'local-financial');financial.dataset.localTerms='';
        if(!state.terms.length)financial.append(element('p','Financial terms not established here. See the profile and confirm with the provider.'));
        const financialConditions=element('div');
        for(const term of state.terms){
          const row=element('div');const dated=dateWindowStatus(term.effectiveWindow,new Date().toISOString().slice(0,10));
          if(dated)row.dataset.datedStatus=dated;
          row.append(element('strong',`${term.label}: ${term.value}`));
          if(dated)row.append(element('p',dateWindowState(term.effectiveWindow,new Date().toISOString().slice(0,10))!,'local-warning'));
          const conditions=[term.basis,...term.conditions,...term.caveats].filter(Boolean).join(' · ');
          if(conditions)financialConditions.append(element('p',`${term.label}: ${conditions}`));
          financial.append(row);
        }
        body.append(financial);
        const details=element('details');details.append(element('summary','Eligibility, booking and sources'));
        if(financialConditions.children.length){financialConditions.prepend(element('strong','Financial conditions'));details.append(financialConditions);}
        const eligibility=element('div');eligibility.dataset.localEligibility='';state.eligibility.forEach(text=>eligibility.append(element('p',text)));details.append(eligibility);
        if(location)details.append(element('p',location.notes));else details.append(element('p',program.summary));
        location?.local_terms_override?.notes.forEach(note=>details.append(element('p',note)));
        if(state.scheduling){const schedule=state.scheduling;details.append(element('p',`Booking: ${schedule.booking}. ${schedule.notes} ${schedule.days.join(', ')} ${schedule.time_blocks.join('; ')}${schedule.lead_days!==undefined?` · ${schedule.lead_days} days lead time`:''}${schedule.frequency_limit?` · ${schedule.frequency_limit}`:''}`));}
        if(program.local)details.append(element('p',`Seasonal availability: ${program.local.seasonal_notes} ${choice.season}`));
        if(program.reviewStatus && program.reviewStatus!=='current')details.append(element('p','Research needs recheck; confirm current terms directly.'));
        if(location){const sources=element('p','Location evidence: ');location.sources.forEach((source,i)=>{if(i)sources.append(document.createTextNode(' · '));const a=element('a',source.title);a.href=source.url;sources.append(a);});details.append(sources);}
        const sourceProfile=element('a','Program terms and source history');sourceProfile.href=program.href;details.append(sourceProfile);body.append(details);
        const footer=element('footer',undefined,'local-card-footer');const checked=element('p',`Last checked ${state.checked}`,'local-checked');checked.dataset.localChecked='';
        const booking=element('a','Check availability →','button button-primary');booking.href=state.booking;booking.dataset.localBooking='';footer.append(checked,booking);body.append(footer);
        if(card.parentElement!==lists[choice.section])lists[choice.section].append(card);
        if(choice.section==='national'&&focus)nationalOptions.open=true;
        counts();if(focus==='location')locationSelect?.focus();if(focus==='program')programSelect.focus();
      }
      programSelect.addEventListener('change',()=>select(choices.find(c=>c.program.key===programSelect.value)!,'program'));
      select(choices[0]);
    }
    counts();nationalOptions.open=results.nearby.length===0;
  }
  async function search(params:URLSearchParams){
    const current=++generation;
    try{
      const {zip,radius}=parseLocalQuery(localSearchParams(params));status.textContent='Looking up ZIP-area data…';
      const response=await fetch(`/data/zcta/${zip.slice(0,3)}.json`);let point:ZipPoint|null=null;
      if(response.ok){const chunk=await response.json();point=chunk[zip]??null;}else if(response.status!==404)throw new Error('Geographic lookup is temporarily unavailable. Try again or browse the Wake County guide.');
      if(current!==generation)return;
      const results=matchLocal(index,zip,radius,point);render(results,zip);
      status.textContent=!point?`ZIP ${zip} is not represented in our Census reference. Some valid postal ZIPs have no ZIP area; check the code or try a neighboring ZIP. No distance is inferred. ${results.nearby.length?'Published ZIP-territory matches are shown, subject to operator approval.':'No confirmed local coverage is established in this inventory.'} National programs below still have eligibility restrictions.`:results.covered?`ZIP area ${zip} intersects Wake County, our pilot market. Showing research within ${radius} miles and separate programs requiring location confirmation. Coverage is incomplete.`:`ZIP area ${zip} is outside our populated Wake County market. ${results.nearby.length?'Some researched locations are within your chosen radius.':'We have no confirmed nearby matches in this inventory.'} National options and relevant brand booking portals are separate below; this does not mean no local opportunities exist.`;
      const url=new URL(location.href);url.searchParams.set('zip',zip);url.searchParams.set('radius',String(radius));history.replaceState({},'',url);return true;
    }catch(error){
      if(current!==generation)return;
      render(matchLocal(index,'',10,null),'');
      for(const key of ['nearby','dependent','inKind'] as const){lists[key].replaceChildren();document.querySelector(`[data-local-count=${key}]`)!.textContent='Search was not completed; no local matches are inferred.';}
      nationalOptions.open=true;status.textContent=error instanceof Error?error.message:'Search unavailable. Try again.';return false;
    }
  }
  const params=localSearchParams(new URLSearchParams(location.search));zipInput.value=params.get('zip')!;radiusInput.value=params.get('radius')!;
  form.addEventListener('submit',async event=>{
    event.preventDefault();const params=new URLSearchParams(location.search);params.set('zip',zipInput.value);params.set('radius',radiusInput.value);
    if(await search(params)){const heading=document.getElementById('local-nearby-title')!;heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
  });
  void search(params);
}
