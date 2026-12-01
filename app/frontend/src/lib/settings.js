const SETTINGS_KEY = "qc:settings:v1";

export const SETTINGS_DEFAULTS = {
  theme: "default",
  zoom: 100,
  glass: true,
  compact: false,
  animations: true,
  showLesson: true,
};

const ZOOM_MIN = 90;
const ZOOM_MAX = 115;

/** Só as chaves conhecidas, com valores válidos: configurações antigas (som, idioma) ou corrompidas não quebram a home. */
export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const salvo = raw ? JSON.parse(raw) : {};
    const s = { ...SETTINGS_DEFAULTS };
    for (const k of Object.keys(SETTINGS_DEFAULTS)) {
      if (salvo && typeof salvo[k] === typeof SETTINGS_DEFAULTS[k]) s[k] = salvo[k];
    }
    if (s.theme !== "default" && s.theme !== "contrast") s.theme = SETTINGS_DEFAULTS.theme;
    s.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(s.zoom) || 100));
    return s;
  } catch {
    return { ...SETTINGS_DEFAULTS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
