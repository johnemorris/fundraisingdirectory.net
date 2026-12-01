import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PILOT_CITIES} from '../src/data/localCities.ts';
import {LOCAL_MARKETS} from '../src/data/localMarkets.ts';
import {LOCAL_PILOT,localSearchParams} from '../src/data/localPilot.ts';
import {readLocations} from '../scripts/local-fundraising/intake.ts';

test('city shortcuts have municipal ZIP evidence, pilot support and compatible hosted geography',async()=>{
 const locations=await readLocations();
 assert.equal(PILOT_CITIES.length,20);
 for(const key of ['id','zip'])assert.equal(new Set(PILOT_CITIES.map(c=>c[key])).size,PILOT_CITIES.length);
 for(const city of PILOT_CITIES){
  assert.ok(LOCAL_MARKETS.some(county=>county.fips===city.countyFips));
  assert.match(city.zip,/^\d{5}$/);assert.ok(city.source.address.endsWith(city.zip));
  assert.match(city.source.url,/^https:\/\//);assert.equal(city.source.checkedAt,'2026-12-01');
  const location=locations.find(l=>l.id===city.supportingLocationId);assert.ok(location,city.name);
  assert.equal(location.kind,'storefront');
  if(city.id==='rolesville')assert.match(location.name,/Rolesville/);
  else assert.equal(location.city.toLowerCase().replace(/[^a-z]/g,''),city.name.toLowerCase().replace(/[^a-z]/g,''));
  const chunk=JSON.parse(await readFile(`public/data/zcta/${city.zip.slice(0,3)}.json`,'utf8'));
  assert.ok(chunk[city.zip]?.[2].includes(city.countyFips),city.name);
 }
 assert.deepEqual(LOCAL_MARKETS.map(m=>PILOT_CITIES.filter(c=>c.countyFips===m.fips).length),[12,1,2,3,2]);
 // Every current storefront mailing city is represented; Rolesville is an explicit additional municipality.
 for(const location of locations.filter(l=>l.kind==='storefront'))assert.ok(PILOT_CITIES.some(c=>c.name.toLowerCase().replace(/[^a-z]/g,'')===location.city.toLowerCase().replace(/[^a-z]/g,'')),location.city);
});
test('central Raleigh shortcut remains distinct from the unchanged pilot defaults and explicit URL state',()=>{
 assert.deepEqual(LOCAL_PILOT,{zip:'27610',radius:50,name:'Wake County, NC'});
 assert.equal(PILOT_CITIES.find(c=>c.id==='raleigh').zip,'27601');
 assert.equal(PILOT_CITIES.some(c=>c.zip===LOCAL_PILOT.zip),false,'A manual ZIP must not be relabeled as a different central ZIP');
 const params=localSearchParams(new URLSearchParams('zip=10001&radius=25&campaign=review'));
 assert.equal(params.toString(),'zip=10001&radius=25&campaign=review');
 assert.equal(localSearchParams(new URLSearchParams()).get('radius'),'50');
 assert.equal(localSearchParams(new URLSearchParams('zip=')).get('zip'),'');
});
