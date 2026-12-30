# Verity Scene (map module)

A SillyTavern extension that draws a **2.5D isometric scene map** (or a top-down plan) from a short block of tags the model writes at the end of each reply. Preset-agnostic. English and Türkçe.

*SillyTavern uzantısı: modelin her cevabın sonunda yazdığı kısa etiket bloğundan **2.5D izometrik** (veya kuşbakışı) sahne haritası çizer. Preset'ten bağımsız. İngilizce ve Türkçe.*

## Install / Kurulum
Extensions → **Install extension** → paste the repo URL → Install. (SillyTavern 1.20+)

## How it works / Nasıl çalışır
1. The extension injects map instructions into the prompt (EN or TR, setting *Instruction language*).
2. The model ends each reply with `⟦MAP|…⟧ … ⟦/MAP⟧`: positions in centimetres, real body sizes, postures, facing. It is the ledger: rewritten every turn.
3. The extension hides the raw block in the chat and draws it. Heights, wall cut-away, shading and facing arrows are added by code.
4. Older blocks are cut from the prompt; only the newest N stay (default 1).

Card buttons: **2D/3D**, **⟳** rotate (4 steps), **▭** wall mode (cut-away / low / full), **⤢** full-screen viewer (drag, pinch, wheel, double-tap to reset).

## Notes / Notlar
- Switch off any other map prompt (e.g. your preset's own) while *Send map instructions to the model* is on.
- `/vsm-sample` shows a sample map, `/vsm-diag` opens diagnostics (copy it when reporting a bug). `{{vsm_prompt}}` macro returns the current instructions.
- Settings are under Extensions → Verity Scene. Custom instructions override the built-in ones.

## License
MIT
