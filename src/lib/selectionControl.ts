/** Shared selection behavior extracted from the local business-location control. */
export interface SelectionOption { value:string; label:string; detail?:string; warning?:string; group?:string }
const normalized=(text:string)=>text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
export function filterSelectionOptions(options:readonly SelectionOption[],query:string) {
  const terms=normalized(query).split(/\s+/).filter(Boolean);
  return options.filter(option=>(!terms.length||option.value!=='')&&terms.every(term=>normalized([option.label,option.detail].filter(Boolean).join(' ')).includes(term)));
}
interface SelectionConfig {
  id:string; label:string; options:SelectionOption[]; value:string; onChange:(value:string)=>void;
  filterLabel?:string; placeholder?:string; describedBy?:string; detailLabel?:string; kind?:'city'|'location'; maxHeightRem?:number; viewportHeightRatio?:number;
}
export function createSelectionControl(config:SelectionConfig) {
  if(!config.options.length)throw new Error('A selection control requires at least one option');
  const {id,options}=config, controller=new AbortController(),{signal}=controller;
  const root=document.createElement('div');root.className='selection-control';root.dataset.kind=config.kind??'city';
  const label=document.createElement('span');label.className='selection-label';label.id=`${id}-label`;label.textContent=config.label;
  const trigger=document.createElement('button');trigger.type='button';trigger.id=id;trigger.className='selection-trigger';
  const searchable=Boolean(config.filterLabel);
  if(!searchable)trigger.setAttribute('role','combobox');
  trigger.setAttribute('aria-haspopup',searchable?'dialog':'listbox');trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-controls',`${id}-${searchable?'popup':'list'}`);
  if(config.describedBy)trigger.setAttribute('aria-describedby',config.describedBy);
  const popup=document.createElement('div');popup.id=`${id}-popup`;popup.className='selection-popup';popup.hidden=true;
  if(searchable){popup.setAttribute('role','dialog');popup.setAttribute('aria-label',`Choose ${config.label}`);popup.setAttribute('aria-modal','false');}
  // A top-layer popover escapes ancestor overflow/stacking contexts. Fixed positioning is the platform fallback.
  const topLayer=typeof popup.showPopover==='function';if(topLayer)popup.setAttribute('popover','manual');
  // Keep focus on the combobox; Chrome otherwise adds a Tab stop to scroll containers.
  const list=document.createElement('div');list.id=`${id}-list`;list.className='selection-options';list.tabIndex=-1;list.setAttribute('role','listbox');list.setAttribute('aria-label',config.label);
  let filter:HTMLInputElement|undefined;
  if(searchable){
    const filterBox=document.createElement('div');filterBox.className='selection-filter';
    filter=document.createElement('input');filter.type='search';filter.className='selection-filter-input';filter.id=`${id}-filter`;filter.autocomplete='off';filter.spellcheck=false;filter.placeholder=config.filterLabel!;
    filter.setAttribute('aria-label',config.filterLabel!);filter.setAttribute('role','combobox');filter.setAttribute('aria-autocomplete','list');filter.setAttribute('aria-controls',list.id);filter.setAttribute('aria-expanded','false');
    filterBox.append(filter);popup.append(filterBox);
  }
  const status=document.createElement('p');status.className='selection-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.id=`${id}-status`;
  if(filter)filter.setAttribute('aria-describedby',status.id);
  const empty=document.createElement('p');empty.className='selection-empty';empty.textContent='No matching options. Try another city or ZIP.';empty.hidden=true;
  popup.append(list,empty,status);root.append(label,trigger,popup);
  let value=config.value,active=options.findIndex(o=>o.value===value),shown=options.map((_,i)=>i),opened=false,buffer='',timer:ReturnType<typeof setTimeout>|undefined;
  const groups=new Map<string,HTMLElement>();
  function accessibleName(option:SelectionOption){return [option.label,option.detail?`${config.detailLabel??''} ${option.detail}`.trim():null,option.warning].filter(Boolean).join(', ');}
  function content(option:SelectionOption){
    const row=document.createElement('span');row.className='selection-option-row';
    const text=document.createElement('span');text.className='selection-option-name';text.textContent=option.label;row.append(text);
    if(option.detail){const detail=document.createElement('span');detail.className='selection-option-detail';detail.textContent=option.detail;row.append(detail);}
    if(option.warning){const warning=document.createElement('small');warning.textContent=option.warning;row.append(warning);}
    return row;
  }
  const nodes=options.map((option,index)=>{
    const node=document.createElement('div');node.id=`${id}-option-${index}`;node.className='selection-option';node.setAttribute('role','option');node.dataset.selectionValue=option.value;
    node.setAttribute('aria-label',accessibleName(option));node.append(content(option));
    let parent:HTMLElement=list;
    if(option.group){
      if(!groups.has(option.group)){const group=document.createElement('div');group.className='selection-group';group.setAttribute('role','group');const heading=document.createElement('div');heading.id=`${id}-group-${groups.size}`;heading.className='selection-group-heading';heading.textContent=option.group;group.setAttribute('aria-labelledby',heading.id);group.append(heading);list.append(group);groups.set(option.group,group);}
      parent=groups.get(option.group)!;
    }
    parent.append(node);
    node.addEventListener('pointerdown',event=>event.preventDefault(),{signal});
    node.addEventListener('click',()=>commit(index),{signal});return node;
  });
  const focusOwner=()=>filter??trigger;
  function highlight(scroll=true){
    nodes.forEach((node,i)=>node.dataset.active=String(i===active));
    const owner=focusOwner();
    if(active>=0&&opened){owner.setAttribute('aria-activedescendant',nodes[active].id);if(scroll){const row=nodes[active].getBoundingClientRect(),box=list.getBoundingClientRect();if(row.top<box.top)list.scrollTop-=box.top-row.top;else if(row.bottom>box.bottom)list.scrollTop+=row.bottom-box.bottom;}}
    else owner.removeAttribute('aria-activedescendant');
  }
  function setValue(next:string){
    value=next;const selected=options.find(o=>o.value===value)??options[0],display=!value&&config.placeholder?{...selected,label:config.placeholder}:selected;
    trigger.replaceChildren(content(display));const chevron=document.createElement('span');chevron.className='selection-chevron';chevron.setAttribute('aria-hidden','true');chevron.textContent='⌄';trigger.append(chevron);
    trigger.setAttribute('aria-label',`${config.label}: ${accessibleName(display)}`);
    nodes.forEach((node,i)=>node.setAttribute('aria-selected',String(options[i].value===value)));
  }
  function position(){
    if(!opened)return;
    const rect=trigger.getBoundingClientRect(),view=window.visualViewport,rem=parseFloat(getComputedStyle(document.documentElement).fontSize)||16,gap=.5*rem;
    const top=view?.offsetTop??0,left=view?.offsetLeft??0,width=view?.width??innerWidth,height=view?.height??innerHeight,bottom=top+height;
    if(rect.bottom<top||rect.top>bottom){close();return;}
    const below=bottom-rect.bottom-2*gap,above=rect.top-top-2*gap;
    const desired=Math.min((config.maxHeightRem??18)*rem,height*(config.viewportHeightRatio??1));
    const placeAbove=below<Math.min(desired,9*rem)&&above>below,available=Math.max(0,placeAbove?above:below);
    popup.style.maxHeight=`${Math.min(desired,available)/rem}rem`;
    const menuWidth=Math.min(rect.width,width-2*gap);popup.style.width=`${menuWidth/rem}rem`;
    popup.style.left=`${Math.max(left+gap,Math.min(rect.left,left+width-gap-menuWidth))/rem}rem`;
    root.dataset.placement=placeAbove?'above':'below';
    const menuHeight=popup.getBoundingClientRect().height,preferred=placeAbove?rect.top-gap-menuHeight:rect.bottom+gap;
    popup.style.top=`${Math.max(top+gap,Math.min(preferred,bottom-gap-menuHeight))/rem}rem`;
  }
  function updateFilter(query:string){
    const matches=new Set(filterSelectionOptions(options,query));shown=[];
    nodes.forEach((node,i)=>{node.hidden=!matches.has(options[i]);if(!node.hidden)shown.push(i);});
    groups.forEach(group=>group.hidden=![...group.querySelectorAll<HTMLElement>('[role=option]')].some(node=>!node.hidden));
    empty.hidden=shown.length>0;status.textContent=`${shown.length} ${shown.length===1?'option':'options'} available`;
    const selected=options.findIndex(o=>o.value===value);active=!query.trim()&&shown.includes(selected)?selected:(shown[0]??-1);highlight(false);position();
  }
  function close(restoreFocus=false){
    if(!opened)return;opened=false;buffer='';clearTimeout(timer);
    if(topLayer&&popup.matches(':popover-open'))popup.hidePopover();popup.hidden=true;trigger.setAttribute('aria-expanded','false');filter?.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-activedescendant');filter?.removeAttribute('aria-activedescendant');
    if(restoreFocus)trigger.focus({preventScroll:true});
  }
  function open(query=''){
    if(opened)return;opened=true;popup.hidden=false;if(topLayer)popup.showPopover();trigger.setAttribute('aria-expanded','true');filter?.setAttribute('aria-expanded','true');
    if(filter)filter.value=query;updateFilter(query);position();focusOwner().focus({preventScroll:true});highlight();
  }
  function commit(index:number){
    if(!shown.includes(index))return;const next=options[index].value,changed=next!==value;setValue(next);close(true);if(changed)config.onChange(next);
  }
  function navigate(event:KeyboardEvent){
    if(event.isComposing)return;
    if(event.key==='Escape'&&opened){event.preventDefault();close(true);return;}
    if(event.key==='Tab'){if(!searchable)close();return;}
    if(['ArrowDown','ArrowUp'].includes(event.key)){
      event.preventDefault();if(!opened){open();return;}const at=shown.indexOf(active);active=shown[Math.max(0,Math.min(shown.length-1,at+(event.key==='ArrowDown'?1:-1)))]??-1;highlight();return;
    }
    if(event.key==='Enter'||event.key===' '&&!searchable){event.preventDefault();if(!opened)open();else if(active>=0)commit(active);return;}
    if(!searchable&&['Home','End'].includes(event.key)){event.preventDefault();if(!opened)open();active=event.key==='Home'?(shown[0]??-1):(shown.at(-1)??-1);highlight();return;}
    if(event.target===trigger&&event.key.length===1&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
      event.preventDefault();if(searchable){open(event.key===' '?'':event.key);return;}
      buffer+=normalized(event.key);clearTimeout(timer);timer=setTimeout(()=>buffer='',700);const found=options.findIndex(o=>normalized(o.label).startsWith(buffer));if(found>=0){if(!opened)open();active=found;highlight();}
    }
  }
  trigger.addEventListener('click',()=>opened?close():open(),{signal});trigger.addEventListener('keydown',navigate,{signal});
  filter?.addEventListener('input',()=>updateFilter(filter!.value),{signal});filter?.addEventListener('keydown',navigate,{signal});
  root.addEventListener('focusout',event=>{const next=event.relatedTarget as Node|null;if(!root.contains(next)||next===trigger)close();},{signal});
  document.addEventListener('pointerdown',event=>{if(opened&&!root.contains(event.target as Node))close();},{signal});
  window.addEventListener('resize',position,{signal});document.addEventListener('scroll',position,{signal,capture:true});window.visualViewport?.addEventListener('resize',position,{signal});window.visualViewport?.addEventListener('scroll',position,{signal});
  setValue(value);
  return {element:root,trigger,list,popup,setValue,close,destroy:()=>{close();controller.abort();clearTimeout(timer);}};
}
