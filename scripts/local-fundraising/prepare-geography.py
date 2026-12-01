"""Offline transform. Inputs: Census Gazetteer ZIP archive and ZCTA/county pipe text.
No runtime geocoding or proprietary ZIP table. See docs/local-fundraising.md.
"""
import csv, hashlib, io, json, sys, zipfile
from pathlib import Path
archive, relationships = map(Path, sys.argv[1:3])
out = Path('public/data/zcta'); out.mkdir(parents=True, exist_ok=True)
counties = {}
for r in csv.DictReader(relationships.read_text(encoding='utf-8-sig').splitlines(), delimiter='|'):
    if r['GEOID_ZCTA5_20']:
        counties.setdefault(r['GEOID_ZCTA5_20'], set()).add(r['GEOID_COUNTY_20'])
with zipfile.ZipFile(archive) as z:
    rows = list(csv.DictReader(io.StringIO(z.read(z.namelist()[0]).decode('utf-8-sig')), delimiter='|'))
chunks = {}; wake = []
for r in rows:
    code = r['GEOID']; cs = sorted(counties.get(code, []))
    chunks.setdefault(code[:3], {})[code] = [float(r['INTPTLAT']), float(r['INTPTLONG']), cs]
    if '37183' in cs: wake.append(code)
for prefix, records in chunks.items(): (out / (prefix + '.json')).write_text(json.dumps(records, separators=(',', ':'))+'\n')
sizes = [(out/(p+'.json')).stat().st_size for p in chunks]
manifest = {'source': 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_zcta_national.zip', 'relationships': 'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt', 'license': 'US government public-domain geographic data (17 USC 105); no USPS ZIP dataset redistributed', 'vintage': '2025 Gazetteer / 2020 ZCTA county intersections', 'retrieved_at': '2026-11-28', 'archive_sha256': hashlib.sha256(archive.read_bytes()).hexdigest(), 'relationships_sha256': hashlib.sha256(relationships.read_bytes()).hexdigest(), 'records': len(rows), 'chunks': len(chunks), 'total_bytes': sum(sizes), 'max_chunk_bytes': max(sizes), 'median_chunk_bytes': sorted(sizes)[len(sizes)//2], 'wake_zctas': sorted(wake), 'limitations': 'ZCTAs approximate ZIP areas, omit some valid postal ZIPs, and can intersect multiple states/counties. Distances are straight-line from representative points, not driving routes or exact addresses.'}
(out/'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
print(json.dumps({k:v for k,v in manifest.items() if k not in ['wake_zctas']},indent=2))
