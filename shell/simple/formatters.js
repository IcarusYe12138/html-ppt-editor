// formatters.js — Locale-aware Intl formatters (zero hand-written date/number/plural formatting).

function safeTag(locale) {
  return String(locale || 'en-US').replace(/_/g, '-');
}

export function formatDate(value, locale = 'en-US', opts = { dateStyle: 'medium' }) {
  try {
    return new Intl.DateTimeFormat(safeTag(locale), opts).format(value instanceof Date ? value : new Date(value));
  } catch (e) {
    return String(value instanceof Date ? value.toISOString().slice(0, 10) : value);
  }
}

export function formatTime(value, locale = 'en-US', opts = { hour: '2-digit', minute: '2-digit' }) {
  try {
    return new Intl.DateTimeFormat(safeTag(locale), opts).format(value instanceof Date ? value : new Date(value));
  } catch (e) {
    const d = value instanceof Date ? value : new Date(value);
    return isNaN(d.getTime()) ? String(value) : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

export function formatDateTime(value, locale = 'en-US', opts = { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) {
  try {
    return new Intl.DateTimeFormat(safeTag(locale), opts).format(value instanceof Date ? value : new Date(value));
  } catch (e) {
    return formatDate(value, 'en-US');
  }
}

export function formatNumber(value, locale = 'en-US', opts = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? '');
  try {
    return new Intl.NumberFormat(safeTag(locale), opts).format(num);
  } catch (e) {
    return String(num);
  }
}

export function formatRelativeTime(value, unit = 'minute', locale = 'en-US', opts = { numeric: 'auto' }) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  try {
    return new Intl.RelativeTimeFormat(safeTag(locale), opts).format(num, unit);
  } catch (e) {
    return `${num} ${unit}`;
  }
}

export function formatList(items, locale = 'en-US', opts = { style: 'short', type: 'conjunction' }) {
  const list = Array.isArray(items) ? items.map((x) => String(x)) : [];
  if (!list.length) return '';
  try {
    return new Intl.ListFormat(safeTag(locale), opts).format(list);
  } catch (e) {
    return list.join(', ');
  }
}

export function selectPlural(count, forms, locale = 'en-US') {
  if (typeof forms === 'string') return forms;
  if (!forms || typeof forms !== 'object') return '';
  const num = Number(count);
  if (num === 0 && typeof forms.zero === 'string') return forms.zero;
  try {
    const rule = new Intl.PluralRules(safeTag(locale)).select(num);
    if (typeof forms[rule] === 'string') return forms[rule];
  } catch (e) {}
  return typeof forms.other === 'string'
    ? forms.other
    : (typeof forms.one === 'string' ? forms.one : Object.values(forms)[0] || '');
}
