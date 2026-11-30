import { BUILTIN } from './sets.js';
import { writeNative } from './native.js';
import { AGES } from './ages.js';

/** Opinionated defaults. Every one can be overridden per converter or per call. */
export const defaults = Object.freeze({
  set: 'keycap',
  mode: 'digits', // 'digits' | 'whole' | 'greedy' | 'native' (a set may have its own default)
  base: undefined, // number base to write in (default: the set's defaultBase, usually 10)
  joined: undefined, // glyphs that may add up to one digit: 1 = off, n = up to n, true = as many as needed
  fill: undefined, // pad every joined group but the first to its full size with the zero glyph
  blankZero: undefined, // true: write zero as a blank (same as glyphs[0] = '⠀', the blank braille cell)
  tone: undefined, // skin tone for hand and people emoji: a name, a modifier or an example ('✋🏽')
  precision: 6, // most fraction digits when the base is not 10
  fraction: 'convert', // 'convert': true base conversion; 'integer': digits after the point as a whole number;
  //                      'ratio': a fraction such as 40 13/14; 'compact': 40¹³⁄₁₄ or 2½ where text allows
  empty: undefined, // what a value of zero becomes: a string ('' = nothing), true = the set's empty glyph,
  //                   false = the zero digit. Default: '' for sets with a borrowed zero. Aliases: nothing, null
  zero: undefined, // glyph for a 0 digit inside a number (same as glyphs[0])
  separator: undefined, // string placed between glyphs (set default, usually '')
  missing: 'keep', // 'keep' | 'throw' | string: digit the set has no glyph for
  period: undefined, // decimal point glyph        (same as glyphs['.'])
  minus: undefined, // negative sign glyph         (same as glyphs['-']; alias: negative)
  plus: undefined, // positive sign glyph          (same as glyphs['+']; alias: positive)
  glyphs: undefined, // { 0: '🅾️', 10: '🔟', '-': '➖', '.': '•', empty: '🈳' }
  native: undefined, // partial override of the set's native config
});

const MODES = ['digits', 'whole', 'greedy', 'native'];
const OPTION_KEYS = [...Object.keys(defaults), 'negative', 'positive', 'nothing', 'null'];
const EMPTY_ALIASES = ['empty', 'nothing', 'null'];

// Friendly named options that are shorthand for a glyphs key: [option, glyphs key, alias]
const SHORTHAND = [
  ['period', '.'],
  ['minus', '-', 'negative'],
  ['plus', '+', 'positive'],
  ['zero', '0'],
  ['blankZero', '0', null, (on) => (on ? BLANK : undefined)],
];
const BLANK = '\u2800'; // the blank braille cell: invisible, but a real character, so never trimmed

const warned = new Set();
function warn(message) {
  if (warned.has(message)) return;
  warned.add(message);
  if (typeof console !== 'undefined' && console.warn) console.warn(`emcojings: ${message}`);
}

/** Fold period/minus/plus (and aliases) into `glyphs`, warning when a glyph is set twice. */
function fold(options) {
  let out = options;
  // empty, nothing and null are three names for the same setting
  const given = EMPTY_ALIASES.filter((k) => options[k] !== undefined);
  if (given.length > 1) warn(`${given.map((k) => `"${k}"`).join(' and ')} all set what zero becomes; using "${given[0]}".`);
  if (given.length && given[0] !== 'empty') {
    out = { ...options, empty: options[given[0]] };
  }
  if (given.length) {
    if (out === options) out = { ...options };
    delete out.nothing;
    delete out.null;
  }
  for (const [name, key, alias, toGlyph = (v) => v] of SHORTHAND) {
    const viaName = options[name];
    const viaAlias = alias ? options[alias] : undefined;
    if (viaName === undefined && viaAlias === undefined) continue;
    const glyph = toGlyph(viaName ?? viaAlias);
    if (glyph === undefined) {
      // e.g. blankZero: false, which changes nothing
      if (out === options) out = { ...options };
      delete out[name];
      continue;
    }
    if (viaName !== undefined && viaAlias !== undefined) {
      warn(`"${name}" and "${alias}" both set the same glyph; using "${name}".`);
    }
    const used = viaName !== undefined ? name : alias;
    if (options.glyphs && options.glyphs[key] !== undefined) {
      warn(`"${used}" and glyphs["${key}"] both set the same glyph; using "${used}".`);
    }
    if (out === options) out = { ...options };
    out.glyphs = { ...out.glyphs, [key]: glyph };
    delete out[name];
    if (alias) delete out[alias];
  }
  return out;
}

