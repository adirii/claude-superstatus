import { execSync } from 'node:child_process';
import { homedir } from 'node:os';

const HOME = homedir();

/** Replace home prefix with ~ */
export function shortPath(p) {
  if (!p) return '';
  return p.startsWith(HOME) ? '~' + p.slice(HOME.length) : p;
}

/** Run a shell command, return trimmed stdout or fallback */
export function sh(cmd, fallback = '') {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout: 2000 }).trim();
  } catch {
    return fallback;
  }
}

/** Format a number with K/M suffix */
export function humanTokens(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'K';
  return String(n);
}
