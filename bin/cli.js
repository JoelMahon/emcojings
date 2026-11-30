#!/usr/bin/env node
import { convert, sets, sample } from '../src/index.js';

const args = process.argv.slice(2);
const options = {};
const values = [];
let sampling = null;
let all = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--list' || a === '-l') {
    for (const s of sets()) console.log(`${s.id.padEnd(24)} ${s.compatibility.level.padEnd(8)} ${s.example}`);
    process.exit(0);
  } else if (a === '--help' || a === '-h') {
    values.length = 0;
    break;
  } else if (a === '--sample') sampling = 'pangram';
  else if (a === '--sequence') sampling = 'sequence';
  else if (a === '--all') all = true;
  else if (a === '--empty') options.empty = true;
  else if (a === '--no-fill') options.fill = false;
  else if (/^--(set|mode|separator|missing|period|minus|plus|base|precision|joined|tone|fraction)$/.test(a)) {
    const key = a.slice(2);
    const raw = args[++i];
    if (raw === undefined) {
      console.error(`emcojings: ${a} needs a value`);
      process.exit(1);
    }
    options[key] = key === 'joined' && raw === 'true' ? true : ['base', 'precision', 'joined'].includes(key) ? Number(raw) : raw;
  } else if (/^--[a-z]/.test(a)) {
    console.error(`emcojings: unknown option ${a} (see --help)`);
    process.exit(1);
  } else values.push(a);
}

if (sampling) {
  try {
    console.log(sample(all ? sets() : options.set, { ...options, set: undefined, style: sampling }));
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

if (!values.length) {
  console.log(`Usage: emcojings <number or text> [options]

  --set <id|example>   symbol set, e.g. circled, kanji, ③  (default keycap)
  --mode <mode>        digits | whole | greedy | native
  --joined <n|true>    glyphs that may add up to one digit
  --no-fill            don't pad joined groups
  --tone <tone>        skin tone: light, medium-light, medium, medium-dark, dark, or ✋🏽
  --base <n>           number base to write in (default: the set's own)
  --fraction <how>     convert | integer | ratio (64 19/20) | compact (64¹⁹⁄₂₀)
  --empty              use the set's "empty" glyph for zero
  --separator <text>   placed between glyphs
  --period <glyph>     decimal point
  --minus <glyph>      negative sign
  --plus <glyph>       positive sign
  --list               list every set
  --sample             show a set in action with a number pangram
  --sequence           show a set as a plain run of glyphs
  --all                with --sample or --sequence: every set`);
  process.exit(args.includes('--help') || args.includes('-h') ? 0 : 1);
}

try {
  console.log(convert(values.join(' '), options));
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
