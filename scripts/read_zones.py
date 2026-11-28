# The NT crocodile capture zones (shapefile, GDA94 geographic) as GeoJSON, read with the standard library only.
import struct, json, zipfile, io, sys
z = zipfile.ZipFile(sys.argv[1]); base = 'Wildlife_CrocCaptureZones/Data/NT_Croc_Capture_Zones'
shp = z.read(base + '.shp'); dbf = z.read(base + '.dbf')
# dbf
n, hlen, rlen = struct.unpack('<xxxxIHH', dbf[:12]); fields = []
for i in range(32, hlen - 1, 32):
    name = dbf[i:i+11].split(b'\0')[0].decode(); fields.append((name, dbf[i+11:i+12].decode(), dbf[i+16]))
recs = []
for r in range(n):
    off = hlen + r * rlen + 1; rec = {}
    for name, t, ln in fields:
        v = dbf[off:off+ln].decode('latin1').strip(); off += ln
        rec[name] = (float(v) if '.' in v else int(v)) if t in 'NF' and v else v
    recs.append(rec)
# shp polygons
feats = []; pos = 100; k = 0
while pos < len(shp):
    num, clen = struct.unpack('>II', shp[pos:pos+8]); body = shp[pos+8:pos+8+clen*2]; pos += 8 + clen*2
    st = struct.unpack('<i', body[:4])[0]
    if st in (5, 15, 25):
        npart, npt = struct.unpack('<ii', body[36:44]); parts = list(struct.unpack('<%di' % npart, body[44:44+4*npart]))
        pts = struct.unpack('<%dd' % (2*npt), body[44+4*npart:44+4*npart+16*npt]); P = [(round(pts[2*i], 6), round(pts[2*i+1], 6)) for i in range(npt)]
        rings = [P[a:b] for a, b in zip(parts, parts[1:] + [npt])]
        geom = {'type': 'Polygon', 'coordinates': rings}
    else: geom = None
    feats.append({'type': 'Feature', 'properties': recs[k], 'geometry': geom}); k += 1
json.dump({'type': 'FeatureCollection', 'features': feats}, open(sys.argv[2], 'w'))
for f in feats: print(f['properties'], len(f['geometry']['coordinates']) if f['geometry'] else None, sum(len(r) for r in f['geometry']['coordinates']))

# rings to MultiPolygons (shapefile outer rings run clockwise, holes anticlockwise), holes put in the outer ring holding them
def area(r): return sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r)))/2
def inside(p, r):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i-1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: c = not c
    return c
def dp(pts, eps):
    if len(pts) < 5: return pts
    keep = [False]*len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts)-1)]
    while st:
        a, b = st.pop(); ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx-ax, by-ay; L = (dx*dx+dy*dy) ** 0.5 or 1e-12; m, mi = 0, -1
        for i in range(a+1, b):
            d = abs(dy*(pts[i][0]-ax)-dx*(pts[i][1]-ay))/L
            if d > m: m, mi = d, i
        if m > eps: keep[mi] = True; st += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]
EPS = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0002     # degrees, about 20 m
MIN = float(sys.argv[4]) if len(sys.argv) > 4 else 2e-7       # square degrees: islands under about 2,500 m2 left out
out = []
for f in feats:
    rings = f['geometry']['coordinates']; outers = [r for r in rings if area(r) < 0]; holes = [r for r in rings if area(r) >= 0]
    polys = [[o] for o in outers]
    for h in holes:
        for p in polys:
            if inside(h[0], p[0]): p.append(h); break
    mp = []
    for p in polys:
        if abs(area(p[0])) < MIN: continue
        ring = lambda r: (lambda m: dp(r[:m+1], EPS) + dp(r[m:], EPS)[1:])(len(r) // 2)   # a closed ring in two halves
        q = [ring(r) for r in p if abs(area(r)) >= MIN]
        q = [r[::-1] for r in q]                     # GeoJSON: outer rings anticlockwise
        if q and len(q[0]) >= 4: mp.append(q)
    out.append({'type': 'Feature', 'properties': {'zone': f['properties']['ZONENAME'], 'code': f['properties']['ZONECODE']}, 'geometry': {'type': 'MultiPolygon', 'coordinates': mp}})
json.dump({'type': 'FeatureCollection', 'features': out}, open(sys.argv[2].replace('.geojson', '_simple.geojson'), 'w'), separators=(',', ':'))
for f in out:
    xs = [p[0] for poly in f['geometry']['coordinates'] for p in poly[0]]; ys = [p[1] for poly in f['geometry']['coordinates'] for p in poly[0]]
    print(f['properties']['zone'], len(f['geometry']['coordinates']), sum(len(r) for poly in f['geometry']['coordinates'] for r in poly), [round(min(xs),2), round(min(ys),2), round(max(xs),2), round(max(ys),2)])
