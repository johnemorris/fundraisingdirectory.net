import test from 'node:test';
import assert from 'node:assert/strict';
import {filterSelectionOptions,createSelectionControl} from '../src/lib/selectionControl.ts';
const options=[{value:'',label:'Choose a city'},{value:'27502',label:'Apex',detail:'27502',group:'Wake County'},{value:'27513',label:'Cary',detail:'27513',group:'Wake County'},{value:'27514',label:'Chapel Hill',detail:'27514',group:'Orange County'}];
test('selection filtering matches city and ZIP words without changing source order or records',()=>{
 assert.deepEqual(filterSelectionOptions(options,''),options);
 assert.deepEqual(filterSelectionOptions(options,'  CARY  '),[options[2]]);
 assert.deepEqual(filterSelectionOptions(options,'2751'),[options[2],options[3]]);
 assert.deepEqual(filterSelectionOptions(options,'chapel 275'),[options[3]]);
 assert.deepEqual(filterSelectionOptions(options,'wake'),[]);
 assert.deepEqual(filterSelectionOptions(options,'none'),[]);
 assert.equal(options.length,4);assert.equal(options[0].label,'Choose a city');
});
test('filtering excludes the empty placeholder while searching and normalizes accented input',()=>{
 assert.deepEqual(filterSelectionOptions(options,'a'),options.slice(1));
 assert.equal(filterSelectionOptions([{value:'1',label:'Montréal'}],'montreal').length,1);
 assert.throws(()=>createSelectionControl({id:'empty',label:'Empty',options:[],value:'',onChange:()=>{}}),/at least one/);
});
