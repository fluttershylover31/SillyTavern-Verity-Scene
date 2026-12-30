// Full-screen viewer: pan / pinch-zoom on the SVG viewBox. No dependencies.
import { renderBlock, esc } from './render.js';

export function openOverlay(title, labels, buildBody, onClose) {
    const ov = document.createElement('div');
    ov.className = 'vsm-overlay';
    ov.innerHTML = `<div class="vsm-ov-bar"><span class="vsm-ov-title">${esc(title)}</span><span class="vsm-ov-extra"></span><button class="vsm-ov-btn vsm-ov-close" type="button">✕</button></div>`;
    document.body.appendChild(ov);
    const close = () => { document.removeEventListener('keydown', onKey, true); ov.remove(); onClose && onClose(); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    ov.querySelector('.vsm-ov-close').addEventListener('click', close);
    buildBody(ov);
    return { ov, close };
}

export function openViewer(text, S, labels, onChange) {
    // S: live state object { view, rot, wallMode, autoArrow }
    let cleanup = null;
    const { ov, close } = openOverlay(labels.title, labels, () => {}, () => cleanup && cleanup());
    const bar = ov.querySelector('.vsm-ov-extra');
    const body = document.createElement('div'); body.className = 'vsm-ov-body';
    const foot = document.createElement('div'); foot.className = 'vsm-ov-foot';
    ov.appendChild(body); ov.appendChild(foot);

    const mkBtn = (txt, title, fn) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'vsm-ov-btn'; b.textContent = txt; b.title = title;
        b.addEventListener('click', fn); bar.appendChild(b); return b;
    };
    let vb = null, base = null, svg = null, ro = null;

    function paint(keepView) {
        const r = renderBlock(text, { autoArrow: S.autoArrow, labels, view: S.view, rot: S.rot, wallMode: S.wallMode });
        const tmp = document.createElement('div'); tmp.innerHTML = r.html;
        const newSvg = tmp.querySelector('svg.vsm-svg');
        const legend = tmp.querySelector('.vsm-legend');
        const head = tmp.querySelector('.vsm-head');
        const label = head?.querySelector('.vsm-label')?.textContent || '';
        ov.querySelector('.vsm-ov-title').textContent = label || labels.title;
        newSvg.removeAttribute('width'); newSvg.setAttribute('class', '');
        const prev = vb;
        base = [+newSvg.dataset.vbx, +newSvg.dataset.vby, +newSvg.dataset.vbw, +newSvg.dataset.vbh];
        vb = keepView && prev ? prev : base.slice();
        body.replaceChildren(newSvg); svg = newSvg; apply();
        foot.replaceChildren(); if (legend) foot.appendChild(legend);
        // scale bar lives in the header; show it as a small overlay in the viewer
        const sc = head?.querySelector('.vsm-scale'); const nz = head?.querySelector('.vsm-north');
        const hud = document.createElement('div');
        hud.style.cssText = 'position:absolute;left:10px;bottom:8px;display:flex;gap:12px;align-items:center;color:#d8dce8;font-size:12px;pointer-events:none;text-shadow:0 0 4px #000';
        if (sc) hud.appendChild(sc); if (nz) hud.appendChild(nz);
        body.appendChild(hud); r._hud = hud; hudRef = { sc: sc?.querySelector('.vsm-bar'), units: +newSvg.dataset.units };
        syncBar();
    }
    let hudRef = null;
    function apply() { svg.setAttribute('viewBox', vb.map(n => +n.toFixed(2)).join(' ')); syncBar(); }
    function syncBar() {
        if (!hudRef || !hudRef.sc || !svg) return;
        const w = svg.getBoundingClientRect().width || 1;
        const pxPerUnit = Math.min(w / vb[2], (svg.getBoundingClientRect().height || 1) / vb[3]);
        hudRef.sc.style.width = Math.max(4, Math.min(w * 0.5, hudRef.units * pxPerUnit)) + 'px';
    }
    function clampView() {
        const [bx, by, bw, bh] = base;
        vb[2] = Math.min(Math.max(vb[2], bw / 12), bw * 2.5);
        vb[3] = vb[2] * (bh / bw);
        vb[0] = Math.min(Math.max(vb[0], bx - bw), bx + bw);
        vb[1] = Math.min(Math.max(vb[1], by - bh), by + bh);
    }
    function zoomAt(f, cx, cy) { // f>1 zooms in; cx,cy in client px
        const rect = svg.getBoundingClientRect();
        const scale = Math.min(rect.width / vb[2], rect.height / vb[3]);
        const offx = (rect.width - vb[2] * scale) / 2, offy = (rect.height - vb[3] * scale) / 2;
        const wx = vb[0] + (cx - rect.left - offx) / scale, wy = vb[1] + (cy - rect.top - offy) / scale;
        const nw = vb[2] / f, nh = vb[3] / f;
        vb[0] = wx - (wx - vb[0]) / f; vb[1] = wy - (wy - vb[1]) / f; vb[2] = nw; vb[3] = nh;
        clampView(); apply();
    }

    function rebuildBar() { bar.replaceChildren(); mkBtn(S.view === 'iso' ? '2D' : '3D', labels.view, () => { S.view = S.view === 'iso' ? 'top' : 'iso'; onChange && onChange(); rebuildBar(); paint(false); });
        if (S.view === 'iso') {
            mkBtn('⟳', labels.rotate, () => { S.rot = (S.rot + 1) % 4; onChange && onChange(); paint(false); });
            mkBtn('▭', labels.walls, () => { S.wallMode = ({ cut: 'low', low: 'full', full: 'cut' })[S.wallMode] || 'cut'; onChange && onChange(); paint(true); });
        }
        mkBtn('＋', '+', () => { const r = svg.getBoundingClientRect(); zoomAt(1.4, r.left + r.width / 2, r.top + r.height / 2); });
        mkBtn('－', '−', () => { const r = svg.getBoundingClientRect(); zoomAt(1 / 1.4, r.left + r.width / 2, r.top + r.height / 2); });
        mkBtn('◎', 'reset', () => { vb = base.slice(); apply(); });
    }
    bar.replaceChildren(); rebuildBar(); paint(false);

    // pointer handling (delegated to the body so it survives repaints)
    const ptrs = new Map(); let last = null, lastTap = 0;
    body.addEventListener('pointerdown', e => {
        body.setPointerCapture?.(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); last = null;
        const now = Date.now(); if (ptrs.size === 1 && now - lastTap < 300) { vb = base.slice(); apply(); } lastTap = now;
    });
    body.addEventListener('pointermove', e => {
        if (!ptrs.has(e.pointerId)) return;
        const prev = ptrs.get(e.pointerId); const cur = [e.clientX, e.clientY];
        if (ptrs.size === 1) {
            const rect = svg.getBoundingClientRect(); const scale = Math.min(rect.width / vb[2], rect.height / vb[3]);
            vb[0] -= (cur[0] - prev[0]) / scale; vb[1] -= (cur[1] - prev[1]) / scale; clampView(); apply();
        } else if (ptrs.size === 2) {
            const other = [...ptrs.entries()].find(([id]) => id !== e.pointerId)[1];
            const d0 = Math.hypot(prev[0] - other[0], prev[1] - other[1]); const d1 = Math.hypot(cur[0] - other[0], cur[1] - other[1]);
            if (d0 > 0 && d1 > 0) zoomAt(d1 / d0, (cur[0] + other[0]) / 2, (cur[1] + other[1]) / 2);
        }
        ptrs.set(e.pointerId, cur);
    });
    const up = e => { ptrs.delete(e.pointerId); };
    body.addEventListener('pointerup', up); body.addEventListener('pointercancel', up);
    body.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
    ro = new ResizeObserver(() => syncBar()); ro.observe(body);
    cleanup = () => ro.disconnect();
    return { close };
}
