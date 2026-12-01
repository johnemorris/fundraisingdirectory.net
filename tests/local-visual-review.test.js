import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { locationOption, financialLabel, benefitLabel, termHeadline, headlineTerms, participationLabel, termDateLabel, programLabel } from '../src/lib/localPresentation.ts';
import { brandSchema } from '../src/data/brandSchema.ts';
import { readLocations } from '../scripts/local-fundraising/intake.ts';
const locations=await readLocations();
const program={providerName:'Panera Bread Fundraising'};
test('program names retain the format while omitting a redundant shared business prefix',()=>{
 assert.equal(programLabel("Culver's Share Nights","Culver's"),'Share Nights');
 assert.equal(programLabel('Panera Bread Bakery-Cafe Fundraiser Night','Panera Bread Fundraising'),'Bakery-Cafe Fundraiser Night');
 assert.equal(programLabel('Spirit nights','Sky Zone'),'Spirit nights');assert.equal(programLabel('Same name','Same name'),'Same name');
});
test('location labels separate street, distance and unconfirmed participation without redundant brand names',()=>{
 const location=locations.find(l=>l.provider_slug==='panera-bread-fundraising'&&l.kind==='storefront');
 const option=locationOption({program,location,distance:2.35,section:'dependent'});
 assert.ok(option.label.startsWith(location.city+' · '));assert.ok(!option.label.includes('Panera'));
 assert.equal(option.distance,'2.4 mi');assert.equal(option.warning,'Participation unconfirmed');assert.equal(option.value,location.id);
 assert.equal(locationOption({program,location,section:'nearby'}).distance,undefined);
});
test('unresolved operator labels remove the business name without inventing a service boundary',()=>{
 const location=locations.find(l=>l.kind==='territory');const option=locationOption({program:{providerName:'Kona Ice'},location,section:'dependent'});
 assert.ok(!option.label.startsWith('Kona Ice'));assert.equal(option.distance,undefined);assert.equal(option.warning,'Participation unconfirmed');
});
const term=(type,value,window)=>({type,value,amount:value,label:'Other financial term',conditions:[],caveats:[],effectiveWindow:window});
test('consumer financial labels preserve distinct cost and proceeds models',()=>{
 assert.equal(financialLabel(term('other','Variable')),'How it works');assert.equal(financialLabel(term('processing-fee','2%')),'Payment processing');
 assert.notEqual(financialLabel(term('platform-fee','2%')),financialLabel(term('processing-fee','2%')));
 assert.equal(financialLabel(term('minimum-sales','$150')),'Sales needed to qualify');
});
test('compact financial summaries prioritize group proceeds and minimums while retaining upcoming offers',()=>{
 const terms=[term('upfront-cost','$0'),term('restaurant-give-back','20%'),term('minimum-sales','$150'),term('other','Expired',{end_date:'2025-12-01'}),term('restaurant-give-back','30%',{start_date:'2026-12-01',end_date:'2026-12-21'})];
 const result=headlineTerms(terms,'2026-11-28');assert.deepEqual(result.map(t=>t.value),['20%','$150','30%']);assert.equal(terms.length,5);
 assert.match(termDateLabel(terms[4]),/Dec 1, 2026.*Dec 21, 2026/);
 assert.ok(!headlineTerms(terms,'2027-01-01').some(t=>t.value==='30%'));assert.ok(headlineTerms(terms,'2026-12-10').some(t=>t.value==='30%'));
});
test('unknown economics are never converted into a zero-cost headline',()=>{assert.deepEqual(headlineTerms([]),[]);});
test('compact participation labels distinguish request-directory, redemption, unconfirmed and national cases',()=>{
 assert.match(participationLabel({section:'nearby',location:{participation_basis:'booking-directory'}}),/requests.*approval/);
 assert.match(participationLabel({section:'nearby',location:{participation_basis:'card-redemption'}}),/redemption/);
 assert.match(participationLabel({section:'dependent',location:{kind:'storefront'}}),/needs confirmation/);
 assert.match(participationLabel({section:'national'}),/eligibility/);
});
test('editorial identification is a distinct reviewed basis and explicit restrictions still block assets',async()=>{
 const catalog=JSON.parse(await readFile('src/data/branding/catalog.json','utf8'));const branded=catalog.find(b=>b.id==='brand-goodberry-s-frozen-custard');
 assert.equal(branded.usage.status,'editorial-identification');assert.match(branded.usage.basis[0].notes,/no express license asserted/i);
 assert.equal(brandSchema.safeParse(branded).success,true);const restricted=structuredClone(branded);restricted.usage.status='restricted';assert.equal(brandSchema.safeParse(restricted).success,false);
});

test('benefit labels distinguish qualifying sales, donations, proceeds and resale profit without changing values',()=>{
 assert.equal(benefitLabel(term('restaurant-give-back','20%')),'Of qualifying sales');
 assert.equal(benefitLabel({...term('proceeds','90%'),basis:'Qualifying donations received'}),'Of qualifying donations');
 assert.equal(benefitLabel({...term('proceeds','20%'),basis:'Raleigh qualifying ticket sales'}),'Of qualifying ticket sales');
 assert.equal(benefitLabel(term('proceeds','80%')),'Of proceeds retained');
 assert.equal(benefitLabel(term('product-sale-profit','$5 per item')),'Profit on sales');
 assert.equal(benefitLabel(term('revenue-share','80%')),'Share of funds raised');
 assert.equal(benefitLabel(term('other','Ask the provider')),'How it works');
});

test('narrative benefit summaries preserve material uncertainty and keep full source values intact',()=>{
 const source={...term('other','Share of a reward pool; no fixed earning rate is stated.'),amount:'Share of a reward pool; no fixed earning rate is stated.'};
 assert.equal(termHeadline(source),source.amount);
 assert.equal(termHeadline({...source,amount:'50% gross profit before expenses. Research reports no expiration.'}),'50% gross profit before expenses.');
 assert.equal(source.value,'Share of a reward pool; no fixed earning rate is stated.');
});
