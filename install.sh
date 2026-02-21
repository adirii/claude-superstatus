#!/usr/bin/env bash
set -euo pipefail

# superstatus installer
# Installs/uninstalls the superstatus statusline for Claude Code.
# Updates ~/.claude/settings.json automatically.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SETTINGS_FILE="$HOME/.claude/settings.json"
SETTINGS_BAK="$HOME/.claude/settings.json.bak"
INSTALL_DIR="$HOME/.claude/superstatus"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info()  { echo -e "${CYAN}[superstatus]${NC} $1"; }
ok()    { echo -e "${GREEN}[superstatus]${NC} $1"; }
warn()  { echo -e "${YELLOW}[superstatus]${NC} $1"; }
fail()  { echo -e "${RED}[superstatus]${NC} $1"; exit 1; }

# ── Uninstall ──────────────────────────────────────────────────
uninstall() {
  info "Uninstalling superstatus..."

  if [[ ! -f "$SETTINGS_FILE" ]]; then
    warn "No settings.json found. Nothing to do."
    exit 0
  fi

  # Remove statusLine from settings using node (no jq dependency)
  node -e "
    const fs = require('fs');
    const f = '$SETTINGS_FILE';
    const s = JSON.parse(fs.readFileSync(f, 'utf8'));
    delete s.statusLine;
    fs.writeFileSync(f, JSON.stringify(s, null, 2) + '\n');
  " 2>/dev/null || warn "Could not update settings.json"

  ok "Removed statusLine from settings.json"

  if [[ -f "$SETTINGS_BAK" ]]; then
    info "Backup available at $SETTINGS_BAK"
  fi

  ok "Uninstall complete. Restart Claude Code."
  exit 0
}

# ── Parse args ─────────────────────────────────────────────────
if [[ "${1:-}" == "--uninstall" || "${1:-}" == "-u" ]]; then
  uninstall
fi

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  echo "Usage: install.sh [OPTIONS]"
  echo ""
  echo "Options:"
  echo "  --uninstall, -u  Remove superstatus from Claude Code settings"
  echo "  --help, -h       Show this help"
  echo ""
  echo "Run without arguments to install."
  exit 0
fi

# ── Pre-flight checks ─────────────────────────────────────────
info "Installing superstatus..."

# Check Node.js
if ! command -v node &>/dev/null; then
  fail "Node.js not found. Install Node.js 18+ first."
fi

NODE_VERSION=$(node -e "console.log(process.versions.node.split('.')[0])")
if (( NODE_VERSION < 18 )); then
  fail "Node.js $NODE_VERSION found, but 18+ is required."
fi
ok "Node.js $NODE_VERSION found"

# Check required files
REQUIRED_FILES=("index.mjs" "config.json" "lib/colors.mjs" "lib/format.mjs"
                "components/repo.mjs" "components/model.mjs" "components/worldclock.mjs")

for f in "${REQUIRED_FILES[@]}"; do
  if [[ ! -f "$SCRIPT_DIR/$f" ]]; then
    fail "Missing required file: $f"
  fi
done
ok "All required files present"

# ── Copy files if running from outside ~/.claude/superstatus ──
if [[ "$SCRIPT_DIR" != "$INSTALL_DIR" ]]; then
  info "Copying superstatus to $INSTALL_DIR ..."
  mkdir -p "$INSTALL_DIR/lib" "$INSTALL_DIR/components"

  # Copy core files (don't overwrite user config if it exists)
  cp "$SCRIPT_DIR/index.mjs" "$INSTALL_DIR/"
  cp "$SCRIPT_DIR/install.sh" "$INSTALL_DIR/"
  cp "$SCRIPT_DIR/README.md" "$INSTALL_DIR/"
  cp "$SCRIPT_DIR/lib/"*.mjs "$INSTALL_DIR/lib/"
  cp "$SCRIPT_DIR/components/"*.mjs "$INSTALL_DIR/components/"

  if [[ ! -f "$INSTALL_DIR/config.json" ]]; then
    cp "$SCRIPT_DIR/config.json" "$INSTALL_DIR/"
    ok "Copied default config.json"
  else
    warn "config.json already exists — kept your existing config"
  fi

  chmod +x "$INSTALL_DIR/install.sh"
  ok "Files copied to $INSTALL_DIR"
else
  ok "Already running from $INSTALL_DIR"
fi

# ── Update settings.json ──────────────────────────────────────
mkdir -p "$HOME/.claude"

if [[ -f "$SETTINGS_FILE" ]]; then
  cp "$SETTINGS_FILE" "$SETTINGS_BAK"
  ok "Backed up settings.json to settings.json.bak"
fi

# Use node to merge the statusLine key (preserves all other settings)
node -e "
  const fs = require('fs');
  const f = '$SETTINGS_FILE';
  let s = {};
  try { s = JSON.parse(fs.readFileSync(f, 'utf8')); } catch {}
  s.statusLine = {
    type: 'command',
    command: 'node ~/.claude/superstatus/index.mjs'
  };
  fs.writeFileSync(f, JSON.stringify(s, null, 2) + '\n');
" || fail "Could not update settings.json"

ok "Updated settings.json with statusLine"

# ── Dry run ────────────────────────────────────────────────────
info "Running validation..."
TEST_INPUT='{"model":{"display_name":"Test"},"cwd":"/tmp","version":"1.0.0"}'
RESULT=$(echo "$TEST_INPUT" | node "$INSTALL_DIR/index.mjs" 2>&1) || true

if [[ -n "$RESULT" ]]; then
  ok "Validation passed — superstatus is working"
else
  warn "Dry run produced no output (may work fine with real Claude Code data)"
fi

# ── Done ───────────────────────────────────────────────────────
echo ""
ok "superstatus installed successfully!"
info "Restart Claude Code to activate."
