export interface LocationOption { value:string; label:string; distance?:string; warning?:string }
export function createLocationSelector(id:string, name:string, options:LocationOption[], value:string, onChange:(value:string)=>void) {
  const controller=new AbortController(), signal=controller.signal;
  const root=document.createElement('div');root.className='location-selector';
  const label=document.createElement('span');label.className='location-label';label.id=`${id}-label`;label.textContent='Location';
  const trigger=document.createElement('button');trigger.type='button';trigger.dataset.localLocation='';trigger.id=id;
  trigger.className='location-trigger';trigger.setAttribute('role','combobox');trigger.setAttribute('aria-label',`Location for ${name}`);
  trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',`${id}-list`);
  const list=document.createElement('div');list.id=`${id}-list`;list.className='location-options';list.setAttribute('role','listbox');list.setAttribute('aria-label',`Locations for ${name}`);list.hidden=true;
  let active=Math.max(0,options.findIndex(option=>option.value===value)), buffer='', timer:ReturnType<typeof setTimeout>;
  const selected=active;
  trigger.setAttribute('aria-label',`Location for ${name}: ${options[selected].label}${options[selected].warning?`, ${options[selected].warning}`:''}`);
  function content(option:LocationOption) {
    const row=document.createElement('span');row.className='location-option-row';
    const text=document.createElement('span');text.textContent=option.label;row.append(text);
    if(option.distance){const distance=document.createElement('span');distance.className='location-option-distance';distance.textContent=option.distance;row.append(distance);}
    if(option.warning){const warning=document.createElement('small');warning.textContent=option.warning;row.append(warning);}
    return row;
  }
  trigger.append(content(options[selected]));const chevron=document.createElement('span');chevron.textContent='⌄';chevron.setAttribute('aria-hidden','true');trigger.append(chevron);
  const nodes=options.map((option,index)=>{
    const node=document.createElement('div');node.id=`${id}-option-${index}`;node.setAttribute('role','option');node.dataset.locationValue=option.value;
    node.setAttribute('aria-selected',String(index===selected));node.append(content(option));
    node.addEventListener('pointerdown',event=>event.preventDefault(),{signal});
    node.addEventListener('click',()=>commit(index),{signal});list.append(node);return node;
  });
  function close(){list.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-activedescendant');}
  function highlight(){nodes.forEach((node,i)=>node.dataset.active=String(i===active));trigger.setAttribute('aria-activedescendant',nodes[active].id);nodes[active].scrollIntoView({block:'nearest'});}
  function open(){list.hidden=false;trigger.setAttribute('aria-expanded','true');const box=trigger.getBoundingClientRect();root.dataset.placement=innerHeight-box.bottom<240&&box.top>innerHeight-box.bottom?'above':'below';highlight();}
  function commit(index:number){close();if(options[index].value!==value)onChange(options[index].value);else trigger.focus();}
  trigger.addEventListener('click',()=>{if(list.hidden){active=selected;open();}else close();},{signal});
  trigger.addEventListener('keydown',event=>{
    const key=event.key;
    if(key==='Tab'){close();return;}
    if(key==='Escape'){if(!list.hidden){event.preventDefault();close();}return;}
    if(['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(key)){
      event.preventDefault();
      if(list.hidden){active=key==='Home'?0:key==='End'?options.length-1:selected;open();return;}
      if(key==='Enter'||key===' '){commit(active);return;}
      active=key==='Home'?0:key==='End'?options.length-1:Math.min(options.length-1,Math.max(0,active+(key==='ArrowDown'?1:-1)));highlight();return;
    }
    if(key.length===1&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
      event.preventDefault();buffer+=key.toLowerCase();clearTimeout(timer);timer=setTimeout(()=>buffer='',700);
      const found=options.findIndex(option=>option.label.toLowerCase().startsWith(buffer));if(found>=0){active=found;if(list.hidden)open();else highlight();}
    }
  },{signal});
  document.addEventListener('pointerdown',event=>{if(!root.contains(event.target as Node))close();},{signal});
  root.append(label,trigger,list);
  return {element:root,trigger,destroy:()=>{controller.abort();clearTimeout(timer);}};
}
