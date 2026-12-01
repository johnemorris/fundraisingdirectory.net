/** Civic-center ZIP shortcuts for municipalities represented in the current pilot.
 * ZIPs are search reference areas, not city/county boundaries or participation claims.
 * Keep the independent Raleigh 27610 / 50-mile defaults in localPilot.ts.
 */
export interface PilotCity {
  id: string;
  name: string;
  countyFips: string;
  zip: string;
  supportingLocationId: string;
  source: { url: string; address: string; checkedAt: string };
}
const checkedAt = '2026-12-01';
export const PILOT_CITIES: readonly PilotCity[] = [
  {id:'apex', name:'Apex', countyFips:'37183', zip:'27502', supportingLocationId:'loc_culvers_apex', source:{url:'https://www.apexnc.org/1861/Communications', address:'73 Hunter Street, Apex, NC 27502', checkedAt}},
  {id:'cary', name:'Cary', countyFips:'37183', zip:'27513', supportingLocationId:'loc_dec26_037', source:{url:'https://www.carync.gov/connect-engage/getting-to-town-hall', address:'316 N Academy St, Cary, NC 27513', checkedAt}},
  {id:'fuquay-varina', name:'Fuquay-Varina', countyFips:'37183', zip:'27526', supportingLocationId:'loc_panera_fuquay_varina_n_main_st_judd_pkwy', source:{url:'https://www.fuquay-varina.org/', address:'134 N Main Street, Fuquay-Varina, NC 27526', checkedAt}},
  {id:'garner', name:'Garner', countyFips:'37183', zip:'27529', supportingLocationId:'loc_dec26_010', source:{url:'https://www.garnernc.gov/about-us/contact-us-departments-and-facilities', address:'900 7th Ave, Garner, NC 27529', checkedAt}},
  {id:'holly-springs', name:'Holly Springs', countyFips:'37183', zip:'27540', supportingLocationId:'loc_dec26_011', source:{url:'https://www.hollyspringsnc.gov/', address:'128 South Main Street, Holly Springs, NC 27540', checkedAt}},
  {id:'knightdale', name:'Knightdale', countyFips:'37183', zip:'27545', supportingLocationId:'loc_dec26_012', source:{url:'https://www.knightdalenc.gov/', address:'950 Steeple Square Ct, Knightdale, NC 27545', checkedAt}},
  {id:'morrisville', name:'Morrisville', countyFips:'37183', zip:'27560', supportingLocationId:'loc_dec26_013', source:{url:'https://www.morrisvillenc.gov/Home', address:'100 Town Hall Drive, Morrisville, NC 27560', checkedAt}},
  {id:'raleigh', name:'Raleigh', countyFips:'37183', zip:'27601', supportingLocationId:'loc_american_new_bern', source:{url:'https://raleighnc.gov/places/city-office-locations', address:'222 W Hargett St, Raleigh, NC 27601', checkedAt}},
  {id:'rolesville', name:'Rolesville', countyFips:'37183', zip:'27571', supportingLocationId:'loc_lowes_rolesville', source:{url:'https://www.rolesvillenc.gov/', address:'502 Southtown Circle, Rolesville, NC 27571', checkedAt}},
  {id:'wake-forest', name:'Wake Forest', countyFips:'37183', zip:'27587', supportingLocationId:'loc_dec26_017', source:{url:'https://www.wakeforestnc.gov/town-hall/directions', address:'301 S Brooks St, Wake Forest, NC 27587', checkedAt}},
  {id:'wendell', name:'Wendell', countyFips:'37183', zip:'27591', supportingLocationId:'loc_dec26_027', source:{url:'https://www.townofwendellnc.gov/', address:'409 Landing View Drive, Wendell, NC 27591', checkedAt}},
  {id:'zebulon', name:'Zebulon', countyFips:'37183', zip:'27597', supportingLocationId:'loc_smithfields_zebulon', source:{url:'https://www.townofzebulon.org/', address:'1003 N Arendell Avenue, Zebulon, NC 27597', checkedAt}},
  {id:'durham', name:'Durham', countyFips:'37063', zip:'27701', supportingLocationId:'loc_dec26_029', source:{url:'https://www.durhamnc.gov/', address:'101 City Hall Plaza, Durham, NC 27701', checkedAt}},
  {id:'carrboro', name:'Carrboro', countyFips:'37135', zip:'27510', supportingLocationId:'loc_dec26_033', source:{url:'https://www.carrboronc.gov/2775/Town-Facilities', address:'301 W Main Street, Carrboro, NC 27510', checkedAt}},
  {id:'chapel-hill', name:'Chapel Hill', countyFips:'37135', zip:'27514', supportingLocationId:'loc_dec26_021', source:{url:'https://www.chapelhillnc.gov/Home', address:'405 Martin Luther King Jr Blvd, Chapel Hill, NC 27514', checkedAt}},
  {id:'clayton', name:'Clayton', countyFips:'37101', zip:'27520', supportingLocationId:'loc_dec26_056', source:{url:'https://www.townofclaytonnc.org/640/Contact-Us', address:'111 E Second Street, Clayton, NC 27520', checkedAt}},
  {id:'selma', name:'Selma', countyFips:'37101', zip:'27576', supportingLocationId:'loc_dec26_058', source:{url:'https://selma-nc.com/', address:'212 North Raiford St, Selma, NC 27576', checkedAt}},
  {id:'smithfield', name:'Smithfield', countyFips:'37101', zip:'27577', supportingLocationId:'loc_dec26_054', source:{url:'https://www.smithfield-nc.com/', address:'350 East Market Street, Smithfield, NC 27577', checkedAt}},
  {id:'louisburg', name:'Louisburg', countyFips:'37069', zip:'27549', supportingLocationId:'loc_dec26_045', source:{url:'https://townoflouisburg.org/', address:'110 W Nash Street, Louisburg, NC 27549', checkedAt}},
  {id:'youngsville', name:'Youngsville', countyFips:'37069', zip:'27596', supportingLocationId:'loc_dec26_040', source:{url:'https://www.youngsvillenc.gov/', address:'134 US-1A South, Youngsville, NC 27596', checkedAt}},
];
