// Verity Scene — 2.5D isometric scene map for SillyTavern (map module).
import { renderBlock, esc } from './render.js';
import { openViewer, openOverlay } from './viewer.js';
import { labels as getLabels, STR } from './i18n.js';
import { SAMPLE } from './sample.js';
import * as EN from './prompts/en.js';
import * as TR from './prompts/tr.js';

const MOD = 'verity_scene';
const KEY = 'verity_scene_map';
const DEFAULTS = {
    enabled: true, uiLang: 'auto', draw: true, view: 'iso', rot: 0, wallMode: 'cut', maxWidth: 440, autoArrow: true,
    inject: true, promptLang: 'en', infoLines: false, position: 1, depth: 1, role: 0, keepBlocks: 1, customPrompt: '',
};
const BLOCK_RE = /(?:```[a-z]*[ \t]*\n)?⟦MAPH?[|⟧][\s\S]*?⟦\/MAP⟧(?:[ \t]*\n```)?/g;
const OPEN_RE = /(?:```[a-z]*[ \t]*\n)?⟦MAPH?[|⟧][\s\S]*$/;
const TITLE_RE = /^[ \t]*\*\*▌ 🗺️[^\n]*\n?/gm;

const blocks = new Map();       // key -> block text
const diag = [];                // ring buffer
let ctx = null, S = null, observer = null, scanQueued = false, hooked = false;

function log(msg, level = 'info') {
    diag.push(`${new Date().toISOString().slice(11, 19)} [${level}] ${msg}`);
    if (diag.length > 200) diag.shift();
    if (level === 'error') console.error('[VerityScene]', msg); else console.debug('[VerityScene]', msg);
}
function lang() {
    if (S.uiLang === 'tr' || S.uiLang === 'en') return S.uiLang;
    return /^tr/i.test(navigator.language || '') ? 'tr' : 'en';
}
function L() { return getLabels(lang()); }
function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16) + str.length.toString(16);
}
function save() { ctx.saveSettingsDebounced(); }

// ---------- prompt ----------
function buildPrompt() {
    const P = S.promptLang === 'tr' ? TR : EN;
    let text = S.customPrompt && S.customPrompt.trim() ? S.customPrompt : P.core + (S.infoLines ? '\n' + P.info : '');
    try { text = ctx.substituteParams(text); } catch (e) { log('substituteParams failed: ' + e.message, 'error'); }
    return text;
}
function refreshPrompt() {
    try {
        const on = S.enabled && S.inject;
        ctx.setExtensionPrompt(KEY, on ? buildPrompt() : '', Number(S.position), Number(S.depth), false, Number(S.role));
    } catch (e) { log('setExtensionPrompt failed: ' + e.message, 'error'); }
}

// ---------- message pipeline ----------
function extract(text) {
    let out = text.replace(BLOCK_RE, m => {
        const body = m.replace(/^```[a-z]*[ \t]*\n/, '').replace(/[ \t]*\n```$/, '');
        const key = hash(body);
        blocks.set(key, body);
        const hidden = /^⟦MAPH[|⟧]/.test(body);
        return `\n\nVSMSLOT${hidden ? 'C' : 'S'}${key}END\n\n`;
    });
    out = out.replace(OPEN_RE, '\n\nVSMPENDINGEND\n\n');
    return out.replace(TITLE_RE, '');
}
function onBeforeRegex(mes, c) {
    try {
        if (!S.enabled || c.isUser || c.isSystem || c.isReasoning || typeof mes !== 'string' || !mes.includes('⟦MAP')) return mes;
        return extract(mes);
    } catch (e) { log('extract failed: ' + e.message, 'error'); return mes; }
}
function onAfterMarkdown(html, c) {
    try {
        if (typeof html !== 'string' || !html.includes('VSM')) return html;
        return html
            .replace(/(?:<p>\s*)?VSMSLOT([SC])([0-9a-f]+)END(?:\s*<\/p>)?/g, '<div data-vsm="$2" data-vsm-mode="$1"></div>')
            .replace(/(?:<p>\s*)?VSMPENDINGEND(?:\s*<\/p>)?/g, '<div data-vsm-pending="1"></div>');
    } catch (e) { log('afterMarkdown failed: ' + e.message, 'error'); return html; }
}

// ---------- DOM ----------
function stateOpts() { return { autoArrow: S.autoArrow, labels: L(), view: S.view, rot: S.rot, wallMode: S.wallMode }; }
function note(el, text, pending) {
    el.className = 'vsm-note'; el.textContent = text;
    if (pending) el.setAttribute('data-pending', '1');
}
function paintSlot(el) {
    const mode = el.getAttribute('data-vsm-mode');
    const key = el.getAttribute('data-vsm');
    const text = blocks.get(key);
    if (!text) return;
    if (mode === 'C' && !el.dataset.vsmOpen) {
        note(el, L().hiddenNote, false);
        el.onclick = () => { el.dataset.vsmOpen = '1'; el.onclick = null; paintSlot(el); };
        return;
    }
    if (!S.draw) { el.replaceChildren(); el.style.display = 'none'; return; }
    const r = renderBlock(text, stateOpts());
    el.className = 'vsm-card'; el.onclick = null; el.removeAttribute('data-pending');
    el.style.setProperty('--vsm-max-width', S.maxWidth + 'px');
    el.innerHTML = r.html;
    el.dataset.vsmDone = '1';
    fitBars(el);
    if (r.warnings.length) log(`map ${key}: ${r.warnings.length} warning(s): ${r.warnings.slice(0, 3).join('; ')}`, 'warn');
}
function fitBars(root) {
    root.querySelectorAll('.vsm-bar[data-units]').forEach(bar => {
        const svg = bar.closest('.vsm-card')?.querySelector('svg.vsm-svg');
        if (!svg) return;
        const set = () => {
            const w = svg.getBoundingClientRect().width; if (!w) return;
            const px = (+bar.dataset.units) * w / (+bar.dataset.vbw);
            bar.style.width = Math.max(4, Math.min(w * 0.4, px)) + 'px';
        };
        set();
        if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(set); ro.observe(svg); }
    });
}
function scan() {
    scanQueued = false;
    document.querySelectorAll('[data-vsm]:not([data-vsm-done])').forEach(el => {
        if (el.classList.contains('vsm-note') && el.onclick) return;
        paintSlot(el);
    });
    document.querySelectorAll('[data-vsm-pending]:not(.vsm-note)').forEach(el => note(el, L().pendingNote, true));
}
function queueScan() { if (scanQueued) return; scanQueued = true; requestAnimationFrame(scan); }
function repaintAll() {
    document.querySelectorAll('[data-vsm]').forEach(el => {
        if (el.getAttribute('data-vsm-mode') === 'C' && !el.dataset.vsmOpen) return;
        paintSlot(el);
    });
}
function startObserver() {
    if (observer) return;
    observer = new MutationObserver(queueScan);
    observer.observe(document.getElementById('chat') || document.body, { childList: true, subtree: true });
}

// ---------- clicks on cards ----------
function onClick(e) {
    const card = e.target.closest?.('.vsm-card[data-vsm]');
    if (!card) return;
    const btn = e.target.closest('button');
    const text = blocks.get(card.getAttribute('data-vsm'));
    if (btn?.classList.contains('vsm-view')) { S.view = S.view === 'iso' ? 'top' : 'iso'; save(); repaintAll(); e.stopPropagation(); return; }
    if (btn?.classList.contains('vsm-rot')) { S.rot = (S.rot + 1) % 4; save(); repaintAll(); e.stopPropagation(); return; }
    if (btn?.classList.contains('vsm-wall')) { S.wallMode = ({ cut: 'low', low: 'full', full: 'cut' })[S.wallMode] || 'cut'; save(); repaintAll(); e.stopPropagation(); return; }
    if (btn?.classList.contains('vsm-zoom') || e.target.closest('svg.vsm-svg')) {
        if (text) openViewer(text, S, L(), () => { save(); repaintAll(); });
    }
}

// ---------- interceptor ----------
globalThis.verityScene_interceptor = async function (chat) {
    try {
        if (!S || !S.enabled) return;
        const keep = Math.max(0, Number(S.keepBlocks) || 0);
        let seen = 0, cut = 0;
        for (let i = chat.length - 1; i >= 0; i--) {
            const m = chat[i];
            if (!m || m.is_user || m.is_system || typeof m.mes !== 'string' || !m.mes.includes('⟦MAP')) continue;
            if (seen < keep) { seen++; continue; }
            const mes = m.mes.replace(BLOCK_RE, '').replace(OPEN_RE, '').replace(TITLE_RE, '').replace(/\n{3,}/g, '\n\n').trimEnd();
            chat[i] = { ...m, mes }; cut++;
        }
        if (cut) log(`interceptor: stripped ${cut} old map block(s)`);
    } catch (e) { log('interceptor failed: ' + e.message, 'error'); }
};

// ---------- UI ----------
function promptPopup() {
    openOverlay(L().s_prompt, L(), ov => {
        const d = document.createElement('div'); d.className = 'vsm-ov-scroll';
        const ta = document.createElement('textarea'); ta.readOnly = true; ta.value = buildPrompt();
        d.appendChild(ta); ov.appendChild(d);
    });
}
function diagPopup() {
    openOverlay(L().diagTitle, L(), ov => {
        const d = document.createElement('div'); d.className = 'vsm-ov-scroll';
        const info = [
            `Verity Scene 0.1.0`, `ST: ${ctx.version?.pluginVersion || ctx.version || 'unknown'}`, `UA: ${navigator.userAgent}`,
            `enabled=${S.enabled} draw=${S.draw} inject=${S.inject} view=${S.view} rot=${S.rot} wall=${S.wallMode}`,
            `formatter hooks: ${hooked ? 'ok' : 'NOT registered'}`, `blocks cached: ${blocks.size}`,
            `slots in DOM: ${document.querySelectorAll('[data-vsm]').length}, drawn: ${document.querySelectorAll('[data-vsm-done]').length}`,
            `prompt length: ${buildPrompt().length}`, '', ...diag,
        ].join('\n');
        const ta = document.createElement('textarea'); ta.readOnly = true; ta.value = info;
        const row = document.createElement('div'); row.style.margin = '8px 0';
        const cp = document.createElement('button'); cp.className = 'vsm-ov-btn'; cp.textContent = L().copy;
        cp.onclick = async () => { try { await navigator.clipboard.writeText(info); cp.textContent = L().copied; } catch { ta.select(); document.execCommand('copy'); cp.textContent = L().copied; } };
        row.appendChild(cp); d.appendChild(row); d.appendChild(ta); ov.appendChild(d);
    });
}
function sampleView() {
    openOverlay('Verity Scene — sample', L(), ov => {
        const d = document.createElement('div'); d.className = 'vsm-ov-scroll';
        const key = hash(SAMPLE); blocks.set(key, SAMPLE);
        const el = document.createElement('div'); el.setAttribute('data-vsm', key); el.setAttribute('data-vsm-mode', 'S');
        d.appendChild(el); ov.appendChild(d); paintSlot(el);
    });
}
function settingsHtml() {
    const l = L();
    const opt = (v, txt, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(txt)}</option>`;
    const chk = (id, txt, v) => `<div class="vsm-row"><label><input type="checkbox" data-k="${id}" ${v ? 'checked' : ''}> ${esc(txt)}</label></div>`;
    return `<div class="inline-drawer vsm-settings"><div class="inline-drawer-toggle inline-drawer-header"><b>${esc(l.title)}</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
<div class="inline-drawer-content">
${chk('enabled', l.s_enabled, S.enabled)}${chk('draw', l.s_draw, S.draw)}${chk('inject', l.s_inject, S.inject)}${chk('infoLines', l.s_info, S.infoLines)}${chk('autoArrow', l.s_arrow, S.autoArrow)}
<div class="vsm-row"><label>${esc(l.s_view)}</label><select data-k="view">${opt('iso', l.s_view_iso, S.view)}${opt('top', l.s_view_top, S.view)}</select></div>
<div class="vsm-row"><label>${esc(l.s_wall)}</label><select data-k="wallMode">${opt('cut', l.s_wall_cut, S.wallMode)}${opt('low', l.s_wall_low, S.wallMode)}${opt('full', l.s_wall_full, S.wallMode)}</select></div>
<div class="vsm-row"><label>${esc(l.s_promptLang)}</label><select data-k="promptLang">${opt('en', 'English', S.promptLang)}${opt('tr', 'Türkçe', S.promptLang)}</select></div>
<div class="vsm-row"><label>${esc(l.s_uiLang)}</label><select data-k="uiLang">${opt('auto', 'Auto', S.uiLang)}${opt('en', 'English', S.uiLang)}${opt('tr', 'Türkçe', S.uiLang)}</select></div>
<div class="vsm-row"><label>${esc(l.s_position)}</label><select data-k="position">${opt(1, l.s_pos_chat, S.position)}${opt(0, l.s_pos_prompt, S.position)}${opt(2, l.s_pos_before, S.position)}</select></div>
<div class="vsm-row"><label>${esc(l.s_depth)}</label><input type="number" min="0" max="50" data-k="depth" data-n="1" value="${S.depth}" class="text_pole" style="width:70px"><label>${esc(l.s_role)}</label><select data-k="role">${opt(0, 'system', S.role)}${opt(1, 'user', S.role)}${opt(2, 'assistant', S.role)}</select></div>
<div class="vsm-row"><label>${esc(l.s_keep)}</label><input type="number" min="0" max="10" data-k="keepBlocks" data-n="1" value="${S.keepBlocks}" class="text_pole" style="width:70px"></div>
<div class="vsm-row"><label>${esc(l.s_width)}</label><input type="number" min="240" max="1200" data-k="maxWidth" data-n="1" value="${S.maxWidth}" class="text_pole" style="width:80px"></div>
<h4>${esc(l.s_custom)}</h4><textarea data-k="customPrompt" class="text_pole">${esc(S.customPrompt)}</textarea>
<div class="vsm-row"><div class="menu_button" data-act="sample">${esc(l.s_sample)}</div><div class="menu_button" data-act="prompt">${esc(l.s_prompt)}</div><div class="menu_button" data-act="diag">${esc(l.s_diag)}</div></div>
<div class="vsm-small">${esc(l.note)}</div></div></div>`;
}
function mountSettings() {
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!host) { log('settings container not found', 'error'); return; }
    host.querySelector('.vsm-settings')?.remove();
    const wrap = document.createElement('div'); wrap.innerHTML = settingsHtml(); const root = wrap.firstElementChild; host.appendChild(root);
    root.addEventListener('change', e => {
        const el = e.target.closest('[data-k]'); if (!el) return;
        const k = el.dataset.k;
        let v = el.type === 'checkbox' ? el.checked : el.value;
        if (el.dataset.n || ['position', 'role'].includes(k)) v = Number(v);
        S[k] = v; save(); refreshPrompt();
        if (['view', 'wallMode', 'maxWidth', 'autoArrow', 'draw', 'uiLang', 'enabled'].includes(k)) repaintAll();
        if (k === 'uiLang') mountSettings();
    });
    root.addEventListener('input', e => { if (e.target.dataset?.k === 'customPrompt') { S.customPrompt = e.target.value; save(); refreshPrompt(); } });
    root.addEventListener('click', e => {
        const a = e.target.closest('[data-act]')?.dataset.act;
        if (a === 'sample') sampleView(); else if (a === 'prompt') promptPopup(); else if (a === 'diag') diagPopup();
    });
}

