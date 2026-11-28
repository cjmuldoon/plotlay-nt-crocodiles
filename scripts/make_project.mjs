// The NT crocodile captures showcase's in-app example (templates/nt-crocodiles), built with Plotlay's own engine: the NT
// crocodile capture zones (Parks and Wildlife Commission of the NT, CC BY 4.0) as a data layer keyed by zone, each with
// its captures for every year from 2010 to 2025 linked as a long table, so the time slider steps the years; coloured by
// captures per 100 km² of zone (the zones run from 85 km² to 29,765 km², so a count alone would paint the biggest), on
// Plotlay's Ink map. The zone polygons for codes 1 and 7 carry each other's names in the published
// shapefile (the named creeks of the capture table fall in the other one), so they are joined by where the creeks are.
// The NT-wide zone outside the others is left off the map (its 360 captures are in the tables).
//   node scripts/make_project.mjs <plotlay repo> <build dir>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [PL, B] = process.argv.slice(2);
const imp = (f) => import(pathToFileURL(path.join(PL, f)).href);
const A = await imp('src/core/agent.js'), D = await imp('src/core/datalayers.js'), J = await imp('src/core/datajoin.js'), S = await imp('src/core/datastyle.js'), V = await imp('src/core/views.js');
const csv = (f) => { const [h, ...rs] = fs.readFileSync(path.join(B, f), 'utf8').trim().split(/\r?\n/).map((l) => l.split(',')); return rs.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const N = JSON.parse(fs.readFileSync(path.join(B, 'numbers.json'), 'utf8'));
const zy = csv('tables/zone_year.csv');
const gj = JSON.parse(fs.readFileSync(path.join(B, 'raw/zones_simple.geojson'), 'utf8'));
// shapefile zone name -> the capture table's zone (codes 1 and 7 swapped in the shapefile: see the header)
const GEOM = { 'Upper Harbour': 4, 'Lower Harbour': 3, 'Shoal Bay': 6, 'Outside Management Zone': 1, 'Litchfield': 5, 'Katherine Zone': 2, 'Borroloola': 8, 'Nhulunbuy': 9 };
const NAME = { 1: 'Darwin Management Zone', 2: 'Katherine Zone', 3: 'Lower Harbour', 4: 'Upper Harbour', 5: 'Litchfield', 6: 'Shoal Bay', 8: 'Borroloola', 9: 'Nhulunbuy' };
const key = (c) => `Z${String(c).padStart(2, '0')}`;
const p = A.newProject({ name: `Darwin's crocodile traps: ${N.captures.toLocaleString('en-AU')} captures, ${N.years[0]} to ${N.years[1]}`, lat: -12.5, lng: 130.95, basemap: 'ink' });
const dl = D.createDataLayer(p, { name: 'Crocodile capture zones', prefix: 'Z', digits: 2 });
dl.attribution = 'Crocodile capture zones and captures: Parks and Wildlife Commission of the Northern Territory, NT Crocodile Capture Zones and Daily Count (data.nt.gov.au), CC BY 4.0';
const tot = {}; for (const r of zy) tot[r.zone_code] = (tot[r.zone_code] || 0) + +r.captures;
for (const [n, t] of [['name', 'text'], ['captures_2010_2025', 'number'], ['per_year', 'number'], ['area_km2', 'number'], ['per_100km2_year', 'number']]) D.addField(p, { layer: dl.id, name: n, type: t });
const fr = A.frameOf(p);
const ringArea = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(s / 2); };
const shapes = [], areas = {};
for (const f of gj.features) {
    const code = GEOM[f.properties.zone]; if (!code) continue;
    for (const poly of f.geometry.coordinates) {
        const [outer, ...holes] = poly.map((r) => r.slice(0, -1).map(([lng, lat]) => fr.toM([lat, lng])));
        areas[code] = (areas[code] || 0) + ringArea(outer) - holes.reduce((t, h) => t + ringArea(h), 0);
        shapes.push({ ring: outer, ...(holes.length ? { holes } : {}), key: key(code), props: { name: NAME[code], captures_2010_2025: tot[code], per_year: Math.round(tot[code] / 16 * 10) / 10 } });
    }
}
D.addDataShapes(p, { layer: dl.id, shapes, order: 'as-is', shareKeys: true });
const km2 = (c) => areas[c] / 1e6;
for (const a of D.shapesOf(p, dl)) { const c = +a.data.key.slice(1); a.data.props.area_km2 = Math.round(km2(c) * 10) / 10; a.data.props.per_100km2_year = Math.round(tot[c] / 16 / km2(c) * 1000) / 10; }
const rows = zy.filter((r) => NAME[r.zone_code]).map((r) => ({ zone_key: key(r.zone_code), zone: NAME[r.zone_code], year: `${r.year}-12-31`, captures: +r.captures, per_100km2: Math.round(+r.captures / km2(+r.zone_code) * 1000) / 10 }));
const table = J.tableFromObjects(rows, { name: 'Crocodile captures each year' });
const blob = 'b_ntcroccaptures';
const link = J.linkDataset(p, { layer: dl.id, table, blob, name: 'Captures each year', key: 'zone_key', form: 'long', date: 'year', values: ['captures', 'per_100km2'], period: 'year', source: N.source });
const ds = link.dataset, tables = { [ds.id]: table };
S.setDataStyle(p, { layer: dl.id, by: `data:${ds.id}:per_100km2`, date: '2025', method: 'manual', breaks: [1, 5, 10, 20, 40], palette: 'ylorrd', opacity: 0.8, labels: 'name' }, tables);
dl.style.title = 'Crocodiles caught in the year per 100 km²';
S.setColumnLabels(p, { layer: dl.id, labels: [{ column: 'captures_2010_2025', label: 'Captures, 2010 to 2025' }, { column: 'per_year', label: 'Captures a year (average)' }, { column: 'area_km2', label: 'Zone area (km²)' }, { column: 'per_100km2_year', label: 'Captures a year per 100 km² (average)' }, { column: 'captures', dataset: ds.id, label: 'Crocodiles caught in the year' }, { column: 'per_100km2', dataset: ds.id, label: 'Caught in the year per 100 km²' }] });
p.view = { center: [-12.52, 130.93], zoom: 10 };
const view = (name, note, center, zoom) => V.addView(p, { name, note, mode: 'plan', plan: { center, zoom, basemap: 'ink' } });
view('Darwin Harbour and Shoal Bay', `The four zones round Darwin: ${N.darwin_share_pct}% of the ${N.captures.toLocaleString('en-AU')} captures from 2010 to 2025`, [-12.52, 130.93], 10);
view('Upper Harbour', `West Arm, Woods Inlet, the Elizabeth River and East Arm: ${N.by_zone['Upper Harbour'].toLocaleString('en-AU')} captures, ${N.upper_harbour_2017} of them in 2017`, [-12.52, 130.86], 11.4);
view('Shoal Bay', `Hope Inlet and the creeks off the northern suburbs: ${N.by_zone['Shoal Bay'].toLocaleString('en-AU')} captures`, [-12.30, 130.94], 11.4);
view('The Top End zones', 'Darwin, Litchfield and Katherine: the zones the rangers trap in', [-13.3, 131.5], 8);
delete p.cloud;
const out = path.join(PL, 'templates', 'nt-crocodiles'); fs.mkdirSync(out, { recursive: true });
const rnd = (x) => (Array.isArray(x) ? x.map(rnd) : typeof x === 'number' && !Number.isInteger(x) ? Math.round(x * 1e5) / 1e5 : x);
for (const a of p.annotations) if (a.coords) a.coords = rnd(a.coords);
fs.writeFileSync(path.join(out, 'captures-each-year-table.txt'), J.packTable(table));
fs.writeFileSync(path.join(out, 'project.json'), JSON.stringify({ format: 'map-overlay-project', version: 1, project: p, blobs: { [blob]: 'captures-each-year-table.txt' } }));
N.zone_area_km2 = Object.fromEntries(Object.entries(areas).map(([c, a]) => [NAME[c], Math.round(a / 1e6)]));
N.per_100km2_year = Object.fromEntries(Object.keys(areas).map((c) => [NAME[c], Math.round(tot[c] / 16 / km2(c) * 1000) / 10]));
fs.writeFileSync(path.join(B, 'numbers.json'), JSON.stringify(N, null, 1));
console.log('shapes', D.shapesOf(p, dl).length, 'keys', new Set(D.shapesOf(p, dl).map((a) => a.data.key)).size, 'matched', ds.report?.matched, 'unmatched', ds.report?.unmatched, 'areas', JSON.stringify(N.zone_area_km2), 'size', fs.statSync(path.join(out, 'project.json')).size);