/** Later options win; glyph overrides are merged key by key rather than replaced. */
function merge(base, over) {
  const glyphs = base.glyphs || over.glyphs ? { ...base.glyphs, ...over.glyphs } : undefined;
  // an override of undefined leaves the base option alone
  const given = Object.fromEntries(Object.entries(over).filter(([, v]) => v !== undefined));
  return { ...base, ...given, glyphs };
}
const strip = (s) => s.replace(/[\uFE0E\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, '');

/** Emoji skin tone modifiers (Fitzpatrick scale), by name. */
export const tones = Object.freeze({
  light: '\u{1F3FB}',
  'medium-light': '\u{1F3FC}',
  medium: '\u{1F3FD}',
  'medium-dark': '\u{1F3FE}',
  dark: '\u{1F3FF}',
});
const TONE_NAMES = { none: '', default: '', ...tones };
const MODIFIER = /[\u{1F3FB}-\u{1F3FF}]/u;

/** A tone name, modifier or example emoji -> the modifier ('' for none). */
function toneOf(tone) {
  if (typeof tone !== 'string') throw new TypeError('emcojings: tone must be a string');
  if (Object.hasOwn(TONE_NAMES, tone)) return TONE_NAMES[tone];
  const found = tone.match(new RegExp(MODIFIER.source, 'gu'));
  if (found && new Set(found).size === 1) return found[0];
  throw new RangeError(
    `emcojings: unknown tone "${tone}". Use ${Object.keys(TONE_NAMES).join(', ')}, a modifier such as 🏽, or an example such as ✋🏽`,
  );
}

/** Give every emoji that can take a skin tone the modifier ('' removes any tone). */
const applyTone = (glyph, modifier) =>
  typeof glyph === 'string'
    ? glyph.replace(/(\p{Emoji_Modifier_Base})\uFE0F?[\u{1F3FB}-\u{1F3FF}]?/gu, (_, base) =>
        // a toned emoji drops VS16; an untoned text-default one (☝ ✌ 🖐) needs it to show as emoji
        modifier ? base + modifier : base + (/\p{Emoji_Presentation}/u.test(base) ? '' : '\uFE0F'))
    : glyph;
const graphemes = (s) =>
  typeof Intl !== 'undefined' && Intl.Segmenter
    ? Array.from(new Intl.Segmenter().segment(s), (x) => x.segment)
    : Array.from(s);

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

const registry = new Map(); // id -> compiled set
const compiled = new WeakSet(); // every set compile() has made, registered or not
const aliases = new Map(); // alias -> id
let index = null; // stripped glyph -> [set ids], built lazily
let maxKey = 1;

function compile(def, id = def.id) {
  let base = null;
  if (def.extends != null) base = resolve(def.extends);
  let digits = def.digits ?? base?.digits;
  if (typeof digits === 'string') digits = graphemes(digits);
  if (!Array.isArray(digits) || digits.length < 2) {
    throw new TypeError(
      `emcojings: a set needs "digits" with at least 2 glyphs, usually 10 for 0-9 (got ${digits ? digits.length : 'none'})` +
        '; use null for a digit with no glyph',
    );
  }
  const glyphs = { ...base?.glyphs };
  // with `extends`, a null digit inherits the parent's glyph
  // '' is a real glyph meaning "nothing"; only null means "no glyph" (inherited with `extends`)
  digits = digits.map((g, i) => (g == null ? base?.digits[i] ?? null : g));
  digits.forEach((g, i) => {
    if (g != null) glyphs[i] = g;
  });
  Object.assign(glyphs, def.multi, def.glyphs);
  // values with a glyph for the number itself (🔟, ⑰), as opposed to a digit of a base (𝐀 = ten in hex)
  const numbers = Object.freeze([...new Set([...(base?.numbers ?? []), ...Object.keys(def.multi ?? {}).map(Number)])]);
  const empty = def.empty ?? base?.empty;
  if (empty != null) glyphs.empty = empty;

  // Alternative digit rows by column, cycling from the ones column leftwards.
  // A null row, or a null glyph in a row, falls back to the main digits.
  let columns = def.columns ?? base?.columns ?? null;
  if (columns) {
    if (!Array.isArray(columns) || !columns.length) throw new TypeError('emcojings: "columns" must be a list of digit rows');
    columns = Object.freeze(columns.map((row) => {
      if (typeof row === 'string') row = graphemes(row);
      return Object.freeze(digits.map((g, i) => row?.[i] ?? g));
    }));
  }

  const joined = def.joined === true ? Infinity : def.joined ?? base?.joined ?? 1;
  if (!(joined === Infinity || (Number.isInteger(joined) && joined >= 1))) {
    throw new RangeError('emcojings: a set\'s "joined" must be true or a whole number of 1 or more');
  }
  const fill = def.fill ?? base?.fill ?? true;
  const positional = Math.max(digits.length, contiguous(glyphs));
  const maxBase = joined === Infinity ? Infinity : joined > 1 ? Math.max(positional, joinLimit(glyphs, joined)) : positional;
  const defaultBase =
    def.base ?? def.defaultBase ?? base?.defaultBase ?? (joined > 1 ? maxBase : Math.min(10, maxBase));
  // base 1 (unary, like tally marks) only works when glyphs add up
  if (!Number.isInteger(defaultBase) || defaultBase < (joined > 1 ? 1 : 2) || defaultBase > maxBase) {
    throw new RangeError(`emcojings: a set's base must be a whole number from ${joined > 1 ? 1 : 2} to ${maxBase}`);
  }
  const emptyByDefault = def.emptyByDefault ?? base?.emptyByDefault ?? false;
  const font = def.font ?? base?.font ?? null; // a specialist font the glyphs need
  const mode = def.mode ?? base?.mode ?? null;
  if (mode != null && !MODES.includes(mode)) throw new RangeError(`emcojings: mode must be one of ${MODES.join(', ')}`);

  const set = Object.freeze({
    positional,
    numbers,
    emptyByDefault,
    font,
    joined,
    fill,
    maxBase,
    defaultBase,
    mode,
    columns,
    id: id ?? null,
    name: def.name ?? base?.name ?? id ?? 'Custom set',
    digits: Object.freeze(digits),
    glyphs: Object.freeze(glyphs),
    separator: def.separator ?? base?.separator ?? '',
    prefix: def.prefix ?? base?.prefix ?? '',
    native: def.native ? Object.freeze({ ...base?.native, ...def.native }) : base?.native ?? null,
    aliases: Object.freeze([...(def.aliases ?? [])]),
    tags: Object.freeze(autoTags(def.tags ?? base?.tags ?? ['custom'], allDigits(digits, columns), numbers, def.native ?? base?.native)),
  });
  compiled.add(set);
  return set;
}

/** How many glyphs a set has counting up from 0 without a gap. */
function contiguous(glyphs) {
  let n = 0;
  while (glyphs[n] != null) n++;
  return n;
}

/**
 * The glyph values joined digits are added up from: 1 up to the last glyph before a gap,
 * largest first. Glyphs for bigger numbers (hands: 👐 for 10) are only used for that exact
 * value, so one glyph never stands for several hands' worth.
 */
const denominations = (glyphs) => Array.from({ length: Math.max(0, contiguous(glyphs) - 1) }, (_, i) => contiguous(glyphs) - 1 - i);

/** Glyph values that add up to v, largest first (an exact glyph wins). null if impossible. */
function addUp(v, glyphs, denoms) {
  if (v === 0) return [];
  if (glyphs[v] != null) return [v];
  const parts = [];
  for (const d of denoms) while (v >= d) { parts.push(d); v -= d; }
  return v === 0 ? parts : null;
}

/** The smallest joined count that can write every digit of `base`. */
function needed(glyphs, base) {
  for (let n = 2; n <= base; n++) if (joinLimit(glyphs, n) >= base) return n;
  return 'true';
}

/** The smallest value that cannot be written with at most `count` joined glyphs. */
function joinLimit(glyphs, count) {
  const denoms = denominations(glyphs);
  const ceiling = (denoms[0] ?? 0) * count + 1;
  for (let v = 1; v < ceiling; v++) {
    const parts = addUp(v, glyphs, denoms);
    if (!parts || parts.length > count) return v;
  }
  return ceiling;
}

const allDigits = (digits, columns) => [...digits, ...(columns ? columns.flat() : [])];

const AUTO_TAGS = ['emoji', 'combining', 'multi-digit', 'native', 'skin-tone'];

/** Hand-assigned tags plus the ones that follow from the glyphs themselves. */
function autoTags(tags, digits, numbers, native) {
  const text = digits.filter(Boolean).join('');
  const derived = {
    emoji: /\uFE0F|\p{Emoji_Presentation}/u.test(text),
    combining: /[\p{M}\u200D]/u.test(strip(text)),
    'multi-digit': numbers.some((n) => n >= 10),
    native: !!native,
    'skin-tone': /\p{Emoji_Modifier_Base}/u.test(text),
  };
  return [...tags.filter((t) => !AUTO_TAGS.includes(t)), ...AUTO_TAGS.filter((t) => derived[t])];
}

function register(set) {
  // a set being replaced gives up its old aliases
  for (const [alias, id] of aliases) if (id === set.id) aliases.delete(alias);
  registry.set(set.id, set);
  for (const a of set.aliases) aliases.set(a, set.id);
  index = null;
  return set;
}

for (const def of BUILTIN) register(compile(def));
const builtin = new Set(registry.keys());

function buildIndex() {
  index = new Map();
  maxKey = 1;
  for (const set of registry.values()) {
    const entries = [
      ...Object.entries(set.glyphs).filter(([key]) => /^\d+$/.test(key) || key === 'empty'),
      ...(set.columns ? set.columns.flat().map((g) => ['', g]) : []),
    ];
    for (const [, glyph] of entries) {
      const k = strip(glyph ?? '');
      // plain letters (the A-F of hexadecimal) would make every word look like a set
      if (!k || /^[A-Za-z]$/.test(k)) continue;
      if (!index.has(k)) index.set(k, []);
      if (!index.get(k).includes(set.id)) index.get(k).push(set.id);
      if (k.length > maxKey) maxKey = k.length;
    }
  }
}

/**
 * Find which set an example belongs to.
 * @param {string} example e.g. '3️⃣', '③', '二〇二六'
 * @returns {string | null} set id, or null if nothing matches
 */
export function identify(example) {
  if (typeof example !== 'string' || !example) return null;
  if (!index) buildIndex();
  const text = strip(example);
  const votes = new Map();
  for (let i = 0; i < text.length; ) {
    let hit = 0;
    for (let len = Math.min(maxKey, text.length - i); len > 0; len--) {
      const ids = index.get(text.substr(i, len));
      if (ids) {
        for (const id of ids) votes.set(id, (votes.get(id) ?? 0) + 1);
        hit = len;
        break;
      }
    }
    i += hit || 1;
  }
  const top = Math.max(0, ...votes.values());
  if (!top) return null;
  // Ties: prefer a set whose glyph appears verbatim (keycap vs keycap-text only
  // differ by a variation selector), then registry order (more common sets first).
  const tied = [...registry.keys()].filter((id) => votes.get(id) === top);
  return (
    tied.find((id) => registry.get(id).digits.some((g) => g && example.includes(g))) ?? tied[0]
  );
}

const isSetObject = (x) =>
  x != null && typeof x === 'object' && ('digits' in x || 'extends' in x);

/** Resolve a slug, alias, example string or set object to a compiled set. */
function resolve(ref) {
  if (ref == null) ref = defaults.set;
  if (typeof ref === 'string') {
    const id = registry.has(ref) ? ref : aliases.get(ref) ?? identify(ref);
    if (id) return registry.get(id);
    throw new RangeError(
      `emcojings: unknown set "${ref}". Pass a set id (see sets()), an example such as "③", or a set object.`,
    );
  }
  // an entry from sets() stands for the registered set it describes
  if (ref && typeof ref === 'object' && ref.compatibility && registry.has(ref.id)) {
    return registry.get(ref.id);
  }
  if (isSetObject(ref)) {
    // already compiled (compiling it again would lose which glyphs are whole numbers)
    if (compiled.has(ref)) return ref;
    return compile(ref, ref.id ?? null);
  }
  throw new TypeError('emcojings: a set must be an id, an example string or a set object');
}

/**
 * Facts that affect whether a set will render on a given device, plus a rough rating.
 * Rendering finally depends on installed fonts, which code cannot see.
 */
function compat(set) {
  const text = allDigits(set.digits, set.columns).filter(Boolean).join('');
  const combining = /[\p{M}\u200D]/u.test(strip(text));
  const emoji = /\uFE0F|\p{Emoji_Presentation}/u.test(text);
  const astral = /[\u{10000}-\u{10FFFF}]/u.test(text);
  const [unicode = null, unicodeAll = null] =
    (registry.get(set.id) === set && AGES[set.id]) || [];
  const version = unicode ? parseFloat(unicode) : 0;
  const script = set.tags.includes('script');

  const notes = [];
  if (combining && emoji) notes.push('Emoji keycap sequences (digit + combining keycap); fine on most devices from about 2015.');
  if (combining && !emoji) notes.push('Built from a digit plus a combining enclosing mark; many fonts and older systems draw the mark beside or over the digit.');
  // the original emoji set (Unicode 6.0, 2010) is drawn by emoji fonts nearly everywhere
  const dated = emoji ? version > 6 : version >= 5.2;
  // emoji fonts are updated far more widely than symbol fonts, so emoji age more slowly
  const old = emoji ? version >= 13 : version >= 9;
  if (old) notes.push(`Needs Unicode ${unicode} glyphs, which older systems and many fonts lack.`);
  else if (dated) notes.push(`Needs Unicode ${unicode} glyphs; some older systems lack them.`);
  if (astral && !emoji) notes.push('Uses characters outside the Basic Multilingual Plane, which depend on symbol fonts being installed.');
  if (script) notes.push('Needs a font for this script; common on devices localised for it, less so elsewhere.');
  if (set.font) notes.push(`Needs the ${set.font} font, which almost no device has installed by default.`);

  let level = 'wide';
  if ((astral && !emoji) || dated || script) level = 'partial';
  if ((combining && !emoji) || old || (script && astral)) level = 'limited';
  if (set.font) level = 'rare';

  return { level, unicode, unicodeAll, combining, emoji, astral, font: set.font, notes };
}

function describe(set) {
  return {
    id: set.id,
    name: set.name,
    // every digit of the default base, or every glyph when digits are joined from several
    example: Array.from({ length: set.joined > 1 ? set.positional : set.defaultBase }, (_, i) => set.glyphs[i] ?? String(i))
      .filter((g) => g !== '')
      .join(set.separator),
    digits: [...set.digits],
    maxBase: set.maxBase,
    defaultBase: set.defaultBase,
    mode: set.mode ?? defaults.mode,
    joined: set.joined,
    fill: set.fill,
    columns: set.columns ? set.columns.map((row) => [...row]) : null,
    glyphs: { ...set.glyphs },
    // the largest number with a single glyph: a number glyph (⑰), or the top digit of the default base
    max: Math.max(...set.numbers, (set.joined > 1 ? set.positional : Math.min(set.defaultBase, set.positional)) - 1),
    native: !!set.native,
    empty: set.glyphs.empty ?? null,
    emptyByDefault: set.emptyByDefault,
    compatibility: compat(set),
    aliases: [...set.aliases],
    tags: [...set.tags],
  };
}

/**
 * Describe one set (by id, alias, example or object), or list all of them.
 * @param {string | object} [ref]
 */
export function sets(ref) {
  if (ref === undefined) return Array.from(registry.values(), describe);
  return describe(resolve(ref));
}

/**
 * How likely a set is to render on old or limited devices.
 * @param {string | object} [ref] id, alias, example or set object (default set if omitted)
 * @returns {{ level: 'wide' | 'partial' | 'limited' | 'rare', unicode: string | null, unicodeAll: string | null,
 *   combining: boolean, emoji: boolean, astral: boolean, font: string | null, notes: string[] }}
 */
export function compatibility(ref) {
  return compat(resolve(ref));
}

/**
 * Register a custom set so it can be used by id and found by identify().
 * Defining an id of your own again replaces that set. A built-in set cannot be replaced, and
 * neither an id nor an alias may be a name that already belongs to another set: both throw.
 * @param {string} id
 * @param {object} def { digits, multi?, glyphs?, empty?, separator?, prefix?, native?, extends? }
 */
export function define(id, def) {
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
    throw new TypeError('emcojings: set id must be lowercase letters, digits and hyphens');
  }
  if (def == null || typeof def !== 'object') throw new TypeError('emcojings: a set definition must be an object');
  if (builtin.has(id)) {
    throw new RangeError(
      `emcojings: "${id}" is a built-in set and cannot be replaced. Use another id; { extends: '${id}' } starts from it.`,
    );
  }
  // compiled before anything is registered, so a definition that throws changes nothing
  const set = compile(def, id);
  for (const name of [id, ...set.aliases]) {
    if (typeof name !== 'string' || !name) throw new TypeError('emcojings: aliases must be non-empty strings');
    const owner = registry.has(name) ? name : aliases.get(name);
    if (owner !== undefined && owner !== id) {
      throw new RangeError(`emcojings: "${name}" is already ${registry.has(name) ? 'a set' : `an alias of the set "${owner}"`}`);
    }
  }
  return describe(register(set));
}

