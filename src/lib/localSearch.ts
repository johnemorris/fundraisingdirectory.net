import { initializePilotCitySelector } from './pilotCitySelector';
import { LOCAL_MARKETS } from '../data/localMarkets';
import { matchLocal, parseLocalQuery, type LocalIndex, type ZipPoint } from './localMatching';
import { groupLocalCards, localCardState, type LocalChoice, type LocalSection } from './localCards';
import { cloneBrandLogo } from './brandLogo';
import { localSearchParams } from '../data/localPilot';
import { createLocationSelector } from './locationSelector';
import { locationOption, financialLabel, benefitLabel, headlineTerms, participationLabel, termDateLabel, programLabel as displayProgramName, termHeadline } from './localPresentation';
import { BUSINESS_CATEGORIES } from '../data/businessCategories';
import { dateWindowState, dateWindowStatus, initializeDatedTerms } from './dateWindow';

const element = <T extends keyof HTMLElementTagNameMap>(tag:T, text?:string, className?:string) => {
  const node=document.createElement(tag); if(text)node.textContent=text; if(className)node.className=className; return node;
};
async function settleNavigation() {
  if(document.readyState!=='complete')await new Promise<void>(resolve=>window.addEventListener('load',()=>resolve(),{once:true}));
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
}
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
  let disposers:(()=>void)[]=[];
  let category='all';
  let rendering=false;
  let searchedZip='',searchedRadius=0;
  const filterButtons=[...document.querySelectorAll<HTMLButtonElement>('button[data-local-category]')];
  function applyCategory() {
    if(rendering)return;
    const cards=[...document.querySelectorAll<HTMLElement>('[data-local-brand]')];
    for(const card of cards)card.hidden=category!=='all'&&card.dataset.localCategory!==category;
    for(const button of filterButtons){
      const key=button.dataset.localCategory!;
      const total=cards.filter(card=>key==='all'||card.dataset.localCategory===key).length;
      button.setAttribute('aria-pressed',String(key===category));
      button.querySelector('[data-category-count]')!.textContent=String(total);
    }
    counts();
    const visible=cards.filter(card=>!card.hidden).length;
    document.querySelector('[data-local-total]')!.textContent=`${visible} ${visible===1?'business':'businesses'} shown${category==='all'?'':` · ${BUSINESS_CATEGORIES[category as keyof typeof BUSINESS_CATEGORIES].label}`}`;
    if(![...lists.nearby.children,...lists.dependent.children].some(node=>!(node as HTMLElement).hidden))nationalOptions.open=true;
  }
  function readCategory(params:URLSearchParams){category=params.get('category')??'all';if(!Object.hasOwn(BUSINESS_CATEGORIES,category))category='all';}
  function focusResults(){
    const group=sections.find(key=>[...lists[key].children].some(node=>!(node as HTMLElement).hidden))??'nearby';
    if(group==='national')nationalOptions.open=true;
    const heading=document.getElementById(`local-${group}-title`)!;heading.tabIndex=-1;
    heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'instant'});
  }
  filterButtons.forEach(button=>button.addEventListener('click',()=>{
    category=button.dataset.localCategory!;applyCategory();const url=new URL(location.href);
    if(category==='all')url.searchParams.delete('category');else url.searchParams.set('category',category);
    history.pushState({},'',url);
  }));
  function counts() {
    for(const key of sections){
      const count=[...lists[key].children].filter(node=>!(node as HTMLElement).hidden).length;
      document.querySelector(`[data-local-count=${key}]`)!.textContent=count?`${count} ${count===1?'business':'businesses'}${searchedZip?` · ${searchedZip} · ${searchedRadius} mi`:''}${key==='national'&&!lists.nearby.children.length?' · Local coverage is not established for this ZIP.':''}`:'No matches in this selection. Try another category or radius.';
    }
  }
  function render(results:ReturnType<typeof matchLocal>, zip:string) {
    rendering=true;
    disposers.forEach(dispose=>dispose());disposers=[];
    sections.forEach(key=>lists[key].replaceChildren());
    for(const choices of groupLocalCards(results)) {
      const card=element('li',undefined,'local-card');card.dataset.localBrand=choices[0].program.providerSlug;card.dataset.localCategory=choices[0].program.category??'fundraising';
      const header=element('header',undefined,'local-card-header');header.append(cloneBrandLogo(choices[0].program.providerSlug,'card'));
      const heading=element('h4'), profile=element('a',choices[0].program.providerName);profile.href=choices[0].program.href;heading.append(profile);header.append(heading);card.append(header);
      const programKeys=[...new Set(choices.map(c=>c.program.key))];
      const programLabel=element('label','Fundraising program');
      const programSelect=element('select');programSelect.dataset.localProgram='';programSelect.setAttribute('aria-label',`Program for ${choices[0].program.providerName}`);
      for(const key of programKeys){const c=choices.find(c=>c.program.key===key)!;const o=element('option',displayProgramName(c.program.name,c.program.providerName));o.value=key;programSelect.append(o);}
      if(programKeys.length>1)programLabel.append(programSelect);
      const body=element('div',undefined,'local-card-body');card.append(body);
      let locationControl:ReturnType<typeof createLocationSelector>|undefined;
      disposers.push(()=>locationControl?.destroy());
      function select(choice:LocalChoice, focus?:'program'|'location') {
        const {program,location}=choice, state=localCardState(choice);
        programSelect.value=program.key;locationControl?.destroy();locationControl=undefined;body.replaceChildren();card.dataset.localSection=choice.section;
        const programRegion=element('div',undefined,'local-program-region');
        if(programKeys.length===1)programRegion.append(element('p',displayProgramName(program.name,program.providerName),'local-program-name'));else programRegion.append(programLabel);
        const warning=element('p',participationLabel(choice),choice.section==='dependent'?'local-warning':'local-participation');warning.dataset.localParticipation=state.status;programRegion.append(warning);body.append(programRegion);
        const address=element('div',undefined,'local-address');
        const locations=choices.filter(c=>c.program.key===program.key && c.location);
        if(locations.length>1){
          locationControl=createLocationSelector(`location-${program.providerSlug}`,program.providerName,locations.map(locationOption),location?.id??locations[0].location!.id,value=>select(locations.find(c=>c.location!.id===value)!,'location'));
          address.append(locationControl.element);
        }
        if(!locationControl){
          address.append(element('span','Location','location-label'));
          if(state.distance!==undefined){const row=element('p',undefined,'single-location-row');row.append(element('span',location?.kind==='storefront'?location.city:location?.name??'Program availability'),element('span',`Approx. ${state.distance.toFixed(1)} mi`,'location-option-distance'));address.append(row);}
        }
        if(state.address){const a=element('a',state.address);a.href=state.mapsUrl!;a.dataset.localMaps='';address.append(a);}
        else if(location)address.append(element('p',location.name));
        else address.append(element('p',choice.section==='national'?'Online or nationwide':program.local?.reach==='national-network'?'Check participating locations':'Confirm service area with the provider'));
        body.append(address);
        const financial=element('div',undefined,'local-financial');financial.dataset.localTerms='';
        if(!state.terms.length)financial.append(element('p','Ask the provider for current financial terms.'));
        const financialConditions=element('div');
        const summaryTerms=headlineTerms(state.terms);
        const standard=summaryTerms.filter(term=>!term.effectiveWindow),promotions=summaryTerms.filter(term=>term.effectiveWindow);
        standard.forEach((term,i)=>{
          const row=element('div',undefined,i===0?'local-benefit':'local-financial-support');
          if(i===0){const value=element('strong',termHeadline(term),'local-benefit-value');if(term.type==='other'&&value.textContent!.length>65)value.dataset.narrative='true';row.append(element('span',benefitLabel(term),'local-benefit-label'),value);}
          else row.append(element('p',`${financialLabel(term)}: ${termHeadline(term)}`));
          financial.append(row);
        });
        for(const term of promotions){
          const row=element('section',undefined,'local-promotion'),today=new Date().toISOString(),dated=dateWindowStatus(term.effectiveWindow,today);
          row.dataset.datedTerms='';row.dataset.startDate=term.effectiveWindow?.start_date??'';row.dataset.endDate=term.effectiveWindow?.end_date??'';
          row.dataset.datedStatus=dated??'';
          row.append(element('strong',`Seasonal offer · ${termHeadline(term)}`),element('span',benefitLabel(term),'promotion-basis'),element('p',termDateLabel(term)));
          if(dated){const label=element('p',dateWindowState(term.effectiveWindow,today)!,'local-warning');label.dataset.dateStatus='';row.append(label);}
          financial.append(row);
        }
        for(const term of state.terms){
          const conditions=[term.basis,...term.conditions,...term.caveats].filter(Boolean).join(' · ');
          const window=term.effectiveWindow;
          const detail=element('p',`${financialLabel(term)}: ${term.value}${window?` (${termDateLabel(term)})`:''}. ${conditions}`);
          if(window){detail.dataset.datedTerms='';detail.dataset.startDate=window.start_date??'';detail.dataset.endDate=window.end_date??'';const label=element('span',' '+dateWindowState(window,new Date().toISOString()));label.dataset.dateStatus='';detail.append(document.createTextNode(' '),label);}
          financialConditions.append(detail);
        }
        body.append(financial);
        const details=element('details');details.append(element('summary','Full terms & eligibility'));
        if(financialConditions.children.length){financialConditions.prepend(element('strong','Financial conditions'));details.append(financialConditions);}
        details.append(element('p',program.name),element('p',choice.reason));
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
        initializeDatedTerms();applyCategory();if(focus==='location')locationControl?.trigger.focus();if(focus==='program')programSelect.focus();if(focus)document.querySelector('[data-local-action-status]')!.textContent=`${program.providerName}: ${location?locationOption(choice).label:program.name}. ${participationLabel(choice)}.`;
      }
      programSelect.addEventListener('change',()=>select(choices.find(c=>c.program.key===programSelect.value)!,'program'));
      select(choices[0]);
    }
    rendering=false;nationalOptions.open=results.nearby.length===0;applyCategory();
  }
  async function search(params:URLSearchParams, mode:'replace'|'push'|'none'='replace', handoff=false){
    const current=++generation;
    filterButtons.forEach(button=>button.disabled=true);document.getElementById('local-results')!.setAttribute('aria-busy','true');
    try{
      const {zip,radius}=parseLocalQuery(localSearchParams(params));readCategory(params);status.textContent='Looking up ZIP-area data…';
      zipInput.removeAttribute('aria-invalid');radiusInput.removeAttribute('aria-invalid');
      const response=await fetch(`/data/zcta/${zip.slice(0,3)}.json`);let point:ZipPoint|null=null;
      if(response.ok){const chunk=await response.json();point=chunk[zip]??null;}else if(response.status!==404)throw new Error('Geographic lookup is temporarily unavailable. Try again or browse the Wake County guide.');
      if(current!==generation)return;
      searchedZip=zip;searchedRadius=radius;const results=matchLocal(index,zip,radius,point);render(results,zip);
      status.textContent=!point?`ZIP ${zip} is not represented in our Census reference. Some valid postal ZIPs have no ZIP area; check the code or try a neighboring ZIP. No distance is inferred. ${results.nearby.length?'Published ZIP-territory matches are shown, subject to operator approval.':'No confirmed local coverage is established in this inventory.'} National programs below still have eligibility restrictions.`:results.covered?`ZIP area ${zip} intersects ${LOCAL_MARKETS.filter(m=>point[2].includes(m.fips)).map(m=>m.name).join(', ')}, within our researched markets. Showing research within ${radius} miles, with location-dependent and nationwide options separately.`:`ZIP area ${zip} is outside our populated research markets. ${results.nearby.length?'Some researched locations are within your chosen radius.':'We have no confirmed nearby matches in this inventory.'} National options and relevant brand booking portals are separate below; this does not mean no local opportunities exist.`;
      const url=new URL(location.href);url.search=new URLSearchParams(params).toString();url.searchParams.set('zip',zip);url.searchParams.set('radius',String(radius));
      if(handoff)url.hash='local-results';if(mode!=='none')history[mode==='push'?'pushState':'replaceState']({},'',url);
      if(handoff){await settleNavigation();if(current===generation)focusResults();}return true;
    }catch(error){
      if(current!==generation)return;
      searchedZip='';searchedRadius=0;
      render(matchLocal(index,'',10,null),'');
      for(const key of ['nearby','dependent','inKind'] as const){lists[key].replaceChildren();document.querySelector(`[data-local-count=${key}]`)!.textContent='Search was not completed; no local matches are inferred.';}
      applyCategory();
      nationalOptions.open=true;status.textContent=error instanceof Error?error.message:'Search unavailable. Try again.';
      const validZip=/^\d{5}$/.test(params.get('zip')??'');if(!validZip)zipInput.setAttribute('aria-invalid','true');
      const invalidRadius=error instanceof Error&&error.message.startsWith('Choose a radius');if(invalidRadius)radiusInput.setAttribute('aria-invalid','true');
      if(handoff){await settleNavigation();if(current!==generation)return false;const target=!validZip?zipInput:invalidRadius?radiusInput:status;target.tabIndex=target===status?-1:target.tabIndex;target.focus({preventScroll:true});form.scrollIntoView({block:'start',behavior:'instant'});}return false;
    }finally{if(current===generation){filterButtons.forEach(button=>button.disabled=false);document.getElementById('local-results')!.setAttribute('aria-busy','false');}}
  }
  document.querySelector<HTMLFieldSetElement>('.category-filters')!.hidden=false;
  const params=localSearchParams(new URLSearchParams(location.search));zipInput.value=params.get('zip')!;radiusInput.value=params.get('radius')!;
  const syncCity=initializePilotCitySelector(form);
  form.addEventListener('submit',async event=>{
    event.preventDefault();const params=new URLSearchParams(location.search);params.set('zip',zipInput.value);params.set('radius',radiusInput.value);syncCity();
    await search(params,'push',true);
  });
  window.addEventListener('popstate',()=>{
    const params=localSearchParams(new URLSearchParams(location.search));zipInput.value=params.get('zip')!;radiusInput.value=params.get('radius')!;
    syncCity();void search(params,'none',location.hash==='#local-results');
  });
  window.addEventListener('pageshow',()=>initializeDatedTerms());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)initializeDatedTerms();});
  window.setInterval(()=>initializeDatedTerms(),60_000);
  void search(params,'replace',location.hash==='#local-results');
}
