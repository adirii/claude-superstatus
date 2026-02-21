import { paint, COLORS, RESET } from '../lib/colors.mjs';

const DEFAULT_CITIES = [
  { label: 'Jerusalem', tz: 'Asia/Jerusalem',    color: '#89dceb', ansi: 'cyan' },
  { label: 'Odessa',    tz: 'Europe/Kiev',       color: '#a6e3a1', ansi: 'green' },
  { label: 'Winnipeg',  tz: 'America/Winnipeg',  color: '#cba6f7', ansi: 'magenta' },
  { label: 'NY',        tz: 'America/New_York',  color: '#f9e2af', ansi: 'yellow' },
];

function formatTime(tz) {
  return new Date().toLocaleTimeString('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function worldclock(data, config) {
  const cities = config?.worldclock?.cities || DEFAULT_CITIES;
  const sep = config?.separator || ' │ ';

  return cities
    .map(c => {
      const text = `${c.label} ${formatTime(c.tz)}`;
      // Use ANSI basic color if defined (more compatible), otherwise hex
      if (c.ansi && COLORS[c.ansi]) {
        return `${COLORS[c.ansi]}${text}${RESET}`;
      }
      return paint(text, c.color);
    })
    .join(sep);
}