// ---------------------------------------------------------------------------
// Conversion
// ---------------------------------------------------------------------------

// sign (only when not glued to a preceding word/number) + integer (optionally
// with thousands separators) + optional fraction
const NUMBER =
  /(?:(?<![\p{L}\p{N}.,])([-+−]))?(\d{1,3}(?:,\d{3})+(?![\d,])|\d+)(?:\.(\d+))?/gu;

/** Plain decimal string for a JS number, with exponent notation expanded. */
function plain(n) {
  if (!Number.isFinite(n)) throw new RangeError(`emcojings: cannot convert ${n}`);
  const s = String(n);
  const m = /^(-?)(\d+)(?:\.(\d+))?e([+-]\d+)$/.exec(s);
  if (!m) return s;
  const [, sign, int, frac = '', exp] = m;
  const e = Number(exp);
  const all = int + frac;
  const point = int.length + e;
  if (point <= 0) return `${sign}0.${'0'.repeat(-point)}${all}`;
  if (point >= all.length) return sign + all + '0'.repeat(point - all.length);
  return `${sign}${all.slice(0, point)}.${all.slice(point)}`;
}

function normalise(setRef, options) {
  // convert(value, { set: 'kanji', mode: 'native' }) — options in the set slot
  if (options === undefined && setRef != null && typeof setRef === 'object' && !isSetObject(setRef)) {
    options = setRef;
    setRef = undefined;
  }
  if (options != null && typeof options !== 'object') {
    throw new TypeError('emcojings: options must be an object');
  }
  for (const k of Object.keys(options ?? {})) {
    if (!OPTION_KEYS.includes(k)) throw new TypeError(`emcojings: unknown option "${k}"`);
  }
  return [setRef, fold(options ?? {})];
}

