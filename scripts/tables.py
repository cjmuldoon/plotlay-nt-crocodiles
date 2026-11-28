# The NT crocodile capture table (NT Crocodile Capture Zones and Daily Count, data.nt.gov.au, CC BY 4.0) into the
# showcase's tables: captures by zone and year, by month, by length, and the numbers the page and video quote.
#   python3 -I scripts/tables.py <build dir>
import openpyxl, zipfile, io, csv, json, sys, collections, os
B = sys.argv[1]
z = zipfile.ZipFile(os.path.join(B, 'raw/Wildlife_CrocCaptureZones.zip'))
wb = openpyxl.load_workbook(io.BytesIO(z.read('Wildlife_CrocCaptureZones/Information/NT Crocodile Capture.xlsx')), read_only=True)
H, *rows = list(wb['Daily capture'].iter_rows(values_only=True))
R = [dict(zip(H, r)) for r in rows if r[1]]
Y0, Y1 = 2010, 2025                        # whole years with steady trapping (2026 is not over)
DARWIN = ['Upper Harbour', 'Lower Harbour', 'Shoal Bay', 'Management Zone']
NAME = {'Management Zone': 'Darwin Management Zone', 'Outside Management Zone': 'Outside the zones'}
ZONES = ['Upper Harbour', 'Lower Harbour', 'Shoal Bay', 'Management Zone', 'Litchfield', 'Katherine Zone', 'Borroloola', 'Nhulunbuy', 'Outside Management Zone']
code = {}
for r in R:
    if r['ZONE_NAME']: code[r['ZONE_NAME']] = r['ZONE_CODE']
yr = [r for r in R if Y0 <= r['DATE_CAPTURED'].year <= Y1]
# every capture, kept plain (no trap coordinates exist in the source)
with open(os.path.join(B, 'tables/captures.csv'), 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['date', 'species', 'method', 'total_length_cm', 'sex', 'region', 'zone', 'zone_code', 'area'])
    for r in R: w.writerow([r['DATE_CAPTURED'].date().isoformat(), r['COMMON_NAME'], r['CAPTURE_METHOD'], r['TOTAL_LENGTH'] if r['TOTAL_LENGTH'] not in (None, '') else '', r['SEX'] or '', r['REGION'] or '', NAME.get(r['ZONE_NAME'], r['ZONE_NAME'] or ''), r['ZONE_CODE'] if r['ZONE_CODE'] is not None else '', r['GROUP_NAME'] or ''])
c = collections.Counter((r['ZONE_NAME'], r['DATE_CAPTURED'].year) for r in yr)
with open(os.path.join(B, 'tables/zone_year.csv'), 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['zone_code', 'zone', 'year', 'captures'])
    for zn in ZONES:
        for y in range(Y0, Y1 + 1): w.writerow([code[zn], NAME.get(zn, zn), y, c[(zn, y)]])
mon = collections.Counter(r['DATE_CAPTURED'].month for r in yr)
MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
with open(os.path.join(B, 'tables/month.csv'), 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['month', 'captures', 'per_year']); [w.writerow([MN[m - 1], mon[m], round(mon[m] / (Y1 - Y0 + 1), 1)]) for m in range(1, 13)]
salt = [r for r in yr if r['COMMON_NAME'] == 'Saltwater Crocodile']
L = [r['TOTAL_LENGTH'] for r in salt if isinstance(r['TOTAL_LENGTH'], (int, float)) and r['TOTAL_LENGTH'] > 0]
BANDS = [(0, 100, 'Under 1 m'), (100, 200, '1 to 2 m'), (200, 300, '2 to 3 m'), (300, 400, '3 to 4 m'), (400, 999, '4 m and over')]
with open(os.path.join(B, 'tables/length.csv'), 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['length', 'saltwater_crocodiles'])
    for a, b, n in BANDS: w.writerow([n, sum(1 for x in L if a <= x < b)])
tot_y = collections.Counter(r['DATE_CAPTURED'].year for r in yr)
dz = sum(1 for r in yr if r['ZONE_NAME'] in DARWIN)
big = max((r for r in R if isinstance(r['TOTAL_LENGTH'], (int, float))), key=lambda r: r['TOTAL_LENGTH'])
N = {
    'source': 'NT Crocodile Capture Zones and Daily Count, Parks and Wildlife Commission of the NT, data.nt.gov.au, CC BY 4.0 (downloaded 28 Nov 2026, records to ' + max(r['DATE_CAPTURED'] for r in R).date().isoformat() + ')',
    'records': len(R), 'first': min(r['DATE_CAPTURED'] for r in R).date().isoformat(), 'last': max(r['DATE_CAPTURED'] for r in R).date().isoformat(),
    'years': [Y0, Y1], 'captures': len(yr), 'per_year': round(len(yr) / (Y1 - Y0 + 1)), 'darwin_four': dz, 'darwin_share_pct': round(100 * dz / len(yr)),
    'by_year': {y: tot_y[y] for y in range(Y0, Y1 + 1)}, 'max_year': max(tot_y, key=tot_y.get), 'min_year': min(tot_y, key=tot_y.get),
    'by_zone': {NAME.get(zn, zn): sum(c[(zn, y)] for y in range(Y0, Y1 + 1)) for zn in ZONES},
    'upper_harbour_2017': c[('Upper Harbour', 2017)],
    'month': {MN[m - 1]: mon[m] for m in range(1, 13)}, 'peak_month': MN[max(mon, key=mon.get) - 1], 'low_month': MN[min(mon, key=mon.get) - 1],
    'saltwater': len(salt), 'freshwater': sum(1 for r in yr if r['COMMON_NAME'] == 'Freshwater Crocodile'), 'salt_with_length': len(L),
    'salt_under_2m_pct': round(100 * sum(1 for x in L if x < 200) / len(L)), 'salt_4m_plus': sum(1 for x in L if x >= 400), 'salt_4m_plus_pct': round(100 * sum(1 for x in L if x >= 400) / len(L), 1),
    'salt_median_cm': sorted(L)[len(L) // 2],
    'trap_pct': round(100 * sum(1 for r in yr if r['CAPTURE_METHOD'] == 'Trap') / len(yr)),
    'longest': {'cm': big['TOTAL_LENGTH'], 'date': big['DATE_CAPTURED'].date().isoformat(), 'area': big['GROUP_NAME']},
    'year_2026_to_sep': sum(1 for r in R if r['DATE_CAPTURED'].year == 2026),
}
json.dump(N, open(os.path.join(B, 'numbers.json'), 'w'), indent=1)
print(json.dumps({k: v for k, v in N.items() if k not in ('by_year',)}, indent=None)[:1500])
