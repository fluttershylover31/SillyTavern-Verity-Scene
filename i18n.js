export const STR = {
    en: {
        title: 'Verity Scene',
        view: 'Switch 2D / 3D', rotate: 'Rotate view', walls: 'Wall mode (cut-away / low / full)', enlarge: 'Enlarge',
        close: 'Close', hiddenNote: '🗺️ Map hidden this turn — tap to show', pendingNote: '🗺️ Map is being written…',
        incomplete: '🗺️ Map block is incomplete',
        s_enabled: 'Enabled', s_draw: 'Draw maps in chat', s_view: 'Default view', s_view_iso: '3D isometric', s_view_top: '2D top-down',
        s_wall: 'Walls', s_wall_cut: 'Cut-away (front walls low)', s_wall_low: 'All low', s_wall_full: 'All full height',
        s_inject: 'Send map instructions to the model', s_promptLang: 'Instruction language', s_info: 'Include info lines (YOU / REACH / EXITS / AWARENESS)',
        s_position: 'Injection position', s_pos_chat: 'In chat (at depth)', s_pos_prompt: 'In prompt (after system)', s_pos_before: 'Before prompt',
        s_depth: 'Depth', s_role: 'Role', s_keep: 'Keep map blocks in the last N replies (older ones are cut from the prompt)',
        s_width: 'Card max width (px)', s_arrow: 'Compute facing-arrow size automatically', s_uiLang: 'Interface language',
        s_custom: 'Custom instructions (leave empty to use the built-in ones)', s_sample: 'Show sample map', s_diag: 'Diagnostics', s_prompt: 'Show current prompt',
        s_reset: 'Reset prompt override', diagTitle: 'Diagnostics', copy: 'Copy', copied: 'Copied', clear: 'Clear',
        note: 'The preset’s own map prompt must be switched off while this extension injects its instructions.',
    },
    tr: {
        title: 'Verity Scene',
        view: '2D / 3D değiştir', rotate: 'Görünümü döndür', walls: 'Duvar modu (kesit / alçak / tam)', enlarge: 'Büyüt',
        close: 'Kapat', hiddenNote: '🗺️ Bu turda harita gizli — göstermek için dokun', pendingNote: '🗺️ Harita yazılıyor…',
        incomplete: '🗺️ Harita bloğu eksik',
        s_enabled: 'Açık', s_draw: 'Haritaları sohbette çiz', s_view: 'Varsayılan görünüm', s_view_iso: '3D izometrik', s_view_top: '2D kuşbakışı',
        s_wall: 'Duvarlar', s_wall_cut: 'Kesit (ön duvarlar alçak)', s_wall_low: 'Hepsi alçak', s_wall_full: 'Hepsi tam boy',
        s_inject: 'Harita talimatlarını modele gönder', s_promptLang: 'Talimat dili', s_info: 'Bilgi satırlarını ekle (SEN / ELİNİN ALTINDA / ÇIKIŞLAR / FARKINDALIK)',
        s_position: 'Enjeksiyon konumu', s_pos_chat: 'Sohbette (derinlikte)', s_pos_prompt: 'Prompt içinde (sistemden sonra)', s_pos_before: 'Promptun önünde',
        s_depth: 'Derinlik', s_role: 'Rol', s_keep: 'Son N cevapta harita bloğu kalsın (eskileri prompttan kesilir)',
        s_width: 'Kart en geniş (px)', s_arrow: 'Bakış oku boyutunu otomatik hesapla', s_uiLang: 'Arayüz dili',
        s_custom: 'Özel talimat (boş bırakırsan yerleşik olan kullanılır)', s_sample: 'Örnek haritayı göster', s_diag: 'Tanı paneli', s_prompt: 'Güncel promptu göster',
        s_reset: 'Özel talimatı sıfırla', diagTitle: 'Tanı paneli', copy: 'Kopyala', copied: 'Kopyalandı', clear: 'Temizle',
        note: 'Bu eklenti talimatlarını enjekte ederken presetin kendi harita promptu kapalı olmalı.',
    },
};
export function t(lang, key) {
    const l = lang === 'tr' ? 'tr' : 'en';
    return STR[l][key] ?? STR.en[key] ?? key;
}
export function labels(lang) { return STR[lang === 'tr' ? 'tr' : 'en']; }
