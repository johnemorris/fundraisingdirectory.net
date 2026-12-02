import {createSelectionControl} from './selectionControl';
/** Enhance the shared city control. ZIP is authoritative; no second URL state. */
export function initializePilotCitySelector(form: HTMLFormElement) {
  const control=form.querySelector<HTMLElement>('[data-pilot-city-control]')!;
  const city=form.querySelector<HTMLSelectElement>('[data-pilot-city]')!;
  const zip=form.querySelector<HTMLInputElement>('[name=zip]')!;
  const id=city.id;city.id=`${id}-native`;
  const nativeLabel=control.querySelector<HTMLLabelElement>(`label[for="${id}"]`)!;nativeLabel.htmlFor=city.id;
  const options=[...city.options].map(option=>({value:option.value,label:option.value?option.textContent!.replace(/\s*\(\d{5}\)$/, ''):'Use entered ZIP',detail:option.value||undefined,group:option.parentElement instanceof HTMLOptGroupElement?option.parentElement.label:undefined}));
  const selection=createSelectionControl({id,label:'Pilot city (optional)',options,value:city.value,onChange:value=>{city.value=value;city.dispatchEvent(new Event('change',{bubbles:true}));},placeholder:'Choose a city',filterLabel:'Search city or ZIP',detailLabel:'ZIP',describedBy:`${id}-help`,kind:'city'});
  selection.trigger.dataset.pilotCityTrigger='';control.insertBefore(selection.element,city);
  nativeLabel.hidden=true;city.hidden=true;
  const syncFromZip=()=>{city.value=[...city.options].some(option=>option.value===zip.value.trim())?zip.value.trim():'';selection.setValue(city.value);};
  city.addEventListener('change',()=>{
    selection.setValue(city.value);if(city.value){zip.value=city.value;zip.removeAttribute('aria-invalid');}
  });
  zip.addEventListener('input',syncFromZip);
  zip.addEventListener('change',syncFromZip);
  form.addEventListener('reset',()=>queueMicrotask(syncFromZip));
  window.addEventListener('pageshow',syncFromZip);
  control.hidden=false;syncFromZip();
  return syncFromZip;
}
