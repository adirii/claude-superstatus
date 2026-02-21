import { sh } from '../lib/format.mjs';
import { paint, COLORS, RESET } from '../lib/colors.mjs';

const MODEL_EMOJI = { opus: '🧠', sonnet: '🎵', haiku: '⚡' };

function getEmoji(name) {
  const lower = (name || '').toLowerCase();
  for (const [key, emoji] of Object.entries(MODEL_EMOJI)) {
    if (lower.includes(key)) return emoji;
  }
  return '🤖';
}

export default function model(data, config) {
  const name = data.model?.display_name || data.model?.id || 'unknown';
  const emoji = getEmoji(name);
  const version = data.version || '';

  const commits = sh(`git -C "${data.cwd}" rev-list --count HEAD 2>/dev/null`, '0');

  const parts = [
    `${emoji} ${COLORS.cyan}${name}${RESET}`,
  ];

  if (commits !== '0') {
    parts.push(`Commits: ${COLORS.yellow}${commits}${RESET}`);
  }

  if (version) {
    parts.push(`${COLORS.dim}Claude Code ${version}${RESET}`);
  }

  const sep = config?.separator || ' │ ';
  return parts.join(sep);
}
