// Verity Scene - 2.5D isometric projection of the same cm ledger.
// The model keeps writing flat tags; heights, wall cut-aways and body
// shapes are added here, in code. Pure functions, no DOM.
//
// View space: the world is rotated around the window centre in 90 degree
// steps (rot 0..3), then projected with a 2:1 dimetric camera:
//   sx = X - Y        sy = (X + Y) / 2 - Z * KZ
// The camera sits at the +X +Y corner of the rotated frame.

const KZ = 1.2247;      // screen px per cm of height
const SQ = 1.4142;      // radius scale of a sphere / ground circle
const TWO_PI = Math.PI * 2;

export const ISO_DEFS =
    '<radialGradient id="ssph" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".4"/>'
    + '<stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></radialGradient>';

const r1 = n => Math.round(n * 10) / 10;
const pts = a => a.map(p => r1(p[0]) + ',' + r1(p[1])).join(' ');

function hexRGB(c) {
    let m = /^#([0-9a-f]{3})$/i.exec(c);
    if (m) { const h = m[1]; return [0, 1, 2].map(i => parseInt(h[i] + h[i], 16)); }
    m = /^#([0-9a-f]{6})/i.exec(c);
    if (m) { const h = m[1]; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
    return null;
}
function toneHex(c, f) {
    const rgb = hexRGB(c);
    if (!rgb) return null;
    const out = f <= 1 ? rgb.map(v => v * f) : rgb.map(v => v + (255 - v) * (f - 1));
    return '#' + out.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
/** A filled polygon whose colour is `color` times brightness `f` (works for any colour string). */
function face(points, color, f, extra = '') {
    const t = toneHex(color, f);
    if (t) return `<polygon points="${pts(points)}" fill="${t}"${extra}/>`;
    const base = `<polygon points="${pts(points)}" fill="${color}"${extra}/>`;
    if (Math.abs(f - 1) < 0.01) return base;
    const over = f < 1 ? `fill="#000" opacity="${r1((1 - f) * 100) / 100}"` : `fill="#fff" opacity="${r1((f - 1) * 100) / 100}"`;
    return base + `<polygon points="${pts(points)}" ${over}/>`;
}

export function renderIso(items, win, o = {}) {
    const rot = ((o.rot ?? 0) % 4 + 4) % 4;
    const wallMode = o.wallMode || 'cut';
    const cx0 = win.x0 + win.wc / 2, cy0 = win.y0 + win.hc / 2;
    const num = v => parseFloat(v);
    const draws = [];          // { d, z, svg }
    const shadows = [];
    const flat = [];           // markup drawn on the floor, below everything
    const flatTop = [];        // lights, after the tint
    const overlays = [];       // tint, rain
    const heads = [];          // { x, y, z } for speech marks
    let zTop = 150;

    const V = (x, y) => {
        const dx = x - cx0, dy = y - cy0;
        switch (rot) { case 0: return [dx, dy]; case 1: return [-dy, dx]; case 2: return [-dx, -dy]; default: return [dy, -dx]; }
    };
    const P = (X, Y, Z) => [X - Y, (X + Y) * 0.5 - Z * KZ];
    const pw = (x, y, z = 0) => { const [X, Y] = V(x, y); return P(X, Y, z); };

    // ---------- primitives ----------
    function prism(poly, z0, z1, color, op = {}) {
        zTop = Math.max(zTop, z1);
        const vp = poly.map(p => V(p[0], p[1]));
        let ax = 0, ay = 0;
        for (const p of vp) { ax += p[0]; ay += p[1]; }
        ax /= vp.length; ay /= vp.length;
        const tn = op.tone ?? 1;
        let svg = '';
        for (let i = 0; i < vp.length; i++) {
            const p = vp[i], q = vp[(i + 1) % vp.length];
            let nx = q[1] - p[1], ny = -(q[0] - p[0]);
            const len = Math.hypot(nx, ny);
            if (len < 1e-6) continue;
            nx /= len; ny /= len;
            if (nx * ((p[0] + q[0]) / 2 - ax) + ny * ((p[1] + q[1]) / 2 - ay) < 0) { nx = -nx; ny = -ny; }
            if (nx + ny <= 0.02) continue;              // faces away from the camera
            const f = (0.76 + 0.08 * (ny - nx)) * tn;
            const quad = [P(p[0], p[1], z0), P(q[0], q[1], z0), P(q[0], q[1], z1), P(p[0], p[1], z1)];
            svg += face(quad, op.sideColor || color, op.sideColor ? 1 : f,
                op.sideStroke === false ? '' : ' stroke="#000" stroke-opacity=".28" stroke-width=".7" style="vector-effect:non-scaling-stroke"');
        }
        const top = vp.map(p => P(p[0], p[1], z1));
        svg += face(top, op.topColor || color, (op.topColor ? 1 : 1.12) * (tn < 1 ? tn : 1),
            op.noOutline ? '' : ' stroke="#000" stroke-opacity=".35" stroke-width=".8" style="vector-effect:non-scaling-stroke"');
        if (op.opacity) svg = `<g opacity="${op.opacity}">${svg}</g>`;
        draws.push({ d: ax + ay, z: z0, svg });
        if (op.shadow !== false && z0 < 5) {
            const k = Math.min(60, Math.max(6, (op.shadowK ?? z1 * 0.3)));
            shadows.push(`<polygon points="${pts(vp.map(p => P(p[0] + k, p[1] + k, 0)))}" fill="#000" opacity=".22"/>`);
        }
    }
    const rectPoly = (cx, cy, w, h, ang) => {
        const t = (ang || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
        return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([lx, ly]) => [cx + lx * c - ly * s, cy + lx * s + ly * c]);
    };
    /** Rectangular prism; big footprints are cut into tiles so depth sorting stays right. */
    function rectPrism(cx, cy, w, h, ang, z0, z1, color, op = {}) {
        const T = 90;
        const nw = Math.max(1, Math.ceil(w / T)), nh = Math.max(1, Math.ceil(h / T));
        if (nw === 1 && nh === 1) return prism(rectPoly(cx, cy, w, h, ang), z0, z1, color, op);
        const t = (ang || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
        const tw = w / nw, th = h / nh;
        for (let i = 0; i < nw; i++) for (let j = 0; j < nh; j++) {
            const lx = -w / 2 + tw * (i + 0.5), ly = -h / 2 + th * (j + 0.5);
            prism(rectPoly(cx + lx * c - ly * s, cy + lx * s + ly * c, tw + 1, th + 1, ang), z0, z1, color,
                { ...op, noOutline: true, sideStroke: false, shadow: false });
        }
        if (op.shadow !== false && z0 < 5) {
            const vp = rectPoly(cx, cy, w, h, ang).map(p => V(p[0], p[1]));
            const k = Math.min(60, Math.max(6, z1 * 0.3));
            shadows.push(`<polygon points="${pts(vp.map(p => P(p[0] + k, p[1] + k, 0)))}" fill="#000" opacity=".22"/>`);
        }
    }
    function cyl(x, y, r, z0, z1, color, op = {}) {
        const n = r > 30 ? 18 : 12, poly = [];
        for (let i = 0; i < n; i++) poly.push([x + r * Math.cos(TWO_PI * i / n), y + r * Math.sin(TWO_PI * i / n)]);
        prism(poly, z0, z1, color, { sideStroke: false, noOutline: true, ...op });
    }
    function sph(x, y, z, r, color, op = {}) {
        zTop = Math.max(zTop, z + r);
        const [X, Y] = V(x, y), [sx, sy] = P(X, Y, z);
        const ry = r * SQ * (op.squash ?? 1);
        const svg = `<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${r1(r * SQ)}" ry="${r1(ry)}" fill="${color}" stroke="#000" stroke-opacity=".4" stroke-width=".8" style="vector-effect:non-scaling-stroke"/>`
            + `<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${r1(r * SQ)}" ry="${r1(ry)}" fill="url(#ssph)"/>`;
        draws.push({ d: X + Y, z: z - r * 0.2, svg });
    }
    const ellipseShadow = (x, y, r) => {
        const [sx, sy] = pw(x + r * 0.25, y + r * 0.25, 0);
        shadows.push(`<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${r1(r * SQ * 1.1)}" ry="${r1(r * SQ * 0.55)}" fill="#000" opacity=".28"/>`);
    };
    /** Oriented box: length along the facing vector. */
    function boxO(x, y, ang, len, wid, z0, z1, color, op = {}) {
        prism(rectPoly(x, y, wid, len, ang), z0, z1, color, { shadow: false, ...op });
    }
    function stadium(x, y, ang, len, wid, z0, z1, color, op = {}) {
        const t = ang * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
        const rr = wid / 2, half = Math.max(0, len / 2 - rr), poly = [];
        for (let i = 0; i <= 6; i++) { const a = Math.PI + Math.PI * i / 6; poly.push([rr * Math.cos(a), -half + rr * Math.sin(a)]); }
        for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; poly.push([rr * Math.cos(a), half + rr * Math.sin(a)]); }
        prism(poly.map(([lx, ly]) => [x + lx * c - ly * s, y + lx * s + ly * c]), z0, z1, color, { sideStroke: false, ...op });
    }

    // ---------- collect ----------
    const bodies = [];
    const walls = [], opens = [];
    for (const it of items) {
        const v = it.vals;
        switch (it.key) {
            case 'WL': walls.push({ x: num(v[0]), y: num(v[1]), w: num(v[2]), h: num(v[3]), c: v[4] }); break;
            case 'WN': case 'DC': case 'EX': opens.push({ t: it.key, x: num(v[0]), y: num(v[1]), w: num(v[2]), h: num(v[3]), top: it.top }); break;
            case 'TINT': case 'RAIN': overlays.push(it.top); break;
            case 'LT': flatTop.push(it.top); break;
            case 'FL': case 'GRID': case 'EL': case 'RC': case 'PG': case 'LN': case 'PA': case 'DR': case 'MV': case 'RING':
            case 'CN60': case 'CN90': case 'CN120': case 'CN180': case 'CN270': case 'CN360':
                flat.push(it.top); break;
            case 'B': bodiesOrFurniture(it); break;
            default: bodies.push(it);
        }
    }

    // ---------- walls with openings ----------
    const Hfull = 250;
    const halfDiag = (win.wc + win.hc) / 2;
    for (const w of walls) {
        const [X, Y] = V(w.x + w.w / 2, w.y + w.h / 2);
        const dd = (X + Y) / halfDiag;
        let H = Hfull, low = false;
        if (wallMode === 'low') { H = 70; low = true; }
        else if (wallMode === 'cut' && dd > 0.12) { H = 45; low = true; }
        w.low = low;
        const horiz = w.w >= w.h;
        const a0 = horiz ? w.x : w.y, a1 = a0 + (horiz ? w.w : w.h);
        const seg = (s0, s1, z0, z1) => {
            if (s1 - s0 < 0.5) return;
            const len = s1 - s0, thick = horiz ? w.h : w.w;
            const mid = (s0 + s1) / 2, tm = (horiz ? w.y : w.x) + thick / 2;
            rectPrism(horiz ? mid : tm, horiz ? tm : mid, horiz ? len : thick, horiz ? thick : len, 0, z0, z1, w.c, { shadow: false, noOutline: len > 90 });
        };
        const ivs = [];
        if (!low) {
            for (const op of opens) {
                if (!(op.x < w.x + w.w && op.x + op.w > w.x && op.y < w.y + w.h && op.y + op.h > w.y)) continue;
                const oa = horiz ? op.x : op.y, ob = oa + (horiz ? op.w : op.h);
                const a = Math.max(a0, oa), b = Math.min(a1, ob);
                if (b - a > 2) { ivs.push({ a, b, t: op.t }); op.inWall = true; }
            }
        } else {
            for (const op of opens) if (op.x < w.x + w.w && op.x + op.w > w.x && op.y < w.y + w.h && op.y + op.h > w.y) op.onLow = true;
        }
        ivs.sort((p, q) => p.a - q.a);
        let cur = a0;
        for (const iv of ivs) {
            if (iv.a > cur) seg(cur, iv.a, 0, H);
            const s0 = Math.max(cur, iv.a);
            if (iv.t === 'WN') { seg(s0, iv.b, 0, 90); if (H > 210) seg(s0, iv.b, 210, H); }
            else if (H > 205) seg(s0, iv.b, 205, H);
            cur = Math.max(cur, iv.b);
        }
        if (cur < a1) seg(cur, a1, 0, H);
    }
    for (const op of opens) {
        if (op.onLow && !op.inWall) { flat.push(op.top); continue; }
        if (op.t === 'WN') rectPrism(op.x + op.w / 2, op.y + op.h / 2, op.w, op.h, 0, 90, 210, '#8cc4f5', { opacity: 0.5, shadow: false, noOutline: true });
        else if (op.t === 'DC') rectPrism(op.x + op.w / 2, op.y + op.h / 2, op.w, op.h, 0, 0 + 205, '#8b6b43', { shadow: false });
        else flat.push(op.top);
    }

    // ---------- furniture ----------
    function bodiesOrFurniture(it) {
        const [cx, cy, w, h, ang, color, d] = it.vals.map((s, i) => i === 5 ? s : num(s));
        const kind = it.kind;
        const R = (lx, ly) => { const t = ang * Math.PI / 180; return [cx + lx * Math.cos(t) - ly * Math.sin(t), cy + lx * Math.sin(t) + ly * Math.cos(t)]; };
        const small = Math.min(w, h);
        switch (kind) {
            case 'rug': flat.push(it.top); break;
            case 'box': case 'crate': rectPrism(cx, cy, w, h, ang, 0, kind === 'crate' ? 60 : 50, color); break;
            case 'bed': {
                rectPrism(cx, cy, w, h, ang, 0, 35, color, { tone: 0.8 });
                rectPrism(cx, cy, w - 8, h - 8, ang, 35, 50, color, { noOutline: true, shadow: false });
                const [px, py] = R(0, -h / 2 + 22);
                rectPrism(px, py, w * 0.8, 34, ang, 50, 58, '#f0f0f0', { shadow: false });
                break;
            }
            case 'sofa': case 'arm': {
                rectPrism(cx, cy, w, h, ang, 0, 42, color);
                const bt = Math.max(14, h * (kind === 'sofa' ? 0.22 : 0.2));
                const [bx, by] = R(0, -h / 2 + bt / 2);
                rectPrism(bx, by, w, bt, ang, 42, 85, color, { shadow: false });
                if (kind === 'arm' || w > 120) {
                    for (const sgn of [-1, 1]) { const [ax, ay] = R(sgn * (w / 2 - 9), 6); rectPrism(ax, ay, 18, h - bt, ang, 42, 62, color, { shadow: false, tone: 0.9 }); }
                }
                break;
            }
            case 'chair': {
                rectPrism(cx, cy, w, h, ang, 0, 45, color);
                const [bx, by] = R(0, -h / 2 + 3);
                rectPrism(bx, by, w, 6, ang, 45, 90, color, { shadow: false });
                break;
            }
            case 'round': {
                const r = small / 2;
                cyl(cx, cy, r * 0.18, 0, 68, color, { tone: 0.7, shadow: false });
                cyl(cx, cy, r, 68, 75, color, { noOutline: false });
                break;
            }
            case 'table': {
                for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
                    const [lx, ly] = R(sx * (w / 2 - 6), sy * (h / 2 - 6));
                    rectPrism(lx, ly, 6, 6, ang, 0, 68, color, { tone: 0.7, shadow: false });
                }
                rectPrism(cx, cy, w, h, ang, 68, 75, color, { shadow: false });
                shadows.push(`<polygon points="${pts(rectPoly(cx, cy, w, h, ang).map(p => { const [X, Y] = V(p[0] + 14, p[1] + 14); return P(X, Y, 0); }))}" fill="#000" opacity=".2"/>`);
                break;
            }
            case 'cab': case 'app': case 'stove': case 'sink': rectPrism(cx, cy, w, h, ang, 0, 90, color); break;
            case 'shelf': rectPrism(cx, cy, w, h, ang, 0, 180, color); break;
            case 'tub': {
                rectPrism(cx, cy, w, h, ang, 0, 55, '#dfe6ee');
                rectPrism(cx, cy, w - 12, h - 12, ang, 52, 56, '#9fc3e6', { noOutline: true, shadow: false });
                break;
            }
            case 'toilet': {
                rectPrism(cx, cy, w, h * 0.65, ang, 0, 40, '#e8edf2');
                const [bx, by] = R(0, -h / 2 + 8);
                rectPrism(bx, by, w, 14, ang, 40, 75, '#e8edf2', { shadow: false });
                break;
            }
            case 'stairs': {
                const n = 8;
                for (let i = 0; i < n; i++) {
                    const [sx, sy] = R(0, h / 2 - (i + 0.5) * h / n);
                    rectPrism(sx, sy, w, h / n + 0.8, ang, 0, (i + 1) * 25, color, { shadow: false, noOutline: true });
                }
                break;
            }
            case 'plant': {
                cyl(cx, cy, small * 0.22, 0, 28, '#8a5a3b');
                sph(cx, cy, 60, small * 0.42, color); sph(cx + small * 0.12, cy - small * 0.08, 85, small * 0.3, color);
                break;
            }
            case 'tree': {
                const r = Math.max(w, h) / 2;
                cyl(cx, cy, Math.max(8, r * 0.14), 0, 170, '#5a4030');
                sph(cx, cy, 175 + r * 0.7, r * 0.82, color);
                sph(cx - r * 0.35, cy + r * 0.2, 165 + r * 0.45, r * 0.6, color);
                sph(cx + r * 0.3, cy - r * 0.25, 190 + r * 0.55, r * 0.55, color);
                ellipseShadow(cx, cy, r * 0.9);
                break;
            }
            case 'bush': { const r = Math.max(w, h) / 2; sph(cx, cy, r * 0.7, r, color, { squash: 0.85 }); ellipseShadow(cx, cy, r * 0.9); break; }
            case 'lamp': {
                cyl(cx, cy, 4, 0, 150, '#2a2a2e', { shadow: false });
                sph(cx, cy, 160, Math.max(10, small / 2), '#ffd98a');
                break;
            }
            case 'fire': {
                cyl(cx, cy, small / 2, 0, 14, color, { tone: 0.6 });
                sph(cx, cy, 24, small * 0.22, '#ff9a3c', { squash: 1.25 });
                break;
            }
            case 'car': {
                rectPrism(cx, cy, w, h, ang, 12, 70, color);
                const [cx2, cy2] = R(0, h * 0.04);
                rectPrism(cx2, cy2, w * 0.88, h * 0.42, ang, 70, 122, color, { sideColor: '#222c3a', topColor: toneHex(color, 0.9) || color, shadow: false });
                for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const [wx, wy] = R(sx * (w / 2 - 6), sy * h * 0.3); cyl(wx, wy, 32, 0, 30, '#16181d', { shadow: false }); }
                break;
            }
            case 'bench': {
                rectPrism(cx, cy, w, h, ang, 38, 44, color, { shadow: false });
                for (const sx of [-1, 1]) { const [lx, ly] = R(sx * (w / 2 - 8), 0); rectPrism(lx, ly, 6, h - 6, ang, 0, 38, color, { tone: 0.7, shadow: false }); }
                break;
            }
            case 'stall': {
                rectPrism(cx, cy, w * 0.9, h * 0.6, ang, 0, 90, color, { tone: 0.85 });
                for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const [px, py] = R(sx * (w / 2 - 4), sy * (h / 2 - 4)); rectPrism(px, py, 5, 5, ang, 0, 205, '#6b5039', { shadow: false }); }
                rectPrism(cx, cy, w, h, ang, 205, 214, color, { shadow: false });
                break;
            }
            case 'well': {
                const r = small / 2;
                cyl(cx, cy, r, 0, 90, color, { tone: 0.9 });
                break;
            }
            default: rectPrism(cx, cy, w, h, ang, 0, 60, color);
        }
    }

    // ---------- bodies ----------
    for (const it of bodies) {
        const v = it.vals, k = it.key;
        const fw = a => { const t = a * Math.PI / 180; return [Math.sin(t), -Math.cos(t)]; };
        const rt = a => { const t = a * Math.PI / 180; return [Math.cos(t), Math.sin(t)]; };
        if (/^P(ST|SE|FS|KN|CR|BN|CW)$/.test(k)) {
            const [x, y, ang] = [num(v[0]), num(v[1]), num(v[2])], col = v[3], u = num(v[4]), ar = num(v[5]), ac = v[6];
            const [fx, fy] = fw(ang);
            const at = (f, s = 0) => { const [rx, ry] = rt(ang); return [x + fx * f + rx * s, y + fy * f + ry * s]; };
            const leg = 0.78;
            ellipseShadow(x, y, 24 * u);
            let headC = 160 * u, headF = 0, top = 170 * u;
            const legs = z1 => { for (const sd of [-9, 9]) { const [lx, ly] = at(0, sd * u); cyl(lx, ly, 8 * u, 0, z1, col, { tone: leg, shadow: false }); } };
            const torso = (xo, zb, zt, arms = true) => {
                const [tx, ty] = at(xo);
                cyl(tx, ty, 16 * u, zb, zt - 14 * u, col, { shadow: false });
                boxO(tx, ty, ang, 20 * u, 46 * u, zt - 22 * u, zt, col, { shadow: false });
                if (arms) for (const sd of [-1, 1]) { const [ax, ay] = at(xo, sd * 25 * u); cyl(ax, ay, 5.5 * u, zt - 62 * u, zt - 8 * u, col, { tone: 0.9, shadow: false }); }
            };
            switch (k) {
                case 'PST': legs(88 * u); torso(0, 86 * u, 148 * u); break;
                case 'PSE': {
                    const [tx, ty] = at(22 * u); boxO(tx, ty, ang, 44 * u, 26 * u, 46 * u, 60 * u, col, { tone: leg });
                    for (const sd of [-1, 1]) { const [kx, ky] = at(40 * u, sd * 9 * u); cyl(kx, ky, 6.5 * u, 0, 48 * u, col, { tone: leg, shadow: false }); }
                    torso(0, 54 * u, 114 * u); headC = 125 * u; top = 136 * u; break;
                }
                case 'PFS': {
                    const [tx, ty] = at(32 * u); boxO(tx, ty, ang, 66 * u, 28 * u, 0, 13 * u, col, { tone: leg });
                    torso(0, 8 * u, 70 * u); headC = 81 * u; top = 92 * u; break;
                }
                case 'PKN': {
                    const [bx, by] = at(-20 * u); boxO(bx, by, ang, 44 * u, 26 * u, 0, 11 * u, col, { tone: leg });
                    for (const sd of [-1, 1]) { const [kx, ky] = at(0, sd * 9 * u); cyl(kx, ky, 8 * u, 8 * u, 56 * u, col, { tone: leg, shadow: false }); }
                    torso(0, 54 * u, 116 * u); headC = 127 * u; top = 138 * u; break;
                }
                case 'PCR': {
                    for (const sd of [-1, 1]) { const [kx, ky] = at(0, sd * 10 * u); cyl(kx, ky, 10 * u, 0, 46 * u, col, { tone: leg, shadow: false }); }
                    torso(7 * u, 40 * u, 98 * u); headC = 109 * u; headF = 10 * u; top = 120 * u; break;
                }
                case 'PBN': {
                    legs(88 * u);
                    const [qx, qy] = at(28 * u); boxO(qx, qy, ang, 62 * u, 40 * u, 84 * u, 108 * u, col, { shadow: false });
                    headC = 104 * u; headF = 66 * u; top = 116 * u; break;
                }
                case 'PCW': {
                    for (const [f, sd] of [[-26, -11], [-26, 11], [22, -13], [22, 13]]) { const [lx, ly] = at(f * u, sd * u); cyl(lx, ly, 6.5 * u, 0, 40 * u, col, { tone: leg, shadow: false }); }
                    const [qx, qy] = at(0); boxO(qx, qy, ang, 64 * u, 34 * u, 38 * u, 62 * u, col, { shadow: false });
                    headC = 58 * u; headF = 44 * u; top = 70 * u; break;
                }
            }
            const [hx, hy] = at(headF);
            sph(hx, hy, headC, 10.5 * u, col);
            // nose cue on the head
            const [nx, ny] = at(headF + 9 * u);
            sph(nx, ny, headC - 1 * u, 3.2 * u, '#0d0f14');
            heads.push({ x, y, z: top });
            // facing arrow on the floor, in front of the feet
            flat.push(`<g transform="translate(${x} ${y}) rotate(${ang})"><g transform="translate(0 ${-(30 * u + 6)}) scale(${ar * Math.max(0.6, u)})"><path d="M-13 0L0 -22L13 0L0 -7Z" fill="${ac}" stroke="#0d0f14" stroke-width="1.5" stroke-linejoin="round" style="vector-effect:non-scaling-stroke"/></g></g>`);
        } else if (/^PL[YSC]$/.test(k)) {
            const [x, y, ang] = [num(v[0]), num(v[1]), num(v[2])], col = v[3], H = num(v[4]), ar = num(v[5]), ac = v[6];
            const len = k === 'PLC' ? 0.6 * H : H, wid = 0.27 * H, th = k === 'PLY' ? 0.13 * H : k === 'PLS' ? 0.19 * H : 0.2 * H;
            const [fx, fy] = [Math.sin(ang * Math.PI / 180), -Math.cos(ang * Math.PI / 180)];
            stadium(x, y, ang, len, wid, 0, th, col);
            sph(x + fx * (len / 2 - wid * 0.38), y + fy * (len / 2 - wid * 0.38), th + wid * 0.2, wid * 0.4, col);
            heads.push({ x, y, z: th + wid * 0.6 });
            flat.push(`<g transform="translate(${x} ${y}) rotate(${ang})"><g transform="translate(0 ${-(len / 2 + 8)}) scale(${ar})"><path d="M-13 0L0 -22L13 0L0 -7Z" fill="${ac}" stroke="#0d0f14" stroke-width="1.5" stroke-linejoin="round" style="vector-effect:non-scaling-stroke"/></g></g>`);
        } else if (/^QD[LS]?$/.test(k)) {
            const [x, y, ang] = [num(v[0]), num(v[1]), num(v[2])], col = v[3], L = num(v[4]), wh = num(v[5]), ar = num(v[6]), ac = v[7];
            const [fx, fy] = [Math.sin(ang * Math.PI / 180), -Math.cos(ang * Math.PI / 180)];
            const [rx, ry] = [Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)];
            const W = Math.max(0.12 * L, 2 * wh * L);
            ellipseShadow(x, y, L * 0.38);
            let top;
            if (k === 'QD') {
                for (const [f, s] of [[-0.3, -1], [-0.3, 1], [0.28, -1], [0.28, 1]]) cyl(x + fx * f * L + rx * s * W * 0.36, y + fy * f * L + ry * s * W * 0.36, Math.max(2, 0.05 * L), 0, 0.3 * L, col, { tone: 0.75, shadow: false });
                stadium(x - fx * 0.02 * L, y - fy * 0.02 * L, ang, 0.7 * L, W, 0.27 * L, 0.55 * L, col, { shadow: false });
                sph(x + fx * 0.42 * L, y + fy * 0.42 * L, 0.6 * L, 0.11 * L, col); top = 0.7 * L;
                boxO(x - fx * 0.46 * L, y - fy * 0.46 * L, ang, 0.2 * L, 0.04 * L, 0.45 * L, 0.5 * L, col, { tone: 0.8 });
            } else if (k === 'QDL') {
                stadium(x - fx * 0.04 * L, y - fy * 0.04 * L, ang, 0.7 * L, W, 0, 0.24 * L, col);
                sph(x + fx * 0.4 * L, y + fy * 0.4 * L, 0.2 * L, 0.1 * L, col); top = 0.3 * L;
            } else {
                stadium(x - fx * 0.18 * L, y - fy * 0.18 * L, ang, 0.34 * L, W * 1.05, 0, 0.3 * L, col);
                cyl(x + fx * 0.1 * L, y + fy * 0.1 * L, Math.max(3, W * 0.38), 0, 0.5 * L, col, { shadow: false });
                sph(x + fx * 0.14 * L, y + fy * 0.14 * L, 0.56 * L, 0.1 * L, col); top = 0.66 * L;
            }
            heads.push({ x, y, z: top });
            flat.push(`<g transform="translate(${x} ${y}) rotate(${ang})"><g transform="translate(0 ${-(0.58 * L + 6)}) scale(${ar})"><path d="M-13 0L0 -22L13 0L0 -7Z" fill="${ac}" stroke="#0d0f14" stroke-width="1.5" stroke-linejoin="round" style="vector-effect:non-scaling-stroke"/></g></g>`);
        } else if (k === 'SN') {
            const col = v[0], th = num(v[1]), pathd = v[3], hx = num(v[4]), hy = num(v[5]), ang = num(v[6]), hr = num(v[7]), ar = num(v[8]), ac = v[9];
            const nums = (pathd.match(/-?\d*\.?\d+/g) || []).map(Number), P2 = [];
            for (let i = 0; i + 1 < nums.length; i += 2) P2.push([nums[i], nums[i + 1]]);
            let dsum = 0, line = '';
            const z = Math.max(1, th / 2);
            const sp = P2.map(p => pw(p[0], p[1], z));
            if (sp.length > 1) {
                const dpath = 'M' + sp.map(p => r1(p[0]) + ' ' + r1(p[1])).join('L');
                line = `<path d="${dpath}" fill="none" stroke="#0d0f14" stroke-width="${r1(th * SQ + 3)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".85"/>`
                    + `<path d="${dpath}" fill="none" stroke="${col}" stroke-width="${r1(th * SQ)}" stroke-linecap="round" stroke-linejoin="round"/>`
                    + `<path d="${dpath}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="${r1(th * SQ * 0.3)}" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 ${-r1(th * 0.25)})"/>`;
                for (const p of P2) { const [X, Y] = V(p[0], p[1]); dsum += X + Y; }
                draws.push({ d: dsum / P2.length, z: 0, svg: line });
                shadows.push(`<path d="M${sp.map(p => r1(p[0] + 3) + ' ' + r1(p[1] + 3)).join('L')}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="${r1(th * SQ)}" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 ${r1(z * KZ)})"/>`);
            }
            sph(hx, hy, hr, hr, col);
            heads.push({ x: hx, y: hy, z: hr * 2 });
            flat.push(`<g transform="translate(${hx} ${hy}) rotate(${ang})"><g transform="translate(0 ${-(hr + 10)}) scale(${ar})"><path d="M-13 0L0 -22L13 0L0 -7Z" fill="${ac}" stroke="#0d0f14" stroke-width="1.5" stroke-linejoin="round" style="vector-effect:non-scaling-stroke"/></g></g>`);
        } else if (k === 'WNG') {
            const [x, y, ang] = [num(v[0]), num(v[1]), num(v[2])], col = v[3], hs = num(v[4]);
            const t = ang * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
            const L = (lx, ly) => pw(x + (lx * c - ly * s) * hs, y + (lx * s + ly * c) * hs, 105);
            const left = [[-.1, -.05], [-1, -.4], [-.8, .5], [-.08, .3]], right = [[.1, -.05], [1, -.4], [.8, .5], [.08, .3]];
            const [X, Y] = V(x, y);
            draws.push({ d: X + Y - 3, z: 100, svg: [left, right].map(w => `<polygon points="${pts(w.map(p => L(p[0], p[1])))}" fill="${col}" fill-opacity=".72" stroke="#000" stroke-opacity=".3" stroke-width=".8" style="vector-effect:non-scaling-stroke"/>`).join('') });
            ellipseShadow(x, y, hs * 0.5);
        } else if (k === 'BUG') {
            const [x, y, ang] = [num(v[0]), num(v[1]), num(v[2])], col = v[3], L = num(v[4]);
            const t = ang * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
            let legs = '';
            for (const ly of [-0.1, 0, 0.1]) for (const sx of [-1, 1]) {
                const a = pw(x + (0 * c - ly * L * s), y + (0 * s + ly * L * c), 0.1 * L), b = pw(x + (sx * 0.5 * L * c - (ly * 2.2) * L * s), y + (sx * 0.5 * L * s + (ly * 2.2) * L * c), 0);
                legs += `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
            }
            const [X, Y] = V(x, y);
            draws.push({ d: X + Y, z: 0, svg: `<path d="${legs}" fill="none" stroke="#0d0f14" stroke-width="1.5" style="vector-effect:non-scaling-stroke"/>` });
            sph(x, y, 0.16 * L, 0.2 * L, col, { squash: 0.9 });
            ellipseShadow(x, y, 0.3 * L);
        } else if (k === 'BLOB') {
            const [x, y] = [num(v[0]), num(v[1])], col = v[2], R = num(v[3]);
            sph(x, y, R * 0.45, R, col, { squash: 0.85 });
            ellipseShadow(x, y, R * 0.9);
        } else if (k === 'DOT') {
            const [sx, sy] = pw(num(v[0]), num(v[1]), 0);
            const [dX, dY] = V(num(v[0]), num(v[1]));
            draws.push({ d: dX + dY, z: 0, svg: `<path d="M${r1(sx)} ${r1(sy)}h.01" stroke="${v[2]}" stroke-width="6" stroke-linecap="round" style="vector-effect:non-scaling-stroke"/>` });
        } else if (k === 'SPK') {
            const [x, y] = [num(v[0]), num(v[1])], col = v[2], u = num(v[3]);
            let z = 195 * u;
            let best = 3600;
            for (const h of heads) { const dd = (h.x - x) ** 2 + (h.y - y) ** 2; if (dd < best) { best = dd; z = h.z; } }
            const [sx, sy] = pw(x, y, z);
            const [X, Y] = V(x, y);
            draws.push({ d: 1e9, z: 0, svg: `<g transform="translate(${r1(sx)} ${r1(sy)}) scale(${r1(u * 1.15)})"><path d="M-7 -4Q0 -10 7 -4M-11 -8Q0 -17 11 -8" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" style="vector-effect:non-scaling-stroke"/></g>` });
        }
    }

    // ---------- assemble ----------
    const w2 = (win.wc), h2 = (win.hc);
    const swap = rot % 2 === 1;
    const ww = swap ? h2 : w2, hh = swap ? w2 : h2;
    const corners = [[-ww / 2, -hh / 2], [ww / 2, -hh / 2], [ww / 2, hh / 2], [-ww / 2, hh / 2]].map(c => P(c[0], c[1], 0));
    const margin = (ww + hh) * 0.03;
    const vb = {
        x: -(ww + hh) / 2 - margin,
        y: -(ww + hh) / 4 - zTop * KZ - margin,
        w: ww + hh + 2 * margin,
        h: (ww + hh) / 2 + zTop * KZ + 2 * margin,
    };
    draws.sort((a, b) => (a.d - b.d) || (a.z - b.z));
    const ground = `<polygon points="${pts(corners)}" fill="${o.ground || '#20242f'}" stroke="#000" stroke-opacity=".5" stroke-width="1" style="vector-effect:non-scaling-stroke"/>`;
    const fg = `<g transform="matrix(1 .5 -1 .5 0 0)"><g transform="rotate(${rot * 90}) translate(${-cx0} ${-cy0})">`;
    const inner = ISO_DEFS_WRAP(ground
        + fg + flat.join('') + '</g></g>'
        + shadows.join('')
        + draws.map(d => d.svg).join('')
        + overlays.join('')
        + fg + flatTop.join('') + '</g></g>');
    // north arrow direction in screen space (for the header)
    const [nx, ny] = (() => { const [X, Y] = V(cx0, cy0 - 100); return P(X, Y, 0); })();
    const northDeg = Math.round(Math.atan2(nx, -ny) * 180 / Math.PI);
    return { inner, vb, barUnits: 100 * Math.sqrt(1.25), northDeg };
}

function ISO_DEFS_WRAP(s) { return `<defs>${ISO_DEFS}</defs>` + s; }
