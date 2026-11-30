// Prints the "Sets" table for the README:  node scripts/readme-sets.js
import { sets } from '../src/index.js';
const rows = sets().map((s) => {
  const shown = Array.from({ length: s.joined > 1 ? [...new Intl.Segmenter().segment(s.example)].length : s.defaultBase }, (_, i) => s.glyphs[i]);
  const extra = [s.defaultBase !== 10 ? `base ${s.defaultBase}` : '', s.joined > 1 ? `up to ${s.joined} glyphs per digit` : '',
    s.max >= Math.max(10, s.defaultBase) ? `single glyphs to ${s.max}` : '', s.native ? 'native mode' : '', s.empty ? `empty ${s.empty}` : '']
    .filter(Boolean).join(', ');
  const ids = [s.id, ...s.aliases].map((x) => `\`${x}\``).join(', ');
  return `| ${ids} | ${shown.join(' ')} | ${s.compatibility.level} | ${extra} |`;
});
console.log(['| Id (and aliases) | Digits | Support | Extras |', '|---|---|---|---|', ...rows].join('\n'));
