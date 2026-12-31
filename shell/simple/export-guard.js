// export-guard.js — Zero-dependency platform check for platforms that disallow PDF export / editing (Feishu / Lark / Tencent Docs).
const BLOCKED_HOST = /(^|\.)(feishu\.cn|larksuite\.com|feishu\.net|larksuite\.net|docs\.qq\.com)$/i;

function blockedHost(value) {
  if (!value) return false;
  const text = String(value).trim();
  try {
    const url = new URL(text.includes('://') ? text : 'https://' + text);
    return BLOCKED_HOST.test(url.hostname);
  } catch (e) {
    return BLOCKED_HOST.test(text);
  }
}

export function isDeckExportBlocked(win = window) {
  try {
    if (blockedHost(win.location && win.location.hostname)) return true;
  } catch (e) {}
  try {
    const ref = win.document && win.document.referrer;
    if (ref && blockedHost(ref)) return true;
  } catch (e) {}
  try {
    const origins = Array.from((win.location && win.location.ancestorOrigins) || []);
    if (origins.some((origin) => blockedHost(origin))) return true;
  } catch (e) {}
  return false;
}
