#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));

// Read config
let config = {};
try {
  config = JSON.parse(readFileSync(join(__dir, 'config.json'), 'utf8'));
} catch { /* use defaults */ }

// Read stdin (Claude Code sends JSON)
let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;

let data = {};
try {
  data = JSON.parse(input);
} catch {
  process.exit(0); // no valid input, exit silently
}

// Load and run each component listed in config.lines
const lines = config.lines || ['repo', 'model', 'worldclock'];
const output = [];

for (const name of lines) {
  try {
    const mod = await import(join(__dir, 'components', `${name}.mjs`));
    const result = mod.default(data, config);
    if (result) output.push(result);
  } catch {
    // skip broken components silently
  }
}

if (output.length) {
  process.stdout.write(output.join('\n') + '\n');
}