// ---------- slash commands / macro ----------
function registerCommands() {
    try {
        const { SlashCommandParser, SlashCommand } = ctx;
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({ name: 'vsm-sample', helpString: 'Show the Verity Scene sample map.', callback: () => { sampleView(); return ''; } }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({ name: 'vsm-diag', helpString: 'Open the Verity Scene diagnostics.', callback: () => { diagPopup(); return ''; } }));
    } catch (e) { log('slash commands failed: ' + e.message, 'error'); }
    try { ctx.macros?.register?.('vsm_prompt', { description: 'Verity Scene map instructions', handler: () => buildPrompt() }); }
    catch (e) { log('macro failed: ' + e.message, 'error'); }
}

// ---------- lifecycle ----------
export async function onActivate() {
    try {
        ctx = SillyTavern.getContext();
        const all = ctx.extensionSettings;
        all[MOD] = Object.assign({}, DEFAULTS, all[MOD] || {});
        S = all[MOD];
        const mf = ctx.messageFormatter;
        if (mf?.addHook && !hooked) {
            mf.addHook(onBeforeRegex, { stage: mf.stage.BEFORE_REGEX, order: mf.order?.EARLIEST ?? 0 });
            mf.addHook(onAfterMarkdown, { stage: mf.stage.AFTER_MARKDOWN, order: mf.order?.LATEST ?? 100 });
            hooked = true;
        } else if (!mf) log('messageFormatter missing: update SillyTavern to 1.20+', 'error');
        const ev = ctx.eventSource, et = ctx.eventTypes;
        const rescan = () => queueScan();
        [et.CHARACTER_MESSAGE_RENDERED, et.MESSAGE_UPDATED, et.MESSAGE_SWIPED, et.CHAT_CHANGED, et.MORE_MESSAGES_LOADED, et.MESSAGE_RECEIVED]
            .filter(Boolean).forEach(t => ev.on(t, rescan));
        [et.GENERATION_STARTED, et.CHAT_CHANGED].filter(Boolean).forEach(t => ev.on(t, refreshPrompt));
        document.addEventListener('click', onClick, true);
        mountSettings(); registerCommands(); startObserver(); refreshPrompt(); queueScan();
        log('activated');
    } catch (e) { console.error('[VerityScene] activate failed', e); diag.push('activate failed: ' + e.message); }
}
export function onClean() {
    try { ctx?.setExtensionPrompt(KEY, '', 1, 1); observer?.disconnect(); observer = null; document.removeEventListener('click', onClick, true); } catch { /* ignore */ }
}
