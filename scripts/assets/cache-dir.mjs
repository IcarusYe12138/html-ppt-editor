// cache-dir.mjs — Shared local cache helpers & SVG XSS sanitizer for on-demand assets.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export function getCacheRoot() {
  return process.env.HTML_PPT_CACHE_DIR
    ? path.resolve(process.env.HTML_PPT_CACHE_DIR)
    : path.join(os.homedir(), '.cache', 'html-ppt-studio');
}

export function getCachePath(...segments) {
  return path.join(getCacheRoot(), ...segments);
}

export async function readJsonCache(file) {
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (e) {
    return null;
  }
}

export async function writeJsonCache(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data, null, 2), 'utf8');
}

export function sanitizeSvg(rawSvg) {
  let svg = String(rawSvg || '');
  // Strip XML declarations, scripts, foreignObject, embedded event handlers & javascript: URIs
  svg = svg.replace(/<\?xml[\s\S]*?\?>/gi, '');
  svg = svg.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  svg = svg.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  svg = svg.replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '');
  svg = svg.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  svg = svg.replace(/\s+(?:xlink:)?href\s*=\s*(["'])\s*javascript:[\s\S]*?\1/gi, '');
  return svg.trim();
}
