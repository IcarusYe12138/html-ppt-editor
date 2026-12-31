// palettes.js — 10 benchmark palettes (zero-delay bundled) + Deck Native + OKLCH Custom derivation.
// Zero third-party logos; brand names serve strictly as colour-system references.

export const PROTECTED_STATUS_COLORS = [
  '#0B6B4F', '#0B7A53', '#B42318', '#B46A00', '#8A5200', '#9F2017',
  '#F4B860', '#FFB4AB', '#FFDAD6',
];

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

export function normalizeHex(value) {
  const raw = String(value || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(raw)) return '#' + raw.toUpperCase();
  if (/^[0-9a-f]{3}$/i.test(raw)) return '#' + raw.split('').map((c) => c + c).join('').toUpperCase();
  return '';
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function linearToSrgb(c) {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export function hexToOklch(hex) {
  const norm = normalizeHex(hex) || '#2251FF';
  const r = srgbToLinear(parseInt(norm.slice(1, 3), 16) / 255);
  const g = srgbToLinear(parseInt(norm.slice(3, 5), 16) / 255);
  const b = srgbToLinear(parseInt(norm.slice(5, 7), 16) / 255);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

  const C = Math.hypot(a, bb);
  let H = (Math.atan2(bb, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C, H };
}

export function oklchToHex(L, C, H) {
  const hRad = ((H % 360) + 360) % 360 * Math.PI / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = clamp01(linearToSrgb(Math.max(0, +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)));
  const g = clamp01(linearToSrgb(Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)));
  const bl = clamp01(linearToSrgb(Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)));

  return '#' + [r, g, bl].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function deriveM3SurfaceTokens(accentHex, dark = false) {
  const { C, H } = hexToOklch(accentHex);
  const toneC = Math.min(0.018, Math.max(0.008, C * 0.12));
  const primaryC = Math.min(0.22, Math.max(0.08, C));
  if (dark) {
    return {
      surface: oklchToHex(0.18, toneC, H),
      surfaceLowest: oklchToHex(0.14, toneC, H),
      surfaceLow: oklchToHex(0.20, toneC, H),
      surfaceDefault: oklchToHex(0.22, toneC, H),
      surfaceHigh: oklchToHex(0.26, toneC * 1.1, H),
      surfaceHighest: oklchToHex(0.30, toneC * 1.2, H),
      primary: oklchToHex(0.79, primaryC * 0.75, H),
      onPrimary: oklchToHex(0.24, primaryC * 0.65, H),
      primaryContainer: oklchToHex(0.34, primaryC * 0.7, H),
      onPrimaryContainer: oklchToHex(0.92, primaryC * 0.35, H),
      onSurface: oklchToHex(0.92, toneC * 0.5, H),
      onSurfaceVariant: oklchToHex(0.79, toneC, H),
      outline: oklchToHex(0.60, toneC, H),
      outlineVariant: oklchToHex(0.38, toneC, H),
    };
  }
  return {
    surface: oklchToHex(0.982, toneC * 0.7, H),
    surfaceLowest: '#FFFFFF',
    surfaceLow: oklchToHex(0.966, toneC * 0.85, H),
    surfaceDefault: oklchToHex(0.948, toneC, H),
    surfaceHigh: oklchToHex(0.928, toneC * 1.1, H),
    surfaceHighest: oklchToHex(0.908, toneC * 1.2, H),
    primary: normalizeHex(accentHex) || oklchToHex(0.49, primaryC, H),
    onPrimary: '#FFFFFF',
    primaryContainer: oklchToHex(0.915, Math.min(0.085, primaryC * 0.42), H),
    onPrimaryContainer: oklchToHex(0.24, Math.min(0.14, primaryC * 0.8), H),
    onSurface: oklchToHex(0.22, toneC * 0.7, H),
    onSurfaceVariant: oklchToHex(0.40, toneC * 0.9, H),
    outline: oklchToHex(0.56, toneC * 0.8, H),
    outlineVariant: oklchToHex(0.83, toneC * 0.8, H),
  };
}

export function derivePaletteFromAccent(accentHex) {
  const accent = normalizeHex(accentHex) || '#2251FF';
  const { C, H } = hexToOklch(accent);
  const sat = Math.min(0.21, Math.max(0.09, C));
  const softC = Math.min(0.018, Math.max(0.006, sat * 0.1));
  return {
    ink: oklchToHex(0.21, softC * 1.4, H),
    navy: oklchToHex(0.30, sat * 0.82, H),
    blue: accent,
    cyan: oklchToHex(0.64, Math.min(0.20, sat * 0.95), (H + 22) % 360),
    pale: oklchToHex(0.90, Math.min(0.08, sat * 0.4), H),
    wash: oklchToHex(0.96, softC, H),
    paper: '#FFFFFF',
    muted: oklchToHex(0.47, softC * 1.1, H),
    line: oklchToHex(0.85, softC * 1.1, H),
    stage0: oklchToHex(0.36, sat * 0.85, H),
    stage1: oklchToHex(0.54, sat * 0.92, H),
    stage2: oklchToHex(0.73, sat * 0.62, H),
    stage3: oklchToHex(0.89, sat * 0.34, H),
  };
}

export const PALETTE_PRESETS = [
  {
    id: 'mckinsey',
    label: 'McKinsey',
    labelKey: 'palette.mckinsey',
    accent: '#2251FF',
    polarity: 'light',
    colors: {
      ink: '#051C2C', navy: '#051C2C', blue: '#2251FF', cyan: '#00A9F4',
      pale: '#CFE0FF', wash: '#F2F6FC', paper: '#FFFFFF', muted: '#526071', line: '#C7D1DC',
      stage0: '#1445B8', stage1: '#4E82F7', stage2: '#8FB5FF', stage3: '#CFE0FF',
    },
  },
  {
    id: 'bain',
    label: 'Bain',
    labelKey: 'palette.bain',
    accent: '#CB2026',
    polarity: 'light',
    colors: {
      ink: '#1A1A1A', navy: '#6F1014', blue: '#CB2026', cyan: '#E04F54',
      pale: '#FAD4D6', wash: '#F7F5F5', paper: '#FFFFFF', muted: '#5C5C5C', line: '#D4D0D0',
      stage0: '#8F161B', stage1: '#CB2026', stage2: '#E47276', stage3: '#F6C9CB',
    },
  },
  {
    id: 'bcg',
    label: 'BCG',
    labelKey: 'palette.bcg',
    accent: '#147B58',
    polarity: 'light',
    colors: {
      ink: '#0F241C', navy: '#0D4A35', blue: '#147B58', cyan: '#28A97C',
      pale: '#CDEEE2', wash: '#F2F8F5', paper: '#FFFFFF', muted: '#4C6158', line: '#C8D6CF',
      stage0: '#0D5C41', stage1: '#147B58', stage2: '#5DB896', stage3: '#CBEADB',
    },
  },
  {
    id: 'apple',
    label: 'Apple',
    labelKey: 'palette.apple',
    accent: '#0071E3',
    polarity: 'light',
    colors: {
      ink: '#1D1D1F', navy: '#1D1D1F', blue: '#0071E3', cyan: '#2997FF',
      pale: '#D6E8FA', wash: '#F5F5F7', paper: '#FFFFFF', muted: '#6E6E73', line: '#D2D2D7',
      stage0: '#1D1D1F', stage1: '#0071E3', stage2: '#A2AAAD', stage3: '#E8E8ED',
    },
  },
  {
    id: 'material',
    label: 'Material 3',
    labelKey: 'palette.material',
    accent: '#6750A4',
    polarity: 'light',
    allowPurple: true,
    colors: {
      ink: '#1D1B20', navy: '#21005D', blue: '#6750A4', cyan: '#7D5260',
      pale: '#EADDFF', wash: '#F3EDF7', paper: '#FEF7FF', muted: '#49454F', line: '#CAC4D0',
      stage0: '#4F378B', stage1: '#6750A4', stage2: '#9A82DB', stage3: '#EADDFF',
    },
    darkColors: {
      paper: '#121212', wash: '#1E1B24', ink: '#E6E0E9', muted: '#CAC4D0',
    },
  },
  {
    id: 'stripe',
    label: 'Stripe (SaaS)',
    labelKey: 'palette.stripe',
    accent: '#635BFF',
    polarity: 'dark',
    allowPurple: true,
    colors: {
      ink: '#0A2540', navy: '#0A2540', blue: '#635BFF', cyan: '#00D4FF',
      pale: '#DDD9FF', wash: '#F4F5FA', paper: '#FFFFFF', muted: '#425466', line: '#D6DCE5',
      stage0: '#0A2540', stage1: '#635BFF', stage2: '#8B85FF', stage3: '#D5D2FF',
    },
  },
  {
    id: 'tencent',
    label: '腾讯',
    labelKey: 'palette.tencent',
    accent: '#0052D9',
    polarity: 'light',
    colors: {
      ink: '#181818', navy: '#002D7A', blue: '#0052D9', cyan: '#266FE8',
      pale: '#D4E3FC', wash: '#F3F6FC', paper: '#FFFFFF', muted: '#595959', line: '#DCDCDC',
      stage0: '#003CAB', stage1: '#0052D9', stage2: '#699EF5', stage3: '#D4E3FC',
    },
  },
  {
    id: 'polyu',
    label: '香港理工大学 PolyU',
    labelKey: 'palette.polyu',
    accent: '#A02337',
    polarity: 'light',
    colors: {
      ink: '#222222', navy: '#5C1120', blue: '#A02337', cyan: '#C8475B',
      pale: '#F1D4D9', wash: '#F4F4F4', paper: '#FFFFFF', muted: '#58595B', line: '#C0BFBF',
      stage0: '#6E1423', stage1: '#A02337', stage2: '#CC6B7A', stage3: '#EDD5D9',
    },
  },
  {
    id: 'xiaomi',
    label: '小米',
    labelKey: 'palette.xiaomi',
    accent: '#FF6900',
    polarity: 'light',
    colors: {
      ink: '#241917', navy: '#55565B', blue: '#C85000', cyan: '#FF6900',
      pale: '#FFE0C7', wash: '#F7F5F4', paper: '#FFFFFF', muted: '#55565B', line: '#DCD7D4',
      stage0: '#A63E00', stage1: '#FF6900', stage2: '#FF9E59', stage3: '#FFE0C7',
    },
  },
  {
    id: 'anker',
    label: '安克创新 Anker',
    labelKey: 'palette.anker',
    accent: '#1E4BD8',
    polarity: 'dual',
    allowPurple: true,
    aurora: {
      dark: '#00062D',
      teal: '#33A490',
      cyan: '#27B2FF',
      cobalt: '#1E4BD8',
      indigo: '#5A5DF6',
      dot: '#FEF9CF',
    },
    colors: {
      ink: '#0A1230', navy: '#00062D', blue: '#1E4BD8', cyan: '#27B2FF',
      pale: '#BFE3F5', wash: '#F2F6FC', paper: '#FFFFFF', muted: '#5A6680', line: '#D5DCEA',
      stage0: '#0B2579', stage1: '#1E4BD8', stage2: '#27B2FF', stage3: '#BFE3F5',
    },
  },
];

export function createDeckPalettes(nativePalette = null) {
  const list = [];
  if (nativePalette && nativePalette.colors) {
    list.push({
      id: nativePalette.id || 'deck-native',
      label: nativePalette.label || 'Deck Native',
      labelKey: nativePalette.labelKey || 'palette.deck-native',
      accent: nativePalette.accent || nativePalette.colors.blue || '#2251FF',
      polarity: nativePalette.polarity || 'light',
      allowPurple: Boolean(nativePalette.allowPurple),
      colors: { ...nativePalette.colors },
    });
  }
  const existingIds = new Set(list.map((item) => item.id));
  for (const preset of PALETTE_PRESETS) {
    if (existingIds.has(preset.id)) continue;
    list.push({ ...preset, colors: { ...preset.colors } });
  }
  return list.map((p) => ({
    ...p,
    preview: [
      p.colors.navy || p.colors.ink,
      p.colors.blue || p.accent,
      p.colors.cyan || p.accent,
      p.colors.pale || p.colors.wash,
      p.colors.stage1 || p.colors.blue || p.accent,
      p.colors.wash || '#F4F7FC',
    ],
  }));
}

export function resolvePalette(id, customAccent = '', list = PALETTE_PRESETS) {
  if (id === 'custom' && normalizeHex(customAccent)) {
    return {
      id: 'custom',
      label: 'Custom',
      accent: normalizeHex(customAccent),
      allowPurple: true,
      colors: derivePaletteFromAccent(customAccent),
    };
  }
  return list.find((item) => item.id === id) || list[0] || PALETTE_PRESETS[0];
}
