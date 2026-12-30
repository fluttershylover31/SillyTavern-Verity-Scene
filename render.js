// Verity Scene - map renderer. Pure functions: block text in, HTML string out.
// No SillyTavern imports and no DOM access, so it can be tested anywhere.
//
// SAFETY: every value that reaches the markup passes through a validator
// (number, colour, path, ...) or is HTML-escaped. The output is inserted
// outside SillyTavern's sanitizer, so nothing from the model is ever
// concatenated unchecked.

import { DEFS, TPL } from './templates.js';
import { renderIso } from './iso.js';

const SCHEMA = {
    MAP: 'n n n n n s c', MAPH: 'n n n n n s c',
    GRID: '', RAIN: '',
    WL: 'n n n n c', WN: 'n n n n', DC: 'n n n n', EX: 'n n n n',
    DR: 'n n n n n f n n',
    EL: 'n n n n c o', RC: 'n n n n c o n', PG: 'g c o',
    LN: 'n n n n c n w', PA: 'p c c n o', TINT: 'c o', LT: 'n n n l',
    PST: 'n n n c n n c', PSE: 'n n n c n n c', PFS: 'n n n c n n c', PKN: 'n n n c n n c',
    PCR: 'n n n c n n c', PBN: 'n n n c n n c', PCW: 'n n n c n n c',
    PLY: 'n n n c n n c', PLS: 'n n n c n n c', PLC: 'n n n c n n c',
    QD: 'n n n c n n n c', QDL: 'n n n c n n n c', QDS: 'n n n c n n n c',
    SN: 'c n n p n n n n n c', WNG: 'n n n c n', BUG: 'n n n c n n c',
    BLOB: 'n n c n', DOT: 'n n c',
    CN60: 'n n n c n', CN90: 'n n n c n', CN120: 'n n n c n',
    CN180: 'n n n c n', CN270: 'n n n c n', CN360: 'n n n c n',
    RING: 'n n n n n', SPK: 'n n c n', MV: 'n n n n c n',
};
// B takes a kind first, FL takes a pattern or colour first (handled below).
const B_FIELDS = 'n n n n n c n';
const FL_FIELDS = 'n n n n';
const PATTERNS = ['pwood', 'ptile', 'pstone', 'pcarp', 'pmarble', 'pcobble', 'pgrass', 'proad', 'psand', 'pdirt', 'psnow', 'pwater', 'proof'];
const LIGHTS = ['lamp', 'lampc', 'fire'];
const B_KINDS = Object.keys(TPL).filter(k => k.startsWith('B ')).map(k => k.slice(2));

// Tags with an arrow-boost field, and where it sits: [AR index, size index, size multiplier]
const ARROW = {
    PST: [5, 4, 170], PSE: [5, 4, 170], PFS: [5, 4, 170], PKN: [5, 4, 170],
    PCR: [5, 4, 170], PBN: [5, 4, 170], PCW: [5, 4, 170],
    PLY: [5, 4, 1], PLS: [5, 4, 1], PLC: [5, 4, 1],
    QD: [6, 4, 1], QDL: [6, 4, 1], QDS: [6, 4, 1], BUG: [5, 4, 1],
};

