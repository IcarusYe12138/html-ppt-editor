// design-specs.js — 2 bundled default Design Specs (Material Design M3 Expressive + Anker Innovations)
// plus optional spec metadata & live --ds-* CSS generator.
// Strictly zero sample class names, zero third-party logos.
import { deriveM3SurfaceTokens, derivePaletteFromAccent } from './palettes.js';

export const DESIGN_SPEC_SCHEMA_VERSION = 2;

export const MATERIAL_DESIGN_SPEC = {
  schemaVersion: DESIGN_SPEC_SCHEMA_VERSION,
  id: 'material',
  tier: 'bundled',
  label: 'Material Design',
  labelKey: 'design.material.label',
  descKey: 'design.material.desc',
  version: 'm3-expressive',
  description: 'M3 Expressive: 5-level tonal surface containers, expressive corner scale, 30-style type hierarchy (no Roboto), 8dp grid.',
  default: true,
  allowPurple: true,
  maxCardRadius: 48,
  tokens: {
    colorRoles: [
      'surface', 'surface-container-lowest', 'surface-container-low', 'surface-container',
      'surface-container-high', 'surface-container-highest',
      'primary', 'on-primary', 'primary-container', 'on-primary-container',
      'on-surface', 'on-surface-variant', 'outline', 'outline-variant',
    ],
    typographyStyles: 30,
    radiusScale: [0, 4, 8, 12, 16, 20, 28, 32, 48, 'full'],
    elevationLevels: [0, 1, 2, 3, 4, 5],
    spacingUnit: 8,
    iconFamily: 'ant-design',
    secondaryIconFamily: 'material-symbols',
  },
  settings: {
    font: 'jakarta-modern',
    palette: 'material',
    iconLibrary: 'ant-design',
  },
};

export const ANKER_DESIGN_SPEC = {
  schemaVersion: DESIGN_SPEC_SCHEMA_VERSION,
  id: 'anker',
  tier: 'bundled',
  label: 'Anker Innovations',
  labelKey: 'design.anker.label',
  descKey: 'design.anker.desc',
  version: 'light-vi-2026',
  description: 'Dual-polarity Light system: deep navy #00062D + 4-point aurora glow + warm dot #FEF9CF on covers; crisp #FFFFFF + hairline rules on content slides.',
  default: false,
  allowPurple: true,
  maxCardRadius: 8,
  tokens: {
    colorRoles: [
      'canvas-dark', 'aurora-teal', 'aurora-cyan', 'aurora-cobalt', 'aurora-indigo', 'dot-warm',
      'surface', 'surface-wash', 'ink', 'muted', 'outline-variant',
    ],
    typographyStyles: 12,
    radiusScale: [0, 4, 8],
    elevationLevels: [0],
    spacingUnit: 8,
    iconFamily: 'ant-design',
  },
  settings: {
    font: 'anker-geometric',
    palette: 'anker',
    iconLibrary: 'ant-design',
  },
};

export function createDesignSpec(overrides = {}) {
  return {
    ...MATERIAL_DESIGN_SPEC,
    ...overrides,
    settings: { ...MATERIAL_DESIGN_SPEC.settings, ...(overrides.settings || {}) },
    tokens: { ...MATERIAL_DESIGN_SPEC.tokens, ...(overrides.tokens || {}) },
  };
}

export const DESIGN_SPECS = [
  MATERIAL_DESIGN_SPEC,
  ANKER_DESIGN_SPEC,
];

export const OPTIONAL_DESIGN_SPECS = [
  { id: 'consulting-report', file: '02-design/specs/consulting-report.json', label: 'Consulting Report', maxCardRadius: 4 },
  { id: 'apple-minimal', file: '02-design/specs/apple-minimal.json', label: 'Apple Minimal', maxCardRadius: 16 },
  { id: 'stripe-saas', file: '02-design/specs/stripe-saas.json', label: 'Stripe SaaS', maxCardRadius: 12, allowPurple: true },
  { id: 'editorial-journal', file: '02-design/specs/editorial-journal.json', label: 'Editorial Journal', maxCardRadius: 2 },
];