/** Decimal digit string -> digit values in another base, most significant first. */
function toBase(int, base) {
  let n = BigInt(int);
  if (n === 0n) return [0];
  const B = BigInt(base);
  const out = [];
  for (; n > 0n; n /= B) out.unshift(Number(n % B));
  return out;
}

const FRACTIONS = ['convert', 'integer', 'ratio', 'compact'];

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

// single characters for common fractions, keyed by the digits they show
const VULGAR = {
  '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗',
  '4/5': '⅘', '1/6': '⅙', '5/6': '⅚', '1/7': '⅐', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞',
  '1/9': '⅑', '1/10': '⅒',
};
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUB = '₀₁₂₃₄₅₆₇₈₉';

/**
 * A one-glyph or superscript/subscript fraction (½, ¹³⁄₁₄), when every digit of both parts
 * in the base is 0-9. null when it can't be written compactly (letter digits, base 1).
 */
function compactFraction(num, den, base) {
  if (base === 1) return null;
  const n = toBase(num.toString(), base);
  const d = toBase(den.toString(), base);
  if ([...n, ...d].some((v) => v > 9)) return null;
  const key = `${n.join('')}/${d.join('')}`;
  return VULGAR[key] ?? n.map((v) => SUPER[v]).join('') + '⁄' + d.map((v) => SUB[v]).join('');
}