const ENT = [[/&amp;/g, '&'], [/&lt;/g, '<'], [/&gt;/g, '>'], [/&quot;/g, '"'], [/&#0?39;/g, "'"]];
export function esc(s) {
    let t = String(s ?? '');
    for (const [re, to] of ENT) t = t.replace(re, to);
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------- validators: return a clean string, or null when the value is unusable ----------
function vNum(v) {
    const m = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/i.exec(v);
    if (!m) return null;
    const x = parseFloat(m[1]);
    if (!Number.isFinite(x) || Math.abs(x) > 1e6) return null;
    return String(+x.toFixed(3));
}
function vOpacity(v) {
    const n = vNum(v);
    if (n === null) return null;
    return String(Math.min(1, Math.max(0, +n)));
}
function vColor(v) {
    const t = v.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(t)) return t;
    if (/^rgba?\(\s*[\d.\s,%]+\)$/.test(t)) return t;
    if (/^[a-zA-Z]{3,24}$/.test(t)) return t.toLowerCase();
    return null;
}
function vPath(v) { const t = v.trim(); return /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]{1,3000}$/.test(t) ? t : null; }
function vPoints(v) { const t = v.trim(); return /^[0-9eE.,\s+-]{3,2000}$/.test(t) ? t : null; }
function vDash(v) {
    const t = v.trim();
    if (t === '' || t === '0' || t.toLowerCase() === 'none') return 'none';
    return /^[0-9.]+(?:[ ,]+[0-9.]+){0,5}$/.test(t) ? t : null;
}
function vFlag(v) { const t = v.trim(); return t === '0' || t === '1' ? t : null; }
function vText(v) { const t = v.trim().slice(0, 120); return t; }

const VALIDATE = { n: vNum, o: vOpacity, c: vColor, p: vPath, g: vPoints, w: vDash, f: vFlag, s: vText };

function fill(template, vals) {
    return template.replace(/\$(\d+)/g, (m, d) => vals[+d - 1] ?? '');
}

/** Split a block into tag objects. Tolerant: ignores layout, fences, blank lines. */
export function parseBlock(text) {
    const tags = [];
    const re = /⟦([A-Za-z0-9/]+)((?:\|[^⟧]*)?)⟧/g;
    let m;
    while ((m = re.exec(text)) !== null) {
        const fields = m[2] ? m[2].slice(1).split('|').map(s => s.trim()) : [];
        tags.push({ name: m[1], fields });
    }
    return tags;
}

/**
 * Turn a block's text into a card.
 * Returns { ok, hidden, html, label, wc, hc, x0, y0, warnings, stats }.
 */
export function renderBlock(text, opts = {}) {
    const o = Object.assign({ autoArrow: true, labels: {}, view: 'top', rot: 0, wallMode: 'cut' }, opts);
    const L = o.labels;
    const warnings = [];
    const stats = { tags: 0, drawn: 0, skipped: 0 };
    const tags = parseBlock(text);
    const hidden = tags.length > 0 && tags[0].name === 'MAPH';

    let x0 = 0, y0 = 0, wc = 1000, hc = 800, label = '', ground = '#20242f';
    let sawHeader = false;
    const first = tags.find(t => t.name === 'MAP' || t.name === 'MAPH');
    if (first) {
        sawHeader = true;
        const f = first.fields;
        const nums = [0, 1, 2, 3].map(i => vNum(f[i] ?? ''));
        if (nums.every(n => n !== null)) {
            [x0, y0, wc, hc] = nums.map(Number);
        } else {
            warnings.push('MAP window is invalid, default window used');
        }
        label = vText(f[5] ?? '');
        ground = vColor(f[6] ?? '') ?? ground;
    } else {
        warnings.push('no MAP header tag, default window used');
    }
    if (!(wc >= 100 && wc <= 100000) || !(hc >= 100 && hc <= 100000)) {
        warnings.push(`window size out of range (${wc} x ${hc}), clamped`);
        wc = Math.min(100000, Math.max(100, wc || 1000));
        hc = Math.min(100000, Math.max(100, hc || 800));
    }
    const S = wc / 400;

    const layers = [];
    const items = [];
    const legend = [];
    let inLegend = false;

    for (const t of tags) {
        if (t.name === 'MAP' || t.name === 'MAPH' || t.name === '/MAP') continue;
        stats.tags++;
        if (t.name === '/SVG') { inLegend = true; continue; }
        if (t.name === 'LG' || t.name === 'OB' || t.name === 'KEY') {
            inLegend = true;
            const f = t.fields;
            if (t.name === 'LG') {
                const c = vColor(f[0] ?? '') ?? '#cccccc';
                legend.push(`<div class="vsm-lg"><b style="color:${c}">●</b> <b style="color:${c}">${esc(f[1])}</b> · ${esc(f[2])}</div>`);
            } else if (t.name === 'OB') {
                const c = vColor(f[0] ?? '') ?? '#cccccc';
                legend.push(`<span class="vsm-ob"><b style="color:${c}">■</b> ${esc(f[1])}</span>`);
            } else {
                legend.push(`<div class="vsm-key">${esc(f[0])}</div>`);
            }
            stats.drawn++;
            continue;
        }
        if (inLegend) { warnings.push(`${t.name} after the legend started, ignored`); stats.skipped++; continue; }

        let key = t.name, schema, fields = t.fields.slice(), tplKey;
        if (t.name === 'B') {
            const kind = (fields.shift() ?? '').toLowerCase();
            if (!B_KINDS.includes(kind)) { warnings.push(`B: unknown kind "${kind.slice(0, 16)}", skipped`); stats.skipped++; continue; }
            schema = B_FIELDS; tplKey = 'B ' + kind;
        } else if (t.name === 'FL') {
            const first = fields.shift() ?? '';
            if (PATTERNS.includes(first)) { tplKey = 'FL pattern'; fields.unshift(first); }
            else { const c = vColor(first); if (c === null) { warnings.push('FL: bad pattern or colour, skipped'); stats.skipped++; continue; } tplKey = 'FL color'; fields.unshift(c); }
            schema = 'k ' + FL_FIELDS;
        } else if (SCHEMA[t.name] !== undefined) {
            schema = SCHEMA[t.name]; tplKey = t.name;
        } else {
            warnings.push(`unknown tag ${t.name.slice(0, 12)}, skipped`); stats.skipped++; continue;
        }
        const types = schema.split(' ').filter(Boolean);
        if (fields.length < types.length) { warnings.push(`${t.name}: ${fields.length} of ${types.length} fields, skipped`); stats.skipped++; continue; }

        // arrow boost computed here, not by the model
        if (o.autoArrow && ARROW[key]) {
            const [ari, szi, mul] = ARROW[key];
            const size = parseFloat(fields[szi]) * mul;
            if (size > 0) fields[ari] = String(Math.max(1, +(108 * S / size).toFixed(2)));
        }

        const vals = [];
        let bad = null;
        for (let i = 0; i < types.length; i++) {
            const ty = types[i];
            let v;
            if (ty === 'k') v = fields[i];
            else if (ty === 'l') { const k = fields[i].toLowerCase(); v = LIGHTS.includes(k) ? k : null; }
            else v = VALIDATE[ty](fields[i]);
            if (v === null || v === undefined) { bad = `${t.name}: field ${i + 1} ("${String(fields[i]).slice(0, 16)}") invalid`; break; }
            vals.push(v);
        }
        if (bad) { warnings.push(bad + ', skipped'); stats.skipped++; continue; }
        const template = TPL[tplKey];
        if (!template) { warnings.push(`${t.name}: no template`); stats.skipped++; continue; }
        const markup = fill(template, vals);
        layers.push(markup);
        items.push({ key, kind: key === 'B' ? tplKey.slice(2) : '', tpl: tplKey, vals, top: markup });
        stats.drawn++;
    }

    const iso = o.view === 'iso';
    let vbx = x0, vby = y0, vbw = wc, vbh = hc, barUnits = 100, northDeg = 0, body, defs = DEFS;
    if (iso) {
        items.sort((a, b) => (a.key === 'SPK') - (b.key === 'SPK'));
        const r = renderIso(items, { x0, y0, wc, hc }, { rot: o.rot, wallMode: o.wallMode, ground });
        ({ x: vbx, y: vby, w: vbw, h: vbh } = r.vb);
        barUnits = r.barUnits; northDeg = r.northDeg;
        body = `<defs>${DEFS}</defs>` + r.inner;
    } else {
        body = `<defs>${DEFS}</defs><rect x="${x0}" y="${y0}" width="${wc}" height="${hc}" fill="${ground}"/>` + layers.join('');
    }
    const fx = n => String(+(+n).toFixed(2));
    const head = `<div class="vsm-head"><span class="vsm-label">${esc(label)}</span>`
        + `<span class="vsm-scale"><span class="vsm-bar" data-units="${fx(barUnits)}" data-vbw="${fx(vbw)}"></span>1 m</span>`
        + `<span class="vsm-north"><i style="display:inline-block;transform:rotate(${northDeg}deg)">▲</i> N</span>`
        + `<span class="vsm-warn" ${warnings.length ? '' : 'hidden'} title="${esc(warnings.slice(0, 8).join('\n'))}">⚠ ${warnings.length}</span>`
        + `<button class="vsm-view" type="button" title="${esc(L.view || 'Switch view')}">${iso ? '2D' : '3D'}</button>`
        + (iso ? `<button class="vsm-rot" type="button" title="${esc(L.rotate || 'Rotate view')}">⟳</button><button class="vsm-wall" type="button" title="${esc(L.walls || 'Walls')}">▭</button>` : '')
        + `<button class="vsm-zoom" type="button" title="${esc(L.enlarge || 'Enlarge')}">⤢</button></div>`;
    const svg = `<svg class="vsm-svg" viewBox="${fx(vbx)} ${fx(vby)} ${fx(vbw)} ${fx(vbh)}" width="100%" preserveAspectRatio="xMidYMid meet" data-vbx="${fx(vbx)}" data-vby="${fx(vby)}" data-vbw="${fx(vbw)}" data-vbh="${fx(vbh)}" data-units="${fx(barUnits)}">`
        + body + '</svg>';
    const html = head + svg + (legend.length ? `<div class="vsm-legend">${legend.join('')}</div>` : '');
    return { ok: sawHeader || layers.length > 0, hidden, html, label, x0, y0, wc, hc, warnings, stats, view: o.view, rot: o.rot };
}
