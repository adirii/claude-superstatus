import { shortPath, sh } from '../lib/format.mjs';
import { COLORS, RESET } from '../lib/colors.mjs';

export default function repo(data, config) {
  const dir = shortPath(data.workspace?.current_dir || data.cwd || '');
  const branch = sh(`git -C "${data.cwd}" rev-parse --abbrev-ref HEAD 2>/dev/null`);
  const dirty = sh(`git -C "${data.cwd}" status --porcelain 2>/dev/null`);

  const isClean = dirty.length === 0;
  const branchAnsi = isClean ? COLORS.green : COLORS.yellow;
  const status = isClean ? '✅' : '📁';

  const parts = [dir];
  if (branch) parts.push(`${branchAnsi}(${branch})${RESET}`);
  parts.push(status);

  return parts.join(' ');
}
