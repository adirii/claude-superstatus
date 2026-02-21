// ANSI color helpers — zero dependencies

const ESC = '\x1b[';
const RESET = `${ESC}0m`;

/** RGB true-color foreground */
export function rgb(r, g, b) {
  return `${ESC}38;2;${r};${g};${b}m`;
}

/** Parse "#rrggbb" hex to [r, g, b] */
function parseHex(h) {
  const c = h.replace('#', '');
  return [
    parseInt(c.slice(0, 2), 16),
    parseInt(c.slice(2, 4), 16),
    parseInt(c.slice(4, 6), 16),
  ];
}

/** Parse "#rrggbb" hex to rgb() ANSI code */
export function hex(h) {
  const [r, g, b] = parseHex(h);
  return rgb(r, g, b);
}

/** Wrap text in color + reset. Color can be "#rrggbb" or raw ANSI code. */
export function paint(text, color) {
  if (!color) return text;
  const code = color.startsWith('#') ? hex(color) : color;
  return `${code}${text}${RESET}`;
}

/**
 * Gradient between two RGB colors based on t (0..1).
 * Returns an ANSI escape string.
 */
export function gradient(r1, g1, b1, r2, g2, b2, t) {
  t = Math.max(0, Math.min(1, t));
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return rgb(r, g, b);
}

/** Context-window gradient: green → yellow → orange → red */
export function contextGradient(pct, greenMax, yellowMax) {
  if (pct < greenMax) return rgb(166, 227, 161);            // green
  if (pct < yellowMax) return rgb(249, 226, 175);           // yellow
  // 80-100: orange(255,165,0) → red(255,0,0)
  const t = Math.min((pct - yellowMax) / (100 - yellowMax), 1);
  return gradient(255, 165, 0, 255, 0, 0, t);
}

// Basic named colors (256-color fallback, works on all terminals)
export const COLORS = {
  cyan:    `${ESC}36m`,
  green:   `${ESC}32m`,
  magenta: `${ESC}35m`,
  yellow:  `${ESC}33m`,
  blue:    `${ESC}34m`,
  red:     `${ESC}31m`,
  white:   `${ESC}37m`,
  dim:     `${ESC}2m`,
  bold:    `${ESC}1m`,
};

export { RESET };
