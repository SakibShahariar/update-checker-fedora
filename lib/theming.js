import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

import {hexToRgba, lightenHex} from './utils.js';

const SAFE_COLOR_RE = /^(?:#[0-9a-f]{3}|#[0-9a-f]{6}|rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/i;

/** Accept only CSS color literals that cannot introduce declarations or rules. */
export function sanitizeMatugenColor(value, fallback) {
    if (typeof value !== 'string')
        return fallback;
    const color = value.trim();
    if (!SAFE_COLOR_RE.test(color))
        return fallback;
    if (color.startsWith('#'))
        return color;
    const channels = color.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    if (channels.slice(0, 3).some(channel => channel < 0 || channel > 255) ||
        (channels.length === 4 && (channels[3] < 0 || channels[3] > 1)))
        return fallback;
    return color;
}


/** Remove legacy timestamped matugen CSS files from older builds. */
export function cleanOldMatugenCache(prefix) {
    try {
        const dir = Gio.File.new_for_path(GLib.get_user_cache_dir());
        const enumerator = dir.enumerate_children('standard::name', Gio.FileQueryInfoFlags.NONE, null);
        let info;
        while ((info = enumerator.next_file(null)) !== null) {
            const name = info.get_name();
            if (name.startsWith(prefix) && /^.+-\d+\.css$/.test(name)) {
                try { dir.get_child(name).delete(null); } catch (e) {}
            }
        }
        enumerator.close(null);
    } catch (e) {}
}


export function loadMatugenColors() {
    // Fallback matches current ~/.config/matugen/matugen-colors.css (dark) — never use -st-accent-color
    const fallback = {
        background: '#131314',
        error: '#ffb4ab',
        error_container: '#93000a',
        on_error_container: '#ffdad6',
        on_primary: '#29313c',
        on_primary_container: '#dbe3f1',
        on_secondary_container: '#dfe2eb',
        on_surface: '#e4e2e3',
        on_surface_variant: '#c8c6c7',
        on_tertiary_container: '#d6e4f7',
        outline: '#919092',
        outline_variant: '#474748',
        primary: '#bfc7d5',
        primary_container: '#3f4753',
        secondary: '#c3c7cf',
        secondary_container: '#42474e',
        surface: '#131314',
        surface_container: '#1f2021',
        surface_container_high: '#2a2a2b',
        tertiary: '#bac8db',
        tertiary_container: '#3b4858',
    };
    const path = GLib.build_filenamev([GLib.get_home_dir(), '.config', 'matugen', 'matugen-colors.css']);
    try {
        const file = Gio.File.new_for_path(path);
        if (!file.query_exists(null)) return fallback;
        const [ok, contents] = file.load_contents(null);
        if (!ok) return fallback;
        const text = new TextDecoder().decode(contents);
        const map = {};
        const re = /--([\w_]+)\s*:\s*([^;]+);/g;
        let m;
        while ((m = re.exec(text)) !== null) {
            map[m[1]] = m[2].trim();
        }
        const get = (k) => sanitizeMatugenColor(map[k], fallback[k]);
        return {
            background: get('background'),
            error: get('error'),
            error_container: get('error_container'),
            on_error_container: get('on_error_container'),
            on_primary: get('on_primary'),
            on_primary_container: get('on_primary_container'),
            on_secondary_container: get('on_secondary_container'),
            on_surface: get('on_surface'),
            on_surface_variant: get('on_surface_variant'),
            on_tertiary_container: get('on_tertiary_container'),
            outline: get('outline'),
            outline_variant: get('outline_variant'),
            primary: get('primary'),
            primary_container: get('primary_container'),
            secondary: get('secondary'),
            secondary_container: get('secondary_container'),
            surface: get('surface'),
            surface_container: get('surface_container'),
            surface_container_high: get('surface_container_high'),
            tertiary: get('tertiary'),
            tertiary_container: get('tertiary_container'),
        };
    } catch (e) {
        return fallback;
    }
}


export function buildMatugenCss(c) {
    // Mirrors stylesheet.css but with live Matugen hex values — GNOME: no outline borders (was KDE-like)
    return `
.update-checker-header-card { background-color: ${c.primary_container}; border-color: transparent; border-width: 0; }
.update-checker-header-icon-box { background-color: ${hexToRgba(c.primary, 0.9)}; }
.update-checker-header-icon { color: ${c.on_primary}; }
.update-checker-header-title { color: ${c.on_primary_container}; }
.update-checker-header-subtitle { color: ${hexToRgba(c.on_primary_container, 0.85)}; }
.update-checker-header-subtitle-2 { color: ${hexToRgba(c.on_primary_container, 0.7)}; }
.update-checker-refresh-button { color: ${c.on_primary_container}; }
.update-checker-refresh-button:hover { background-color: ${hexToRgba(c.secondary, 0.18)}; }
.update-checker-refresh-button:active { background-color: ${hexToRgba(c.primary, 0.22)}; }
.update-checker-accent { background-color: ${c.primary}; }
.update-checker-section-title { color: ${c.on_surface}; }
.update-checker-section-icon { color: ${c.secondary}; -st-icon-style: symbolic; }
.update-checker-badge { background-color: ${c.secondary_container}; border-color: transparent; border-width: 0; color: ${c.on_secondary_container}; }
.update-checker-update-button { background-color: ${hexToRgba(c.secondary_container, 0.85)}; border-color: transparent; border-width: 0; color: ${c.on_secondary_container}; }
.update-checker-update-button:hover { background-color: ${lightenHex(c.secondary_container, 0x10)}; }
.update-checker-update-button:active { background-color: ${lightenHex(c.secondary_container, 0x1c)}; }
.update-checker-container { background-color: ${hexToRgba(c.surface_container, 0.85)}; border-color: ${hexToRgba(c.outline_variant, 0.45)}; border-width: 1px; }
.update-checker-container-empty { color: ${c.on_surface_variant}; }
.update-checker-package-row:hover { background-color: ${hexToRgba(c.surface_container_high, 0.85)}; }
.update-checker-package-name { color: ${c.on_surface}; }
.update-checker-package-version { color: ${c.on_surface}; font-size: 0.9em; font-weight: 500; }
.update-checker-subtitle-label { color: ${c.on_surface_variant}; font-size: 0.85em; }
.update-checker-hint-label { color: ${hexToRgba(c.on_surface_variant, 0.8)}; font-size: 0.85em; }
.update-checker-security-icon, .update-checker-warning-icon, .update-checker-stop-icon { color: ${c.primary}; }
.update-checker-reboot-icon { color: ${c.primary}; }
.update-checker-offline-icon { color: ${c.secondary}; }
.update-checker-updating-label { color: ${c.on_secondary_container}; }
.update-checker-syncing-icon { color: ${c.primary}; }
/* Keep layout-sensitive rules in sync with stylesheet.css: Matugen theme
   swaps reload this generated CSS on top of the extension stylesheet, so a
   stale copy here silently undoes popup spacing and the Update all pill. */
.update-checker-section-header { spacing: 7px; padding: 1px 2px; min-height: 26px; }
.update-checker-subtitle { padding: 2px 4px; }
.update-checker-container { background-color: ${hexToRgba(c.surface_container, 0.55)}; border-color: ${hexToRgba(c.outline_variant, 0.22)}; border-width: 1px; border-radius: 12px; padding: 3px; margin-bottom: 6px; }
.update-checker-package-row { padding: 4px 8px; }
.update-checker-menu .popup-menu-item { border-radius: 12px; margin: 1px 4px; padding: 4px 8px; border-color: transparent; border-width: 0; }
.update-checker-menu .update-checker-info-row { margin: 1px 4px; padding: 4px 8px; }
.update-checker-menu .popup-menu-item:hover, .update-checker-menu .popup-menu-item:selected, .update-checker-menu .popup-menu-item:focus { background-color: ${hexToRgba(c.surface_container_high, 0.85)}; }
.update-checker-menu .update-checker-update-all-item { border-radius: 999px; padding: 6px 14px; margin: 0 4px; background-color: ${c.primary} !important; color: ${c.on_primary} !important; border-color: transparent; border-width: 0; font-weight: 500; }
.update-checker-menu .update-checker-update-all-item:hover, .update-checker-menu .update-checker-update-all-item:focus, .update-checker-menu .update-checker-update-all-item:selected { background-color: ${lightenHex(c.primary, 0x14)} !important; color: ${c.on_primary} !important; }
.update-checker-menu .update-checker-action-item, .update-checker-menu .update-checker-status-item { border-radius: 999px; padding: 4px 12px; background-color: ${hexToRgba(c.surface_container_high, 0.85)} !important; color: ${c.on_surface} !important; border-color: transparent; border-width: 0; font-size: 0.9em; font-weight: 500; }
.update-checker-menu .update-checker-action-item { margin: 2px 30px 2px 8px; }
.update-checker-menu .update-checker-status-item { margin: 2px 8px 2px 12px; }
.update-checker-menu .popup-menu-item.update-checker-reboot-banner { background-color: ${hexToRgba(c.tertiary_container, 0.92)} !important; border-radius: 12px; margin: 6px 8px; padding: 8px 10px; }
.update-checker-menu .update-checker-reboot-action-button { border-radius: 999px; padding: 4px 12px; border: none; background-color: ${c.error_container}; color: ${c.on_error_container}; }
.update-checker-menu .update-checker-reboot-action-button:hover, .update-checker-menu .update-checker-reboot-action-button:focus { background-color: ${lightenHex(c.error_container, 0x14)}; color: #ffffff; }
.update-checker-menu .update-checker-reboot-action-button:active { background-color: ${lightenHex(c.error_container, 0x22)}; }
.update-checker-menu .update-checker-reboot-text-button { background-color: transparent !important; color: ${c.on_tertiary_container} !important; border-color: transparent; border-width: 0; border-radius: 8px; padding: 4px 6px; margin: 2px 8px 2px 4px; font-size: 0.9em; }
.update-checker-menu .update-checker-reboot-text-button:hover, .update-checker-menu .update-checker-reboot-text-button:focus { background-color: rgba(255, 255, 255, 0.1) !important; color: #ffffff !important; }
.update-checker-status-line { color: ${hexToRgba(c.on_surface, 0.92)}; font-size: 0.92em; }
.update-checker-menu .popup-separator-menu-item-separator { background-color: ${hexToRgba(c.outline, 0.55)}; height: 1px; margin: 6px 32px; }
.update-checker-menu .update-checker-action-item:hover, .update-checker-menu .update-checker-action-item:focus, .update-checker-menu .update-checker-action-item:selected, .update-checker-menu .update-checker-status-item:hover, .update-checker-menu .update-checker-status-item:focus, .update-checker-menu .update-checker-status-item:selected { background-color: ${hexToRgba(c.secondary_container, 0.85)} !important; color: ${c.on_surface} !important; }
.update-checker-expand-button { background-color: ${hexToRgba(c.surface_container_high, 0.85)}; color: ${c.on_surface_variant}; }
.update-checker-expand-button:hover { background-color: ${hexToRgba(c.secondary_container, 0.85)}; }
.update-checker-expand-button:active { background-color: ${hexToRgba(c.outline_variant, 0.85)}; }
`;
}
