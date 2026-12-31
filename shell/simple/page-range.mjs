const pad2 = (n) => String(n).padStart(2, '0');

export function pageId(number) {
  return 'p' + pad2(number);
}

function failed(raw, code, error, params = {}) {
  return {
    ok: false,
    raw,
    normalized: '',
    pageNumbers: [],
    pageIds: [],
    count: 0,
    summary: '',
    error,
    code,
    params,
  };
}

function succeeded(raw, numbers, total, ids) {
  const pageIds = numbers.map((number) => {
    const supplied = Array.isArray(ids) ? ids[number - 1] : null;
    return supplied ? String(supplied) : pageId(number);
  });
  return {
    ok: true,
    raw,
    normalized: numbers.length === total ? '1-' + total : numbers.join(','),
    pageNumbers: numbers,
    pageIds,
    count: numbers.length,
    summary: `${numbers.length} / ${total}: ${numbers.join(', ')}`,
    error: '',
    code: 'ok',
    params: { count: numbers.length, total, list: numbers.join(', ') },
  };
}

export function parsePageSelection(input, totalPages, options = {}) {
  const total = Number(totalPages);
  if (!Number.isInteger(total) || total < 1) {
    throw new RangeError('totalPages must be a positive integer');
  }

  const raw = input == null ? '' : String(input);
  if (raw.trim() === '') {
    return succeeded(raw, Array.from({ length: total }, (_, index) => index + 1), total, options.pageIds);
  }

  let normalized = raw
    .replace(/[０-９]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0))
    .replace(/[，、]/g, ',')
    .replace(/[－–—−]/g, '-')
    .replace(/\u3000/g, ' ')
    .trim();

  const invalid = [...new Set([...normalized].filter((char) => !/[0-9,\-\s]/.test(char)))];
  if (invalid.length) {
    return failed(raw, 'invalid-character', `Unsupported character(s): ${invalid.join(', ')}`, { chars: invalid.join(', ') });
  }

  normalized = normalized.replace(/\s*-\s*/g, '-').trim();
  const tokens = normalized.split(/[\s,]+/).filter(Boolean);
  if (!tokens.length) {
    return failed(raw, 'no-pages', 'No valid page numbers found (use e.g. 1-5, 8, 12-)', {});
  }

  const selected = new Set();
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const page = Number(token);
      if (page < 1) return failed(raw, 'page-zero', `Invalid page "${token}" (pages start at 1)`, { token });
      if (page > total) return failed(raw, 'out-of-range', `Page ${page} exceeds total (${total})`, { page, total });
      selected.add(page);
      continue;
    }

    const startOpen = token.match(/^(\d+)-$/);
    if (startOpen) {
      const start = Number(startOpen[1]);
      if (start < 1) return failed(raw, 'start-zero', `Invalid start page "${startOpen[1]}" (pages start at 1)`, { token: startOpen[1] });
      if (start > total) return failed(raw, 'start-out-of-range', `Start page ${start} exceeds total (${total})`, { page: start, total });
      for (let page = start; page <= total; page++) selected.add(page);
      continue;
    }

    const endOpen = token.match(/^-(\d+)$/);
    if (endOpen) {
      const end = Number(endOpen[1]);
      if (end < 1) return failed(raw, 'end-zero', `Invalid end page "${endOpen[1]}" (pages start at 1)`, { token: endOpen[1] });
      if (end > total) return failed(raw, 'end-out-of-range', `End page ${end} exceeds total (${total})`, { page: end, total });
      for (let page = 1; page <= end; page++) selected.add(page);
      continue;
    }

    const closed = token.match(/^(\d+)-(\d+)$/);
    if (closed) {
      const start = Number(closed[1]);
      const end = Number(closed[2]);
      if (start < 1 || end < 1) {
        return failed(raw, 'range-zero', `Range "${token}" contains 0 (pages start at 1)`, { token });
      }
      if (start > total) return failed(raw, 'start-out-of-range', `Start page ${start} exceeds total (${total})`, { page: start, total });
      if (end > total) return failed(raw, 'end-out-of-range', `End page ${end} exceeds total (${total})`, { page: end, total });
      if (start > end) {
        return failed(raw, 'reversed-range', `Range "${token}" is reversed; use ${end}-${start}`, { token, start: end, end: start });
      }
      for (let page = start; page <= end; page++) selected.add(page);
      continue;
    }

    if (token === '-') {
      return failed(raw, 'empty-range', 'Range "-" is missing start or end page', {});
    }
    return failed(raw, 'invalid-range', `Invalid range "${token}" (use e.g. 1-5, 8, 12-)`, { token });
  }

  const numbers = [...selected].sort((a, b) => a - b);
  return succeeded(raw, numbers, total, options.pageIds);
}

export function selectionFromNumbers(numbers, totalPages, options = {}) {
  const total = Number(totalPages);
  if (!Number.isInteger(total) || total < 1) throw new RangeError('totalPages must be a positive integer');
  const sorted = [...new Set((Array.isArray(numbers) ? numbers : []).map(Number))]
    .filter((page) => Number.isInteger(page) && page >= 1 && page <= total)
    .sort((a, b) => a - b);
  return succeeded('', sorted, total, options.pageIds);
}
