import {createSelectionControl} from './selectionControl';
export interface LocationOption { value:string; label:string; distance?:string; warning?:string }
/** Keep the existing local-card contract while sharing the city control's behavior. */
export function createLocationSelector(id:string,name:string,options:LocationOption[],value:string,onChange:(value:string)=>void) {
  const control=createSelectionControl({id,label:`Location for ${name}`,options:options.map(o=>({...o,detail:o.distance})),value,onChange,kind:'location',maxHeightRem:17,viewportHeightRatio:.45});
  control.element.classList.add('location-selector');control.trigger.classList.add('location-trigger');control.trigger.dataset.localLocation='';control.list.classList.add('location-options');
  const label=control.element.querySelector<HTMLElement>('.selection-label')!;label.classList.add('location-label');label.textContent='Location';
  control.element.querySelectorAll<HTMLElement>('[data-selection-value]').forEach(node=>node.dataset.locationValue=node.dataset.selectionValue);
  control.element.querySelectorAll('.selection-option-row').forEach(node=>node.classList.add('location-option-row'));
  control.element.querySelectorAll('.selection-option-detail').forEach(node=>node.classList.add('location-option-distance'));
  return control;
}
