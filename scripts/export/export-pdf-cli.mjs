#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { renderDeckPdf } from './pdf-export-core.mjs';

function readArg(args, name, fallback = '') {
  const inline = args.find((arg) => arg.startsWith(name + '='));
  if (inline) return inline.slice(name.length + 1);
  const index = args.indexOf(name);
  return index >= 0 && index + 1 < args.length ? args[index + 1] : fallback;
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h') || !args.length) {
  console.log('Usage: node export-pdf-cli.mjs --html <deck.html> [--pages "3-10, 12-"] [--out deck.pdf] [--title "Deck"] [--channel chrome] [--json]');
  console.log('Empty --pages exports every page. Selection syntax is shared with the in-deck exporter.');
  process.exit(args.length ? 0 : 2);
}

const html = readArg(args, '--html');
if (!html) {
  console.error('--html is required');
  process.exit(2);
}

try {
  const result = await renderDeckPdf({
    htmlPath: html,
    pages: readArg(args, '--pages', ''),
    title: readArg(args, '--title', ''),
    channel: readArg(args, '--channel', ''),
  });

  let output = readArg(args, '--out', '');
  if (!output) {
    const base = path.basename(html, path.extname(html));
    output = path.join(path.dirname(path.resolve(html)), base + '-' + result.count + 'p.pdf');
  }
  output = path.resolve(output);
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, result.bytes);

  const summary = {
    ok: true,
    output,
    bytes: result.bytes.length,
    count: result.count,
    pageNumbers: result.pageNumbers,
    pageIds: result.pageIds,
    title: result.title,
  };
  if (args.includes('--json')) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log('Exported ' + result.count + ' selected pages -> ' + output);
    console.log('Pages: ' + result.pageNumbers.join(', '));
    console.log('Page IDs: ' + result.pageIds.join(', '));
    console.log('Bytes: ' + result.bytes.length);
  }
} catch (error) {
  console.error(error?.message || String(error));
  process.exit(1);
}
