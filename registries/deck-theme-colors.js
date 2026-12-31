const COLOR_TOKEN = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;

export const DEFAULT_PROTECTED_COLORS = [
  '#0B6B4F', '#0B7A53', '#B42318', '#B46A00', '#8A5200', '#9F2017',
  '#F4B860', '#FFB4AB', '#FFDAD6',
];

function normalizeHex(value) {
  const raw = String(value || '').trim().replace('#', '');
  if (/^[0-9a-f]{6}$/i.test(raw)) return '#' + raw.toUpperCase();
  if (/^[0-9a-f]{3}$/i.test(raw)) return '#' + raw.split('').map((c) => c + c).join('').toUpperCase();
  return '';
}

function rgbTripletToHex(red, green, blue) {
  return '#' + [red, green, blue].map((value) =>
    Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')
  ).join('').toUpperCase();
}

function colorHexToHsl(hex) {
  const value = normalizeHex(hex).slice(1);
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hue = 0;
  let saturation = 0;
  const lightness = (max + min) / 2;
  if (max !== min) {
    const delta = max - min;
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === r) hue = (g - b) / delta + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue *= 60;
  }
  return { h: hue, s: saturation, l: lightness };
}

function hslToHex(hue, saturation, lightness) {
  const h = ((hue % 360) + 360) % 360 / 360;
  const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation;
  const p = 2 * lightness - q;
  const channel = (t) => {
    let value = t;
    if (value < 0) value += 1;
    if (value > 1) value -= 1;
    if (value < 1 / 6) return p + (q - p) * 6 * value;
    if (value < 1 / 2) return q;
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
    return p;
  };
  return rgbTripletToHex(
    channel(h + 1 / 3) * 255,
    channel(h) * 255,
    channel(h - 1 / 3) * 255
  );
}

export function parseCssColor(token) {
  const text = String(token || '').trim();
  if (text.startsWith('#')) {
    let raw = text.slice(1);
    if (raw.length === 3 || raw.length === 4) raw = raw.split('').map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(raw)) return null;
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
      a: raw.length === 8 ? parseInt(raw.slice(6, 8), 16) / 255 : undefined,
      hex: '#' + raw.slice(0, 6).toUpperCase(),
      rgb: false,
    };
  }
  const match = text.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (!match) return null;
  const rgb = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (rgb.some((value) => !Number.isFinite(value))) return null;
  return {
    r: rgb[0],
    g: rgb[1],
    b: rgb[2],
    a: match[4] !== undefined ? Number(match[4]) : undefined,
    hex: rgbTripletToHex(rgb[0], rgb[1], rgb[2]),
    rgb: true,
  };
}

function hueDistance(a, b) {
  return Math.abs((((a - b) % 360) + 540) % 360 - 180);
}

function formatColor(color, alpha) {
  const effectiveAlpha = alpha !== undefined ? alpha : color.a;
  if (effectiveAlpha !== undefined && effectiveAlpha < 0.999) {
    return `rgba(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)}, ${Math.round(effectiveAlpha * 1000) / 1000})`;
  }
  if (color.rgb) return `rgb(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)})`;
  return color.hex || rgbTripletToHex(color.r, color.g, color.b);
}

export function replacePaletteColors(value, {
  fromMap = {},
  toMap = {},
  fromAccent = '',
  toAccent = '',
  protectedColors = DEFAULT_PROTECTED_COLORS,
} = {}) {
  const explicit = new Map();
  Object.keys(fromMap).forEach((key) => {
    const from = normalizeHex(fromMap[key]);
    const to = normalizeHex(toMap[key]);
    if (from && to && from !== to) explicit.set(from, to);
  });
  const sourceHex = normalizeHex(fromAccent) || normalizeHex(fromMap.blue) || '#2251FF';
  const targetHex = normalizeHex(toAccent) || normalizeHex(toMap.blue) || sourceHex;
  const sourceHue = colorHexToHsl(sourceHex).h;
  const targetHue = colorHexToHsl(targetHex).h;
  const hasHueShift = hueDistance(sourceHue, targetHue) > 4;
  const protectedSet = new Set(protectedColors.map((color) => normalizeHex(color)).filter(Boolean));
  return String(value || '').replace(COLOR_TOKEN, (token) => {
    const parsed = parseCssColor(token);
    if (!parsed) return token;
    const mapped = explicit.get(parsed.hex);
    if (mapped) return formatColor({ ...parseCssColor(mapped), rgb: parsed.rgb }, parsed.a);
    if (!hasHueShift || protectedSet.has(parsed.hex)) return token;
    const hsl = colorHexToHsl(parsed.hex);
    if (hsl.s < 0.035 || hsl.l < 0.03 || hsl.l > 0.985) return token;
    if (hueDistance(hsl.h, sourceHue) > 62 || hueDistance(hsl.h, targetHue) < 6) return token;
    let saturation = hsl.s;
    if (hsl.l < 0.2) saturation = saturation > 0.7 ? Math.min(0.9, saturation) : Math.min(0.2, saturation);
    else if (saturation < 0.14) saturation = Math.min(0.12, saturation);
    else saturation = Math.min(0.9, saturation);
    const next = parseCssColor(hslToHex(targetHue, saturation, hsl.l));
    return formatColor({ ...next, rgb: parsed.rgb }, parsed.a);
  });
}