export function buildDesignSpecCss(specId, paletteInput, fontInput) {
  const accent = (paletteInput && (paletteInput.accent || (paletteInput.colors && paletteInput.colors.blue))) || '#1E4BD8';
  const baseColors = (paletteInput && paletteInput.colors) || derivePaletteFromAccent(accent);
  const m3 = deriveM3SurfaceTokens(accent, false);
  const sans = (fontInput && (fontInput.bodyStack || fontInput.sans)) || 'ui-sans-serif,system-ui,sans-serif';
  const serif = (fontInput && (fontInput.titleStack || fontInput.serif)) || sans;
  const num = (fontInput && (fontInput.numberStack || fontInput.number)) || sans;
  const features = (fontInput && Array.isArray(fontInput.features) ? fontInput.features : ['tnum', 'lnum'])
    .map((f) => `"${f}"`).join(', ');

  const isAnker = specId === 'anker';
  const isSharp = specId === 'consulting-report' || specId === 'consulting-blue' || specId === 'editorial-journal';

  const rXs = isAnker ? '0px' : (isSharp ? '0px' : '4px');
  const rSm = isAnker ? '4px' : (isSharp ? '2px' : '8px');
  const rMd = isAnker ? '4px' : (isSharp ? '2px' : '12px');
  const rLg = isAnker ? '8px' : (isSharp ? '2px' : '16px');
  const rXl = isAnker ? '8px' : (isSharp ? '4px' : '28px');

  const vars = [
    `--ds-primary:${accent}`,
    `--ds-on-primary:#FFFFFF`,
    `--ds-surface:${specId === 'material' ? m3.surface : (baseColors.paper || '#FFFFFF')}`,
    `--ds-surface-lowest:${m3.surfaceLowest}`,
    `--ds-surface-low:${specId === 'material' ? m3.surfaceLow : (baseColors.wash || '#F8FAFE')}`,
    `--ds-surface-default:${specId === 'material' ? m3.surfaceDefault : (baseColors.wash || '#F2F6FC')}`,
    `--ds-surface-high:${specId === 'material' ? m3.surfaceHigh : (baseColors.pale || '#E8EFFA')}`,
    `--ds-surface-highest:${specId === 'material' ? m3.surfaceHighest : (baseColors.pale || '#DCE6F6')}`,
    `--ds-primary-container:${m3.primaryContainer}`,
    `--ds-on-primary-container:${m3.onPrimaryContainer}`,
    `--ds-ink:${specId === 'material' ? m3.onSurface : (baseColors.ink || '#0A1230')}`,
    `--ds-muted:${specId === 'material' ? m3.onSurfaceVariant : (baseColors.muted || '#5A6680')}`,
    `--ds-outline:${specId === 'material' ? m3.outline : (baseColors.line || '#B8C4D9')}`,
    `--ds-outline-variant:${specId === 'material' ? m3.outlineVariant : (baseColors.line || '#D5DCEA')}`,
    `--ds-canvas-dark:${isAnker ? '#00062D' : (baseColors.navy || '#051C2C')}`,
    `--ds-aurora-teal:${(paletteInput && paletteInput.aurora && paletteInput.aurora.teal) || '#33A490'}`,
    `--ds-aurora-cyan:${(paletteInput && paletteInput.aurora && paletteInput.aurora.cyan) || baseColors.cyan || '#27B2FF'}`,
    `--ds-aurora-cobalt:${(paletteInput && paletteInput.aurora && paletteInput.aurora.cobalt) || accent}`,
    `--ds-aurora-indigo:${(paletteInput && paletteInput.aurora && paletteInput.aurora.indigo) || '#5A5DF6'}`,
    `--ds-dot-warm:${(paletteInput && paletteInput.aurora && paletteInput.aurora.dot) || '#FEF9CF'}`,
    `--ds-radius-xs:${rXs}`,
    `--ds-radius-sm:${rSm}`,
    `--ds-radius-md:${rMd}`,
    `--ds-radius-lg:${rLg}`,
    `--ds-radius-xl:${rXl}`,
    `--ds-border-style:${isAnker || isSharp ? `1px solid ${baseColors.line || '#D5DCEA'}` : 'none'}`,
    `--ds-shadow-card:none`,
    `--kp-paper:var(--ds-surface)`,
    `--kp-wash:var(--ds-surface-default)`,
    `--kp-ink:var(--ds-ink)`,
    `--kp-navy:${baseColors.navy || '#051C2C'}`,
    `--kp-blue:${accent}`,
    `--kp-cyan:${baseColors.cyan || '#27B2FF'}`,
    `--kp-pale:${baseColors.pale || m3.primaryContainer}`,
    `--kp-muted:var(--ds-muted)`,
    `--kp-line:var(--ds-outline-variant)`,
    `--kp-sans:${sans}`,
    `--kp-serif:${serif}`,
  ].join(';');

  return `:root{${vars};}\n` +
    `.slide{font-family:${sans};}\n` +
    `.slide .kp-h1,.slide h1{font-family:${serif};}\n` +
    `.slide [class*="val"],.slide [class*="num"],.slide [class*="pct"],.slide .kp-kpi b,.slide .kkpi-value{font-family:${num};font-variant-numeric:tabular-nums;font-feature-settings:${features};}`;
}