/**
 * The digits after the point read as a whole number and written in another base, keeping
 * leading zeros: 0.95 in base 12 is 0.7B (95 = 7·12 + 11), 0.05 is 0.05. Not a true conversion,
 * but every decimal that ends still ends. Base 1 gives one group: [the number].
 */
function integerFraction(frac, base) {
  const zeros = frac.match(/^0*/)[0].length;
  const rest = frac.slice(zeros);
  const digits = rest ? (base === 1 ? [Number(rest)] : toBase(rest, base)) : [];
  return [...Array(zeros).fill(0), ...digits];
}

/** Decimal fraction digits -> at most `precision` digits in another base, rounded half up. */
function fracToBase(frac, base, precision) {
  const B = BigInt(base);
  const den = 10n ** BigInt(frac.length);
  const scale = B ** BigInt(precision);
  let scaled = (BigInt(frac) * scale * 2n + den) / (2n * den);
  const carry = scaled >= scale;
  if (carry) scaled -= scale;
  const digits = [];
  for (let i = 0; i < precision; i++, scaled /= B) digits.unshift(Number(scaled % B));
  while (digits.length && digits[digits.length - 1] === 0) digits.pop();
  return { carry, digits };
}

function prepare(setRef, options) {
  const given = Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined));
  const set = resolve(setRef ?? given.set);
  const opts = { ...defaults, ...(set.mode && { mode: set.mode }), ...given };
  if (!MODES.includes(opts.mode)) {
    throw new RangeError(`emcojings: mode must be one of ${MODES.join(', ')}`);
  }
  // skin tone: an explicit option, or the tone of an example used to pick the set ('✋🏽')
  const ref = typeof (setRef ?? given.set) === 'string' ? setRef ?? given.set : '';
  const modifier = opts.tone != null ? toneOf(opts.tone) : MODIFIER.test(ref) ? toneOf(ref) : null;
  const tone = (g) => (modifier == null ? g : applyTone(g, modifier));
  const setGlyphs = modifier == null ? set.glyphs : Object.fromEntries(Object.entries(set.glyphs).map(([k, g]) => [k, tone(g)]));
  const columns = set.columns && modifier != null ? set.columns.map((row) => row.map(tone)) : set.columns;
  const glyphs = opts.glyphs ? { ...setGlyphs, ...opts.glyphs } : setGlyphs;

  // joined: 1 = one glyph per digit; n = up to n glyphs add up to a digit; true = no limit
  const j = opts.joined ?? set.joined;
  const joined = j === true ? Infinity : j === false || j === 0 ? 1 : j;
  if (!(joined === Infinity || (Number.isInteger(joined) && joined >= 1))) {
    throw new RangeError('emcojings: joined must be true, false or a whole number of 1 or more');
  }
  const fill = (opts.fill ?? set.fill) && Number.isFinite(joined);
  const positional = Math.max(set.digits.length, contiguous(glyphs));
  const label = set.id ? `set "${set.id}"` : 'this set';
  let base = opts.base;
  if (base === undefined) {
    if (joined === set.joined || joined === Infinity) base = set.defaultBase;
    else if (joined === 1) base = Math.min(set.defaultBase, positional);
    else base = joinLimit(glyphs, joined);
  }
  if (!Number.isInteger(base) || base < 1) {
    throw new RangeError('emcojings: base must be a whole number of 1 or more');
  }
  if (base === 1 && joined === 1) {
    throw new RangeError('emcojings: base 1 (tally style) needs glyphs that add up: pass joined: true');
  }
  if (joined === 1 && base > positional && !(opts.mode === 'native' && set.native)) {
    throw new RangeError(
      `emcojings: ${label} has glyphs for bases up to ${positional}; base ${base} needs joined: ${needed(glyphs, base)}`,
    );
  }
  if (joined > 1 && Number.isFinite(joined) && base > joinLimit(glyphs, joined)) {
    throw new RangeError(
      `emcojings: ${label} can write bases up to ${joinLimit(glyphs, joined)} with joined: ${joined}; base ${base} needs joined: ${needed(glyphs, base)}`,
    );
  }
  if (!FRACTIONS.includes(opts.fraction)) {
    throw new RangeError(`emcojings: fraction must be one of ${FRACTIONS.map((f) => `"${f}"`).join(', ')}`);
  }
  if (!Number.isInteger(opts.precision) || opts.precision < 0) {
    throw new RangeError('emcojings: precision must be a whole number of 0 or more');
  }
  // glyphs that stand for a whole number in 'whole' and 'greedy' modes: number glyphs (🔟, ⑰)
  // and single digits of the base in use. A letter digit (𝐀) is only ten in base 11 and up.
  const numbers = new Set([...set.numbers, ...Object.keys(opts.glyphs ?? {}).filter((k) => /^\d+$/.test(k)).map(Number)]);
  const numberGlyph = (value, base) => {
    const v = Number(value);
    return numbers.has(v) || v < base ? glyphs[value] : undefined;
  };
  const keyLen = Math.max(1, ...[...numbers].map((n) => String(n).length));
  const digit = (d) => {
    const g = glyphs[d];
    if (g != null) return g;
    if (opts.missing === 'keep') return String(d);
    if (opts.missing === 'throw') throw new RangeError(`emcojings: ${label} has no glyph for ${d}`);
    return opts.missing;
  };
  return {
    set,
    opts,
    glyphs,
    keyLen,
    numberGlyph,
    digit,
    base,
    joined,
    fill,
    columns,
    denoms: denominations(glyphs),
    // what a value of zero becomes: a string (maybe ''), or null to write the zero digit
    empty:
      opts.empty === undefined
        ? set.emptyByDefault ? glyphs.empty ?? '' : null
        : opts.empty === true ? glyphs.empty ?? ''
        : typeof opts.empty === 'string' ? opts.empty
        : null,
    // joined groups such as 🖐️☝️ would run together, so they get a space unless told otherwise
    separator: opts.separator ?? (set.separator || (joined > 1 && (base > positional || fill) ? ' ' : '')),
    // glyph overrides for '.', '-' and '+' carry into native mode; `native` is more specific
    native: set.native
      ? {
          ...set.native,
          ...(opts.glyphs?.['.'] !== undefined && { point: opts.glyphs['.'] }),
          ...(opts.glyphs?.['-'] !== undefined && { minus: opts.glyphs['-'] }),
          ...(opts.glyphs?.['+'] !== undefined && { plus: opts.glyphs['+'] }),
          ...opts.native,
        }
      : null,
  };
}

