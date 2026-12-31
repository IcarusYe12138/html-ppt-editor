#!/usr/bin/env node
import { parsePageSelection } from '../../shell/simple/page-range.mjs';

function readArg(args, name, fallback = '') {
  const inline = args.find((arg) => arg.startsWith(name + '='));
  if (inline) return inline.slice(name.length + 1);
  const index = args.indexOf(name);
  return index >= 0 && index + 1 < args.length ? args[index + 1] : fallback;
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node page-range-cli.mjs --total 17 [--pages "1-5, 8, 12-"] [--json]');
  console.log('Empty --pages exports every page. Output includes sorted page numbers and stable page IDs.');
  process.exit(0);
}

const total = Number(readArg(args, '--total', '0'));
if (!Number.isInteger(total) || total < 1) {
  console.error('--total must be a positive integer');
  process.exit(2);
}

const expression = readArg(args, '--pages', '');
const result = parsePageSelection(expression, total);

if (args.includes('--json')) {
  console.log(JSON.stringify(result, null, 2));
} else if (result.ok) {
  console.log(result.summary);
  console.log('Page IDs: ' + result.pageIds.join(', '));
} else {
  console.error(result.error);
}

process.exit(result.ok ? 0 : 2);
