// A saltwater crocodile and an aluminium dinghy (a tinny) as small coloured GLB models, for My objects > Import a 3D model:
// the sizes scene of the nt-crocodiles film. Drawn by rule from a saltwater crocodile's proportions (head about a seventh of
// its length, tail about half), one metre long along x so it is scaled to the length wanted; the dinghy 4.2 m by 1.7 m.
//   node scripts/croc_models.mjs <folder>   -> crocodile.glb, tinny.glb
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(process.argv[2]); fs.mkdirSync(OUT, { recursive: true });
// triangles by colour; points [along, across, up]
const kit = () => { const by = new Map(); const tri = (c, a, b, d) => { if (!by.has(c)) by.set(c, []); by.get(c).push(a, b, d); }; return { by, tri, quad: (c, a, b, d, e) => { tri(c, a, b, d); tri(c, a, d, e); }, n: () => [...by.values()].reduce((s, v) => s + v.length / 3, 0) }; };
// a GLB of them, flat shaded (each triangle its own points), +Y up
function glb(K, file) {
    const prims = [], mats = [], views = [], acc = [], bufs = []; let at = 0;
    for (const [c, pts] of K.by) {
        const f = new Float32Array(pts.length * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; pts.forEach((p, i) => { const q = [p[0], p[2], -p[1]]; for (let k = 0; k < 3; k++) { f[i * 3 + k] = q[k]; lo[k] = Math.min(lo[k], Math.fround(q[k])); hi[k] = Math.max(hi[k], Math.fround(q[k])); } });
        const lin = [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2); mats.push({ name: c, pbrMetallicRoughness: { baseColorFactor: [...lin, 1], metallicFactor: 0, roughnessFactor: 0.8 } });
        bufs.push(Buffer.from(f.buffer)); views.push({ buffer: 0, byteOffset: at, byteLength: f.byteLength }); at += f.byteLength; acc.push({ bufferView: views.length - 1, componentType: 5126, count: pts.length, type: 'VEC3', min: lo, max: hi }); prims.push({ attributes: { POSITION: acc.length - 1 }, material: mats.length - 1 });
    }
    let j = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'Plotlay scripts/croc_models.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: prims }], materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: at }] })); while (j.length % 4) j = Buffer.concat([j, Buffer.from(' ')]);
    const bin = Buffer.concat(bufs), h = Buffer.alloc(12), c1 = Buffer.alloc(8), c2 = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + j.length + 8 + bin.length, 8); c1.writeUInt32LE(j.length, 0); c1.writeUInt32LE(0x4e4f534a, 4); c2.writeUInt32LE(bin.length, 0); c2.writeUInt32LE(0x004e4942, 4);
    fs.writeFileSync(path.join(OUT, file), Buffer.concat([h, c1, j, c2, bin])); console.log(file, K.n(), 'triangles', K.by.size, 'colours');
}
const curve = (T) => (s) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < s) i++; const [a, va] = T[i], [b, vb] = T[i + 1], u = Math.max(0, Math.min(1, (s - a) / (b - a))); return va + (vb - va) * u * u * (3 - 2 * u); };
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
// a limb: a tapered tube through points, each with its radius (up and across)
function limb(K, c, P, n = 8) {
    const rings = P.map(([p, r, flat = 1], i) => { const d = unit(sub(P[Math.min(P.length - 1, i + 1)][0], P[Math.max(0, i - 1)][0])), s = unit(cross(d, [0, 0, 1])), u = cross(s, d); return Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * Math.PI; return add(add(p, s, Math.cos(a) * r), u, Math.sin(a) * r * flat); }); });
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) K.quad(c, rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]);
    const e = P.at(-1)[0]; for (let k = 0; k < n; k++) K.tri(c, rings.at(-1)[k], rings.at(-1)[(k + 1) % n], e);
}
{
    const K = kit(), W = curve([[0, 0.017], [0.008, 0.029], [0.024, 0.037], [0.050, 0.036], [0.080, 0.044], [0.112, 0.055], [0.140, 0.057], [0.170, 0.051], [0.195, 0.051], [0.27, 0.064], [0.36, 0.073], [0.45, 0.063], [0.52, 0.045], [0.62, 0.033], [0.74, 0.022], [0.86, 0.012], [0.95, 0.005], [1, 0.001]]);
    const T = curve([[0, 0.021], [0.015, 0.029], [0.045, 0.026], [0.085, 0.032], [0.115, 0.043], [0.14, 0.046], [0.18, 0.047], [0.26, 0.067], [0.36, 0.077], [0.46, 0.070], [0.53, 0.058], [0.63, 0.047], [0.76, 0.038], [0.88, 0.026], [1, 0.008]]), B = curve([[0, 0.006], [0.1, 0.004], [0.2, 0.003], [0.5, 0.003], [0.7, 0.005], [1, 0.005]]);
    // the way it lies: the trunk straight, the tail swung
    // (afloat it carries its head level: eyes and nostrils at the surface, the snout between them awash)
    const head = (s) => { const k = (a, b) => { const u = Math.max(0, Math.min(1, (b - s) / (b - a))); return u * u * (3 - 2 * u); }; return 0.016 * k(0.15, 0.25) + 0.013 * k(0.0, 0.07); };
    const bend = (s) => { const u = Math.max(0, s - 0.42); return 0.10 * Math.sin(u * 5.6) * Math.min(1, u * 3) - 0.012 * Math.max(0, 0.2 - s) * 5; }, at = (s) => { const e = 1e-3, d = unit([2 * e, bend(s + e) - bend(s - e), 0]); return { o: [s, bend(s), 0], d, side: [-d[1], d[0], 0] }; }, put = (s, y, z) => { const f = at(s); return add(add(f.o, f.side, y), [0, 0, 1], z + head(s)); };
    const DARK = '#55543a', BACK = '#6a6849', SIDE = '#86825f', BAND = '#747052', PALE = '#a9a27c', BELLY = '#cfc6a2', MOUTH = '#26281a', TOOTH = '#eee7d0';
    // the skin: rings round a flat belly and a broad low back
    const N = 86, M = 24, S = Array.from({ length: N + 1 }, (_, i) => (i / N) ** 0.94), ring = (s) => { const w = W(s), t = T(s), b = B(s), zc = b + (t - b) * 0.40; return Array.from({ length: M }, (_, k) => { const a = (k / M) * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a); return put(s, w * Math.sign(c) * Math.abs(c) ** 0.72, q >= 0 ? zc + (t - zc) * q ** (s < 0.55 ? 0.62 : 0.9) : zc - (zc - b) * Math.abs(q) ** 0.45); }); }, R = S.map(ring);
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
        const a = ((k + 0.5) / M) * 360, up = Math.sin(a * Math.PI / 180), s = (S[i] + S[i + 1]) / 2, band = s > 0.2 && Math.sin(s * 62 + 1.6 * Math.sin(k * 1.7) * 0.35) > 0.45;
        const c = up < -0.55 ? BELLY : up < -0.05 ? (s < 0.13 ? PALE : PALE) : s < 0.135 && up < 0.18 ? MOUTH : up < 0.6 ? (band ? BAND : SIDE) : band ? DARK : BACK; K.quad(c, R[i][k], R[i][(k + 1) % M], R[i + 1][(k + 1) % M], R[i + 1][k]);
    }
    { const tip = put(-0.007, 0, 0.012); for (let k = 0; k < M; k++) K.tri(k / M > 0.5 ? PALE : BACK, R[0][(k + 1) % M], R[0][k], tip); }
    // the armour: rows of keeled plates down the back, four bigger ones on the neck
    const zAt = (s, y) => { const w = W(s), t = T(s), b = B(s), zc = b + (t - b) * 0.40, c = Math.min(0.999, Math.abs(y) / w) ** (1 / 0.72); return zc + (t - zc) * Math.sqrt(1 - c * c) ** (s < 0.55 ? 0.62 : 0.9); };
    const plate = (s, y, l, w, h, c) => { const z = zAt(s, y) - 0.0015, p = [put(s - l, y, z), put(s, y - w, zAt(s, y - w * 0.8) - 0.001), put(s + l, y, zAt(s + l, y) - 0.001), put(s, y + w, zAt(s, y + w * 0.8) - 0.001)], top = put(s + l * 0.45, y, z + h); for (let k = 0; k < 4; k++) K.tri(c, p[k], p[(k + 1) % 4], top); };
    for (let s = 0.225, i = 0; s < 0.515; s += 0.0165, i++) for (const f of [0.14, 0.42, 0.68]) for (const m of [-1, 1]) plate(s + (f === 0.42 ? 0.008 : 0), m * f * W(s), 0.0085, 0.0062, f === 0.68 ? 0.004 : 0.0068, i % 4 === 1 ? '#55533a' : '#3b3a28');
    for (const [s, f] of [[0.178, 0.22], [0.178, 0.55], [0.193, 0.25]]) for (const m of [-1, 1]) plate(s, m * f * W(s), 0.010, 0.0085, 0.010, '#35341f');
    // the tail's crests: two rows that meet in one
    const fin = (s, y, l, h) => { const z = zAt(s, y) - 0.002, a = put(s - l, y, z), b = put(s + l, y, z), t = put(s + l * 0.9, y, z + h), o = 0.0022, L = (p, k) => add(p, at(s).side, k * o); K.tri(DARK, L(a, 1), L(b, 1), t); K.tri(DARK, L(b, -1), L(a, -1), t); K.tri(DARK, L(b, 1), L(b, -1), t); K.tri(DARK, L(a, -1), L(a, 1), t); };
    for (let s = 0.525; s < 0.735; s += 0.0145) for (const m of [-1, 1]) fin(s, m * W(s) * (0.62 - (s - 0.525) * 1.9), 0.0075, 0.010 + (s - 0.525) * 0.03);
    for (let s = 0.742; s < 0.975; s += 0.0155) fin(s, 0, 0.0085, 0.020 - (s - 0.742) * 0.035);
    // the legs: short, held out and bent, the elbow back and the knee forward, a foot flat with its toes
    for (const m of [-1, 1]) {
        limb(K, SIDE, [[put(0.248, m * 0.040, 0.030), 0.019, 0.85], [put(0.262, m * 0.076, 0.033), 0.0155], [put(0.268, m * 0.092, 0.030), 0.0130], [put(0.246, m * 0.104, 0.018), 0.0105], [put(0.226, m * 0.112, 0.008), 0.0092, 0.7]]);
        for (const g of [-0.62, -0.28, 0.05, 0.38, 0.75]) limb(K, BAND, [[put(0.228, m * 0.111, 0.0065), 0.0040, 0.8], [put(0.228 - 0.021 * Math.cos(g), m * (0.111 + 0.021 * Math.sin(g)), 0.0040), 0.0028, 0.8], [put(0.228 - 0.030 * Math.cos(g), m * (0.111 + 0.030 * Math.sin(g)), 0.0020), 0.0008]], 5);
        limb(K, SIDE, [[put(0.500, m * 0.030, 0.032), 0.025, 0.9], [put(0.474, m * 0.070, 0.037), 0.0205], [put(0.458, m * 0.092, 0.032), 0.0160], [put(0.486, m * 0.108, 0.019), 0.0125], [put(0.503, m * 0.113, 0.009), 0.0105, 0.7]]);
        for (const g of [-0.45, -0.12, 0.2, 0.55]) limb(K, BAND, [[put(0.500, m * 0.114, 0.0070), 0.0055, 0.7], [put(0.500 - 0.032 * Math.cos(g), m * (0.114 + 0.032 * Math.sin(g)), 0.0040), 0.0038, 0.6], [put(0.500 - 0.047 * Math.cos(g), m * (0.114 + 0.047 * Math.sin(g)), 0.0018), 0.0008]], 5);
        // the eye on its brow, the nostril, and teeth along the jaw
        limb(K, BACK, [[put(0.131, m * 0.0215, 0.0425), 0.0068], [put(0.122, m * 0.0220, 0.0485), 0.0072], [put(0.112, m * 0.0215, 0.0440), 0.0048]], 7);
        limb(K, '#d8a83a', [[put(0.1205, m * 0.0270, 0.0475), 0.0032], [put(0.1200, m * 0.0294, 0.0478), 0.0027]], 6); limb(K, '#14150d', [[put(0.1202, m * 0.0288, 0.0479), 0.0013, 2], [put(0.1200, m * 0.0303, 0.0479), 0.0010, 2]], 5);
        limb(K, DARK, [[put(0.020, m * 0.0105, 0.0265), 0.0055], [put(0.012, m * 0.0110, 0.0310), 0.0038]], 6);
        for (let s = 0.012, i = 0; s < 0.112; s += 0.0085, i++) { const z = B(s) + (T(s) - B(s)) * 0.44, h = i % 3 === 1 ? 0.0062 : 0.0040, d = i % 2 ? 1 : -1; limb(K, TOOTH, [[put(s, m * W(s) * 0.985, z), 0.0013], [put(s, m * (W(s) + 0.0012), z + d * h), 0.0003]], 4); }
    }
    glb(K, 'crocodile.glb');
}
{
    const K = kit(), L = 4.2, SKIN = '#c3cace', IN = '#9aa3a8', DARK = '#6f787d', hw = curve([[0, 0.02], [0.06, 0.26], [0.18, 0.55], [0.38, 0.78], [0.6, 0.85], [1, 0.80]]), keel = curve([[0, 0.34], [0.12, 0.08], [0.3, 0], [1, 0]]), sheer = curve([[0, 0.72], [0.4, 0.60], [1, 0.56]]), N = 22;
    const st = (u, k) => { const w = hw(u) - k, b = keel(u) + k * 1.2, t = sheer(u); return [[L * u, -w, t], [L * u, -w * 0.94, b + 0.20], [L * u, -w * 0.62, b + 0.04], [L * u, 0, b], [L * u, w * 0.62, b + 0.04], [L * u, w * 0.94, b + 0.20], [L * u, w, t]]; };
    for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, A = st(u, 0), B = st(v, 0), a = st(Math.max(0.02, u), 0.03), b = st(Math.max(0.02, v), 0.03); for (let k = 0; k < 6; k++) { K.quad(k === 0 || k === 5 ? SKIN : DARK, A[k], A[k + 1], B[k + 1], B[k]); K.quad(IN, a[k + 1], a[k], b[k], b[k + 1]); } for (const k of [0, 6]) { const o = k ? 1 : -1, r = (P, d, z) => [P[k][0], P[k][1] + o * d, P[k][2] + z]; for (const [c, q] of [['#e3e8ea', [r(A, 0.03, 0.03), r(A, -0.05, 0.03), r(B, -0.05, 0.03), r(B, 0.03, 0.03)]], [SKIN, [r(A, 0.03, -0.03), r(A, 0.03, 0.03), r(B, 0.03, 0.03), r(B, 0.03, -0.03)]]]) K.quad(c, ...(k ? q : [q[0], q[3], q[2], q[1]])); } }
    const box = (c, x0, x1, y0, y1, z0, z1) => { const p = (x, y, z) => [x, y, z]; K.quad(c, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)); K.quad(c, p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0), p(x0, y0, z0)); K.quad(c, p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)); K.quad(c, p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1)); K.quad(c, p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)); K.quad(c, p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)); };
    const T = st(1, 0); for (let k = 1; k < 6; k++) K.tri(SKIN, T[0], T[k + 1], T[k]); box(IN, 1.45, 4.17, -0.46, 0.46, 0.08, 0.115); box(IN, 0.8, 1.45, -0.2, 0.2, 0.08, 0.115);
    for (const u of [0.24, 0.52, 0.80]) box('#d5dadc', L * u - 0.14, L * u + 0.14, -hw(u) + 0.05, hw(u) - 0.05, 0.36, 0.41);
    box('#23272b', 4.16, 4.46, -0.16, 0.16, 0.52, 0.92); box('#1b1e21', 4.26, 4.40, -0.06, 0.06, -0.28, 0.54); box('#c8321d', 4.17, 4.45, -0.165, 0.165, 0.80, 0.85); box('#23272b', 3.62, 4.18, -0.02, 0.02, 0.66, 0.70);
    box('#c8321d', 3.02, 3.42, 0.28, 0.58, 0.09, 0.36); box('#f0eee6', 1.55, 2.05, -0.30, 0.04, 0.09, 0.38);
    glb(K, 'tinny.glb');
}