function writeNumber(ctx, rawSign, rawInt, frac = '') {
  const { opts, glyphs, digit } = ctx;
  const sign = rawSign === '−' ? '-' : rawSign ?? '';
  const grouped = rawInt.includes(',');
  const int = rawInt.replace(/,/g, '');
  const isZero = !/[1-9]/.test(int + frac);

  if (isZero && ctx.empty != null) return ctx.empty;

  if (opts.mode === 'native' && ctx.native) {
    const out = writeNative(sign, int, frac, digit, ctx.native);
    if (out != null) return out;
  }

  // a fraction instead of a point: 64.95 → 64 19/20, in the base and glyphs in use
  if ((opts.fraction === 'ratio' || opts.fraction === 'compact') && /[1-9]/.test(frac)) {
    let num = BigInt(frac);
    let den = 10n ** BigInt(frac.length);
    const g = gcd(num, den);
    num /= g;
    den /= g;
    const whole = BigInt(int) ? writeNumber(ctx, '', BigInt(int).toString()) : '';
    let part = opts.fraction === 'compact' ? compactFraction(num, den, ctx.base) : null;
    let gap = part == null ? ' ' : '';
    part ??= writeNumber(ctx, '', num.toString()) + (glyphs['/'] ?? '/') + writeNumber(ctx, '', den.toString());
    // `period` (or glyphs['.']) given by the caller replaces the gap between the whole number and the fraction
    if (opts.glyphs?.['.'] !== undefined) gap = opts.glyphs['.'];
    const body = (whole ? whole + gap : '') + part;
    return [sign && (glyphs[sign] ?? sign), body].filter(Boolean).join(ctx.separator);
  }

  const { base } = ctx;
  const joined = ctx.joined > 1;

  // In base 10 the digits are the text as given (leading zeros and all). In any other
  // base the value is converted, and a rounded-up fraction can carry into the integer.
  let value = int;
  let intValues = null;
  let fracValues = frac && base !== 1 ? [...frac].map(Number) : [];
  if (base === 1) {
    // unary: the whole number is one group of glyphs that add up to it, like tally marks
    if (/[1-9]/.test(frac) && opts.fraction !== 'integer') {
      throw new RangeError('emcojings: base 1 (tally style) cannot write fractions; fraction: "integer" writes the digits after the point as a whole number');
    }
    // the fraction is a group of its own under fraction: "integer", so it has the same limit
    if (BigInt(int) > 1000000n || BigInt(frac || '0') > 1000000n) {
      throw new RangeError('emcojings: base 1 (tally style) is limited to 1,000,000');
    }
    value = BigInt(int).toString();
    intValues = [Number(value)];
    if (/[1-9]/.test(frac)) fracValues = integerFraction(frac, 1);
    else frac = '';
  } else if (base !== 10) {
    let whole = BigInt(int);
    if (frac) {
      if (opts.fraction === 'integer') {
        fracValues = integerFraction(frac, base);
      } else {
        const f = fracToBase(frac, base, opts.precision);
        if (f.carry) whole += 1n;
        fracValues = f.digits;
      }
    }
    value = whole.toString();
    intValues = toBase(value, base);
  }

  // One digit value -> glyph(s). `column` counts from the ones column; null = fraction.
  // `leading` is the first group of the integer, which is never padded.
  const place = (v, column, leading) => {
    if (joined) {
      // several glyphs add up to one digit, largest first, like counting on fingers
      const parts = addUp(v, glyphs, ctx.denoms);
      if (!parts || parts.length > ctx.joined) {
        throw new RangeError(`emcojings: ${v} cannot be written with joined: ${ctx.joined} in this set`);
      }
      // the last glyph of a group uses the set's ones-column row, so a pair reads as two
      // mirrored hands (hands: 🖐️ + 👆 rather than 🖐️ + ☝️)
      const mirror = ctx.columns?.[0];
      const out = parts.map((p, i) => {
        const last = i > 0 && i === parts.length - 1;
        const custom = opts.glyphs && opts.glyphs[p] != null;
        return last && mirror && !custom ? mirror[p] ?? digit(p) : digit(p);
      });
      // a group padded to full size keeps columns lined up: 19 in dice is ⚀ ◻◻◻
      const size = ctx.fill && !leading ? ctx.joined : 1;
      while (out.length < size) out.push(digit(0));
      return out.join('');
    }
    const rows = column == null ? null : ctx.columns;
    const custom = opts.glyphs && opts.glyphs[v] != null;
    return (!custom && rows ? rows[column % rows.length][v] : null) ?? digit(v);
  };

  const tokens = [];
  if (sign) tokens.push(glyphs[sign] ?? sign);
  if (ctx.set.prefix) tokens.push(ctx.set.prefix);

  const canonical = value === '0' || value[0] !== '0';
  if ((opts.mode === 'whole' || joined) && canonical && ctx.numberGlyph(value, base) != null) {
    tokens.push(ctx.numberGlyph(value, base));
  } else if (opts.mode === 'greedy' && base === 10) {
    for (let i = 0; i < int.length; ) {
      let len = int[i] === '0' ? 1 : Math.min(ctx.keyLen, int.length - i);
      while (len > 1 && ctx.numberGlyph(int.substr(i, len), base) == null) len--;
      tokens.push(len > 1 ? ctx.numberGlyph(int.substr(i, len), base) : digit(int[i]));
      i += len;
    }
  } else {
    const values = intValues ?? [...int].map(Number);
    const comma = glyphs[','] ?? ',';
    values.forEach((v, i) => {
      const column = values.length - 1 - i;
      // keep the caller's thousands separators in plain decimal digit mode
      if (grouped && base === 10 && opts.mode === 'digits' && i > 0 && (column + 1) % 3 === 0) tokens.push(comma);
      tokens.push(place(v, column, i === 0));
    });
  }

  if (fracValues.length) {
    tokens.push(glyphs['.'] ?? '.');
    for (const v of fracValues) tokens.push(place(v, null, false));
  }
  return tokens.join(ctx.separator);
}

