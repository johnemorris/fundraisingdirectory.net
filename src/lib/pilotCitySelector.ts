/** Enhance the shared native control. ZIP is authoritative; no second URL state. */
export function initializePilotCitySelector(form: HTMLFormElement) {
  const control=form.querySelector<HTMLElement>('[data-pilot-city-control]')!;
  const city=form.querySelector<HTMLSelectElement>('[data-pilot-city]')!;
  const zip=form.querySelector<HTMLInputElement>('[name=zip]')!;
  const syncFromZip=()=>{city.value=[...city.options].some(option=>option.value===zip.value.trim())?zip.value.trim():'';};
  city.addEventListener('change',()=>{
    if(city.value){zip.value=city.value;zip.removeAttribute('aria-invalid');}
  });
  zip.addEventListener('input',syncFromZip);
  zip.addEventListener('change',syncFromZip);
  form.addEventListener('reset',()=>queueMicrotask(syncFromZip));
  window.addEventListener('pageshow',syncFromZip);
  control.hidden=false;syncFromZip();
  return syncFromZip;
}
