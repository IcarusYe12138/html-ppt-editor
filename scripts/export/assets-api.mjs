// assets-api.mjs — Local preview server handler for POST /api/assets/fetch.
// Serves on-demand Iconify icon families and open-source font pack metadata via the shared local cache.
import { fetchIconFamily } from '../assets/fetch-icons.mjs';
import { fetchFontPack } from '../assets/fetch-fonts.mjs';

export async function handleAssetsApi(req, res, requestUrl, readJson, sendJson) {
  if (requestUrl.pathname !== '/api/assets/fetch') return false;
  if (req.method === 'GET' && requestUrl.searchParams.has('probe')) {
    sendJson(res, 200, { ok: true, assets: true });
    return true;
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { allow: 'GET, POST, OPTIONS', 'cache-control': 'no-store' });
    res.end();
    return true;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return true;
  }
  try {
    const body = await readJson(req, 1024 * 1024);
    const kind = String(body.kind || '');
    const id = String(body.id || '');
    if (kind === 'icon-family') {
      const semantics = Array.isArray(body.semantics) ? body.semantics.map(String) : null;
      const result = await fetchIconFamily({ familyId: id, semantics });
      sendJson(res, 200, { ok: true, ...result });
      return true;
    }
    if (kind === 'font-pack') {
      const result = await fetchFontPack({ packId: id, downloadCss: false });
      sendJson(res, 200, { ok: true, ...result });
      return true;
    }
    sendJson(res, 400, { error: `Unsupported asset kind: ${kind}` });
    return true;
  } catch (error) {
    sendJson(res, 502, { error: error?.message || 'Asset fetch failed' });
    return true;
  }
}