function run(ctx, value) {
  let text;
  if (typeof value === 'number') text = plain(value);
  else if (typeof value === 'bigint') text = value.toString();
  else if (typeof value === 'string') text = value;
  else throw new TypeError('emcojings: value must be a number, bigint or string');
  return text.replace(NUMBER, (_, sign, int, frac) => writeNumber(ctx, sign, int, frac));
}

/**
 * Convert a number (or every number inside a string) to a symbol set.
 *
 *   convert(2026)                              // '2️⃣0️⃣2️⃣6️⃣'
 *   convert(2026, 'circled')                   // by id
 *   convert(2026, '❸')                         // by example
 *   convert(2026, 'kanji', { mode: 'native' }) // '二千二十六'
 *   convert(2026, { set: 'bold' })             // options only
 *
 * @param {number | bigint | string} value
 * @param {string | object} [set] id, alias, example glyph(s) or set object
 * @param {object} [options]
 * @returns {string}
 */
export function convert(value, set, options) {
  const [ref, opts] = normalise(set, options);
  return run(prepare(ref, opts), value);
}

/**
 * Build a reusable converter. Same (set, options) arguments as convert().
 *
 *   const n = converter('3️⃣');
 *   n(42);                     // '4️⃣2️⃣'
 *   n(42, { separator: ' ' }); // per-call override
 *   n.set;                     // 'keycap'
 */
