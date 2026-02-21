# superstatus

A fast, modular, zero-dependency statusline for [Claude Code](https://docs.anthropic.com/en/docs/claude-code).

Replaces Claude Code's default status area with a customizable multi-line display showing repo info, model details, world clock, and anything else you want — powered by a simple component system.

## Why superstatus?

- **Zero dependencies** — pure Node.js, nothing to install via npm
- **~150 lines total** — the entire codebase, not a single line wasted
- **Modular** — each statusline row is a standalone `.mjs` file, drop one in to add it
- **Configurable** — one `config.json` controls everything: which lines show, their order, colors, separators
- **Native** — uses Claude Code's built-in statusline API (stdin JSON, stdout ANSI), no hacks or patches
- **Fast** — no frameworks, no bundlers, no startup overhead
- **Auto-installer** — one command sets everything up, including `settings.json`

## What it looks like

```
~/projects/myapp (main) ✅
🧠 Opus │ Commits: 42 │ Claude Code 1.0.80
Jerusalem 19:53 │ Odessa 18:53 │ Winnipeg 10:53 │ NY 12:53
```

| Line | Component | What it shows |
|------|-----------|---------------|
| 1 | `repo` | Working directory, git branch (green=clean, yellow=dirty), status emoji |
| 2 | `model` | Model name with emoji (🧠 Opus, 🎵 Sonnet, ⚡ Haiku), total commits, Claude Code version |
| 3 | `worldclock` | Multi-city clock with per-city colors, 24h format |

## Install

### Automatic (recommended)

```bash
git clone git@github.com:adirii/claude-superstatus.git ~/.claude/superstatus
~/.claude/superstatus/install.sh
```

The installer will:
1. Verify Node.js 18+ is available
2. Check all required files are present
3. Back up your current `~/.claude/settings.json` to `settings.json.bak`
4. Add the `statusLine` entry to your settings
5. Run a validation to confirm everything works

Restart Claude Code after installing.

### Manual

1. Clone or copy this repo to `~/.claude/superstatus/`

2. Add to your `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node ~/.claude/superstatus/index.mjs"
  }
}
```

3. Restart Claude Code.

### Uninstall

```bash
~/.claude/superstatus/install.sh --uninstall
```

Removes the `statusLine` entry from settings. Your backup is preserved at `settings.json.bak`.

## How it works

Claude Code's statusline API works like this:

1. Claude Code invokes your script as a subprocess
2. It sends a JSON object to **stdin** with session data (model, cwd, version, context window, cost, etc.)
3. Your script writes ANSI-colored text to **stdout** — each line becomes a row in the status area

superstatus reads that JSON, loads each component listed in `config.json`, and concatenates their output:

```
stdin JSON → index.mjs → [repo.mjs, model.mjs, worldclock.mjs] → stdout lines
```

Components are loaded dynamically via `import()`. If a component throws or returns `null`, it's silently skipped — one broken widget never takes down the whole statusline.

## Configuration

Edit `~/.claude/superstatus/config.json`:

```json
{
  "lines": ["repo", "model", "worldclock"],
  "separator": " │ ",
  "worldclock": {
    "cities": [
      { "label": "Jerusalem", "tz": "Asia/Jerusalem",   "ansi": "cyan" },
      { "label": "Odessa",    "tz": "Europe/Kiev",      "ansi": "green" },
      { "label": "Winnipeg",  "tz": "America/Winnipeg", "ansi": "magenta" },
      { "label": "NY",        "tz": "America/New_York",  "ansi": "yellow" }
    ]
  }
}
```

### Options

| Key | Type | Description |
|-----|------|-------------|
| `lines` | `string[]` | Component names in display order. Each name maps to `components/<name>.mjs` |
| `separator` | `string` | Separator between items on the same line (default: `" │ "`) |
| `worldclock.cities` | `object[]` | Cities to display. Each needs `label`, `tz` ([IANA timezone](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)), and a color via `ansi` or `color` |

### Color options

Each city supports two color modes:

| Field | Format | Example | Compatibility |
|-------|--------|---------|---------------|
| `ansi` | Named color | `"cyan"`, `"green"`, `"magenta"`, `"yellow"` | All terminals |
| `color` | Hex RGB | `"#89dceb"` | Terminals with true-color support |

If both are set, `ansi` takes priority (more compatible). Available ANSI names: `cyan`, `green`, `magenta`, `yellow`, `blue`, `red`, `white`.

### Reorder or disable lines

Change the `lines` array. Only listed components are loaded:

```json
{ "lines": ["worldclock", "repo"] }
```

## Expanding superstatus

Adding a new component takes 3 steps:

### 1. Create the component file

Create `~/.claude/superstatus/components/mywidget.mjs`:

```js
import { COLORS, RESET } from '../lib/colors.mjs';

export default function mywidget(data, config) {
  // data  = JSON object from Claude Code (see "Available data" below)
  // config = your parsed config.json
  //
  // Return a string (one statusline row) or null/undefined to skip this row

  const cost = data.cost?.total_cost_usd;
  if (cost == null) return null;

  return `Cost: ${COLORS.green}$${cost.toFixed(2)}${RESET}`;
}
```

### 2. Register it

Add `"mywidget"` to the `lines` array in `config.json`:

```json
{ "lines": ["repo", "model", "mywidget", "worldclock"] }
```

### 3. Done

No imports to update, no registry, no build step. The entry point discovers components dynamically.

### Component contract

| Rule | Detail |
|------|--------|
| **Export** | `export default function(data, config) → string \| null` |
| **One line** | Each component returns exactly one statusline row |
| **Null = skip** | Return `null` or `undefined` to hide the row |
| **Errors = skip** | If your component throws, it's silently skipped |
| **ANSI colors** | Use helpers from `lib/colors.mjs` or raw ANSI escape codes |
| **Config access** | Read custom config from `config.mywidget` in `config.json` |

### Available helpers

**`lib/colors.mjs`**:
- `COLORS.cyan`, `.green`, `.magenta`, `.yellow`, `.blue`, `.red`, `.white`, `.dim`, `.bold` — ANSI escape codes
- `RESET` — resets color
- `paint(text, '#rrggbb')` — wrap text in true-color + reset
- `rgb(r, g, b)` — raw true-color escape code
- `hex('#rrggbb')` — hex to ANSI escape code
- `gradient(r1,g1,b1, r2,g2,b2, t)` — interpolate between two colors
- `contextGradient(pct, greenMax, yellowMax)` — green/yellow/orange/red gradient

**`lib/format.mjs`**:
- `shortPath(path)` — replaces `$HOME` prefix with `~`
- `sh(cmd, fallback)` — run a shell command, return stdout or fallback (2s timeout)
- `humanTokens(n)` — format numbers with K/M suffix

### Available data from Claude Code

The `data` object received via stdin:

| Field | Type | Example |
|-------|------|---------|
| `model.display_name` | string | `"Opus"` |
| `model.id` | string | `"claude-opus-4-6"` |
| `cwd` | string | `"/home/user/project"` |
| `workspace.current_dir` | string | `"/home/user/project"` |
| `version` | string | `"1.0.80"` |
| `context_window.used_percentage` | number | `45` |
| `context_window.context_window_size` | number | `200000` |
| `cost.total_cost_usd` | number | `0.12` |
| `cost.total_lines_added` | number | `156` |
| `cost.total_lines_removed` | number | `23` |
| `vim.mode` | string | `"NORMAL"` |

## File structure

```
superstatus/
├── index.mjs              # Entry point — reads stdin, loads components, writes stdout
├── install.sh             # Automatic installer / uninstaller
├── config.json            # User configuration
├── lib/
│   ├── colors.mjs         # ANSI color helpers (basic + true-color + gradient)
│   └── format.mjs         # Path shortening, shell exec, number formatting
└── components/
    ├── repo.mjs           # Git repo path + branch + clean/dirty status
    ├── model.mjs          # Model name + emoji + commit count + version
    └── worldclock.mjs     # Multi-timezone clock with per-city colors
```

## Requirements

- **Node.js 18+** (ships with Claude Code)
- **Git** (for repo and commit info)

## License

MIT