export function converter(set, options) {
  const [ref, base] = normalise(set, options);
  const ctx = prepare(ref, base);
  const resolved = ctx.set;
  const fn = (value, override) => {
    if (override == null) return run(ctx, value);
    const [r, o] = normalise(override, undefined);
    return run(prepare(r ?? o.set ?? resolved, { ...merge(base, o), set: undefined }), value);
  };
  const info = describe(resolved);
  Object.defineProperties(fn, {
    set: { value: resolved.id, enumerable: true },
    example: { value: info.example, enumerable: true },
    info: { value: Object.freeze(info), enumerable: true },
    options: { value: Object.freeze({ ...ctx.opts, set: resolved.id }), enumerable: true },
    with: {
      value: (s, o) => {
        const [r2, o2] = normalise(s, o);
        return converter(r2 ?? o2.set ?? resolved, { ...merge(base, o2), set: undefined });
      },
    },
  });
  return fn;
}

/**
 * A number "pangram": one short sentence that uses every digit, a decimal point, a minus,
 * a plus, a 10 (for sets with a single glyph for it) and a lone zero. No thousands
 * separators, so nobody assumes the library adds them.
 */
const PANGRAM = 'Fox paid $64.95 for 13728 jumps at -5°, scored +10 with 0 faults.';
const UNARY_PANGRAM = 'Fox paid $23 for 7 jumps at -4°, scored +10 with 0 faults.';

function sampleOne(ref, opts, style) {
  const ctx = prepare(ref, opts);
  // base 1 (tally style) has no fractions and grows with the number, so it gets small numbers
  if (style === 'pangram') return convert(ctx.base === 1 ? UNARY_PANGRAM : PANGRAM, ref, opts);
  const each = (list, o) => list.map((n) => convert(n, ctx.set, { ...opts, ...o })).join(' ');
  // every digit of the base in use (0 to 10 for base 1)
  const count = ctx.base === 1 ? 11 : ctx.base;
  // number glyphs above the base (🔟, ⑩ … ㊿); letter digits are already in the list above
  const multi = Object.keys(ctx.glyphs)
    .filter((k) => /^\d+$/.test(k) && Number(k) >= count && ctx.numberGlyph(k, 0) != null)
    .sort((a, b) => a - b);
  const parts = [each(Array.from({ length: count }, (_, i) => String(i)), { empty: false })];
  if (multi.length) parts.push(each(multi, { mode: 'whole' }));
  if (ctx.native && ctx.opts.mode === 'native') parts.push(each(['10', '100', '1000', '10000', '100000000']));
  parts.push(each(ctx.base === 1 ? ['-1', '+1'] : ['-1', '+1', '0.5']));
  if (ctx.glyphs.empty != null) parts.push(ctx.glyphs.empty);
  return parts.join('  ');
}

/**
 * Show a set in action without having to think of test numbers.
 *
 *   sample('③')                         // the number pangram, converted
 *   sample('③', { style: 'sequence' })  // plain run: digits, multi-digit glyphs, signs
 *   sample(['③', 'kanji'])              // one labelled line per set
 *   sample(sets())                      // every set
 *
 * Takes the same options as convert(), plus `style: 'pangram' | 'sequence'`.
 * @returns {string}
 */
export function sample(set, options) {
  let many = Array.isArray(set) ? set : null;
  if (!many && options === undefined && set && typeof set === 'object' && !isSetObject(set) && !set.compatibility) {
    options = set;
    set = undefined;
  }
  const { style = 'pangram', ...opts } = options ?? {};
  if (style !== 'pangram' && style !== 'sequence') {
    throw new RangeError('emcojings: style must be "pangram" or "sequence"');
  }
  if (!many) return sampleOne(set ?? opts.set, opts, style);
  const rows = many.map((ref) => {
    const s = resolve(ref);
    return [s.id ?? s.name, sampleOne(s, { ...opts, set: undefined }, style)];
  });
  const width = Math.max(0, ...rows.map(([id]) => id.length));
  return rows.map(([id, text]) => `${id.padEnd(width)}  ${text}`).join('\n');
}
sample.text = PANGRAM;

export default { convert, converter, identify, sets, compatibility, sample, define, defaults, tones };
