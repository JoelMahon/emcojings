// Built-in symbol sets. Most have a glyph for each digit 0-9; a few have fewer and write in a lower base or join glyphs.
// Each definition: { id, name, digits[10], multi?, glyphs?, empty?, separator?,
//                    prefix?, native?, aliases?, tags? }

const cp = (...c) => String.fromCodePoint(...c);
const seq = (start, n = 10) => Array.from({ length: n }, (_, i) => cp(start + i));
const zeroPlus = (zero, one) => [cp(zero), ...seq(one, 9)];
const combining = (...suffix) => Array.from({ length: 10 }, (_, i) => i + cp(...suffix));
// Capital letters A-Z as the digits 10-35, so these sets can write hexadecimal and up to base 36.
const letters = (a, holes = {}) =>
  Array.from({ length: 26 }, (_, i) => holes[String.fromCharCode(65 + i)] ?? cp(a + i));
const run = (from, start, n) =>
  Object.fromEntries(seq(start, n).map((g, i) => [from + i, g]));

const KANJI_NATIVE = {
  units: ['', '十', '百', '千'],
  big: ['', '万', '億', '兆', '京', '垓', '𥝱', '穣', '溝', '澗', '正', '載', '極'],
  zero: '零',
  point: '点',
  minus: 'マイナス',
  plus: 'プラス',
  keepOne: false,
};

/** [slug, display name, code point of zero] for every other Unicode decimal-digit script. */
const SCRIPTS = [["arabic-indic","Arabic-Indic",1632],["extended-arabic-indic","Extended Arabic-Indic",1776],["nko","N'Ko",1984],["devanagari","Devanagari",2406],["bengali","Bengali",2534],["gurmukhi","Gurmukhi",2662],["gujarati","Gujarati",2790],["oriya","Oriya",2918],["tamil","Tamil",3046],["telugu","Telugu",3174],["kannada","Kannada",3302],["malayalam","Malayalam",3430],["sinhala-lith","Sinhala Lith",3558],["thai","Thai",3664],["lao","Lao",3792],["tibetan","Tibetan",3872],["myanmar","Myanmar",4160],["myanmar-shan","Myanmar Shan",4240],["khmer","Khmer",6112],["mongolian","Mongolian",6160],["limbu","Limbu",6470],["new-tai-lue","New Tai Lue",6608],["tai-tham-hora","Tai Tham Hora",6784],["tai-tham-tham","Tai Tham Tham",6800],["balinese","Balinese",6992],["sundanese","Sundanese",7088],["lepcha","Lepcha",7232],["ol-chiki","Ol Chiki",7248],["vai","Vai",42528],["saurashtra","Saurashtra",43216],["kayah-li","Kayah Li",43264],["javanese","Javanese",43472],["myanmar-tai-laing","Myanmar Tai Laing",43504],["cham","Cham",43600],["meetei-mayek","Meetei Mayek",44016],["osmanya","Osmanya",66720],["hanifi-rohingya","Hanifi Rohingya",68912],["brahmi","Brahmi",69734],["sora-sompeng","Sora Sompeng",69872],["chakma","Chakma",69942],["sharada","Sharada",70096],["khudawadi","Khudawadi",70384],["newa","Newa",70736],["tirhuta","Tirhuta",70864],["modi","Modi",71248],["takri","Takri",71360],["ahom","Ahom",71472],["warang-citi","Warang Citi",71904],["dives-akuru","Dives Akuru",72016],["bhaiksuki","Bhaiksuki",72784],["masaram-gondi","Masaram Gondi",73040],["gunjala-gondi","Gunjala Gondi",73120],["kawi","Kawi",73552],["mro","Mro",92768],["tangsa","Tangsa",92864],["pahawh-hmong","Pahawh Hmong",93008],["nyiakeng-puachue-hmong","Nyiakeng Puachue Hmong",123200],["wancho","Wancho",123632],["nag-mundari","Nag Mundari",124144],["adlam","Adlam",125264]];
const SCRIPT_ALIASES = { 'arabic-indic': ['arabic'], 'extended-arabic-indic': ['persian', 'urdu'], 'devanagari': ['hindi'] };

export const BUILTIN = [
  // ---- emoji ---------------------------------------------------------------
  { id: 'keycap', name: 'Keycap emoji', aliases: ['emoji'],
    digits: combining(0xfe0f, 0x20e3), multi: { 10: '🔟' }, glyphs: { '-': '➖', '+': '➕' } },
  { id: 'keycap-text', name: 'Keycap (text style)',
    digits: combining(0x20e3) },

  // ---- enclosed ------------------------------------------------------------
  { id: 'circled', name: 'Circled',
    digits: zeroPlus(0x24ea, 0x2460),
    multi: { ...run(10, 0x2469, 11), ...run(21, 0x3251, 15), ...run(36, 0x32b1, 15) } },
  { id: 'circled-negative', name: 'Negative circled',
    digits: zeroPlus(0x24ff, 0x2776), multi: { 10: '❿', ...run(11, 0x24eb, 10) } },
  { id: 'circled-sans', name: 'Circled sans-serif',
    digits: zeroPlus(0x1f10b, 0x2780), multi: { 10: '➉' } },
  { id: 'circled-sans-negative', name: 'Negative circled sans-serif',
    digits: zeroPlus(0x1f10c, 0x278a), multi: { 10: '➓' } },
  { id: 'double-circled', name: 'Double circled',
    digits: ['Ⓞ', ...seq(0x24f5, 9)], multi: { 10: '⓾' } }, // no double circled zero exists: circled capital O
  { id: 'enclosed-circle', name: 'Digit + combining circle',
    digits: combining(0x20dd) },
  { id: 'enclosed-square', name: 'Digit + combining square',
    digits: combining(0x20de) },

  // ---- typographic ---------------------------------------------------------
  { id: 'bold', name: 'Mathematical bold', digits: [...seq(0x1d7ce), ...letters(0x1d400)] },
  // double-struck C H N P Q R Z were encoded earlier, as letterlike symbols
  { id: 'double-struck', name: 'Mathematical double-struck',
    digits: [...seq(0x1d7d8), ...letters(0x1d538, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' })] },
  { id: 'sans', name: 'Mathematical sans-serif', digits: [...seq(0x1d7e2), ...letters(0x1d5a0)] },
  { id: 'sans-bold', name: 'Mathematical sans-serif bold', digits: [...seq(0x1d7ec), ...letters(0x1d5d4)] },
  { id: 'monospace', name: 'Mathematical monospace', digits: [...seq(0x1d7f6), ...letters(0x1d670)] },
  { id: 'superscript', name: 'Superscript',
    digits: ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'],
    glyphs: { '-': '⁻', '+': '⁺', '.': '˙' } }, // no superscript full stop exists: dot above
  { id: 'subscript', name: 'Subscript',
    digits: seq(0x2080), glyphs: { '-': '₋', '+': '₊' } },
  { id: 'fullwidth', name: 'Fullwidth',
    digits: [...seq(0xff10), ...letters(0xff21)], glyphs: { '-': '－', '+': '＋', '.': '．', ',': '，' } },
  { id: 'segmented', name: 'Seven-segment', digits: seq(0x1fbf0) },
  { id: 'outlined', name: 'Outlined', digits: [...seq(0x1ccf0), ...letters(0x1ccd6)] },

  // ---- kanji / CJK ---------------------------------------------------------
  { id: 'kanji', name: 'Kanji', aliases: ['japanese'],
    digits: [...'〇一二三四五六七八九'], glyphs: { '.': '・' }, empty: '空',
    native: KANJI_NATIVE },
  { id: 'kanji-formal', name: 'Kanji, formal (daiji)', aliases: ['daiji'],
    digits: [...'零壱弐参四五六七八九'], glyphs: { '.': '・' }, empty: '無',
    native: { ...KANJI_NATIVE, units: ['', '拾', '百', '千'], keepOne: true } },
  { id: 'kanji-circled', name: 'Circled kanji',
    digits: ['◯', ...seq(0x3280, 9)], multi: { 10: '㊉' }, empty: '🈳' },
  { id: 'kanji-hour', name: 'Telegraph hours (digit + 点)',
    digits: seq(0x3358), multi: run(10, 0x3362, 15) },
  { id: 'chinese-financial', name: 'Chinese financial',
    digits: [...'零壹貳參肆伍陸柒捌玖'] },
  { id: 'suzhou', name: 'Suzhou numerals', aliases: ['hangzhou'],
    digits: ['〇', ...seq(0x3021, 9)] },

  // ---- other number systems & abstract ------------------------------------
  { id: 'mayan', name: 'Mayan', base: 20,
    digits: seq(0x1d2e0), multi: run(10, 0x1d2ea, 10) },
  { id: 'kaktovik', name: 'Kaktovik', base: 20,
    digits: seq(0x1d2c0), multi: run(10, 0x1d2ca, 10) },
  { id: 'braille', name: 'Braille',
    digits: [...'⠚⠁⠃⠉⠙⠑⠋⠛⠓⠊'], prefix: '⠼', glyphs: { '.': '⠲' } },
  { id: 'morse', name: 'Morse code', separator: ' ',
    digits: ['-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.'] },
  { id: 'domino-vertical', name: 'Dominoes, vertical (pip total)', aliases: ['domino', 'dominoes'],
    digits: [0, 1, 2, 3, 4, 5, 6, 13, 20, 27].map((n) => cp(0x1f063 + n)) },
  { id: 'domino-horizontal', name: 'Dominoes, horizontal (pip total)',
    digits: [0, 1, 2, 3, 4, 5, 6, 13, 20, 27].map((n) => cp(0x1f031 + n)) },

  // ---- sets with an adopted zero (Unicode has none for them) ---------------
  ...[['spades', 0x1f0a1, ['cards', 'playing-cards']], ['hearts', 0x1f0b1], ['diamonds', 0x1f0c1], ['clubs', 0x1f0d1]]
    .map(([suit, ace, aliases = []]) => ({
      id: `cards-${suit}`, name: `Playing cards, ${suit} (card back as zero)`, aliases,
      digits: ['🂠', ...seq(ace, 9)], multi: { 10: cp(ace + 9) },
    })),
  { id: 'tarot', name: 'Tarot trumps (the Fool is zero)',
    digits: seq(0x1f0e0), multi: run(10, 0x1f0ea, 12) },
  ...[['mahjong', 'characters', 0x1f007, ['mahjong-characters']], ['mahjong-bamboo', 'bamboo', 0x1f010], ['mahjong-circles', 'circles', 0x1f019]]
    .map(([id, suit, one, aliases = []]) => ({
      id, name: `Mahjong tiles, ${suit} (white dragon as zero)`, aliases,
      digits: ['🀆', ...seq(one, 9)],
    })),
  { id: 'clock', name: "Clock faces (twelve o'clock as zero)", aliases: ['clocks'], base: 12,
    digits: ['🕛', ...seq(0x1f550, 9)], multi: { 10: '🕙', 11: '🕚' } },
  // Six glyphs, so base 6 at most. By default numbers are written the way children count:
  // decimal digits, with 6-9 shown as an open hand plus the rest (mode 'joined').
  // Mirroring: 6-9 put a back-of-hand glyph on the right where Unicode has one (👆 🤚), so the
  // two thumbs face inwards, and 10 is the two-handed 👐. The same row is the ones column in
  // positional base 6. Unicode has no mirrored ✌️, 🤟 or 🖐️, so 7 and 8 cannot mirror.
  { id: 'hands', name: 'Hand gestures (fist to open hand)', aliases: ['fingers'], joined: 2, fill: false, base: 10,
    digits: ['✊', '☝️', '✌️', '🤟', '✋', '🖐️'], multi: { 10: '👐' },
    glyphs: { '-': '➖', '+': '➕' },
    columns: [['👊', '👆', null, null, '🤚', null], null] },
  // Seven glyphs, so base 7 one die per digit. By default up to three dice add up to a digit,
  // giving base 19 (⚅⚅⚅ = 18), with groups padded by blank faces: 19 is ⚀ ◻◻◻.
  { id: 'dice', name: 'Dice (blank face as zero)', aliases: ['die'], joined: 3,
    digits: ['◻', ...seq(0x2680, 6)] },
  // Count sets: the digit is the number of marks, and zero is an empty outline.
  // Dots: the dot punctuation family (one to five dots), with a hollow bullet for zero.
  { id: 'dots', name: 'Dots (one to five, hollow zero)', aliases: ['pips'],
    digits: ['◦', '·', '⁚', '⁖', '⁘', '⁙'] },
  // Dashes: a heavy bar, then two to four dashes, with an outlined bar for zero.
  { id: 'dashes', name: 'Dashes (a bar, then two to four dashes; outlined zero)', aliases: ['ticks'],
    digits: ['▯', '┃', '╏', '┇', '┋'] },
  // Babylonian base 60: each digit is a tens sign then a units sign (𒐏𒐋 = 46). There is
  // no zero sign in Unicode, and the scribes left a gap, so a zero digit borrows 𒑲 (a
  // diagonal colon, close to the later placeholder) and a zero value is nothing.
  // Few devices have a cuneiform font, hence the font note and the 'rare' rating.
  { id: 'babylonian', name: 'Babylonian cuneiform (base 60)', aliases: ['cuneiform', 'sexagesimal'], base: 60,
    separator: ' ', font: 'Noto Sans Cuneiform',
    digits: ["𒑲", "𒁹", "𒈫", "𒐈", "𒐉", "𒐊", "𒐋", "𒐌", "𒐍", "𒐎", "𒌋", "𒌋𒁹", "𒌋𒈫", "𒌋𒐈", "𒌋𒐉", "𒌋𒐊", "𒌋𒐋", "𒌋𒐌", "𒌋𒐍", "𒌋𒐎", "𒎙", "𒎙𒁹", "𒎙𒈫", "𒎙𒐈", "𒎙𒐉", "𒎙𒐊", "𒎙𒐋", "𒎙𒐌", "𒎙𒐍", "𒎙𒐎", "𒌍", "𒌍𒁹", "𒌍𒈫", "𒌍𒐈", "𒌍𒐉", "𒌍𒐊", "𒌍𒐋", "𒌍𒐌", "𒌍𒐍", "𒌍𒐎", "𒐏", "𒐏𒁹", "𒐏𒈫", "𒐏𒐈", "𒐏𒐉", "𒐏𒐊", "𒐏𒐋", "𒐏𒐌", "𒐏𒐍", "𒐏𒐎", "𒐐", "𒐐𒁹", "𒐐𒈫", "𒐐𒐈", "𒐐𒐉", "𒐐𒐊", "𒐐𒐋", "𒐐𒐌", "𒐐𒐍", "𒐐𒐎"] },
  // Tally marks: base 1, so the whole number is one group of gates (卌 = 5) and strokes.
  // A zero value is nothing; ∅ only marks a zero digit if you ask for a positional base.
  { id: 'tally', name: 'Tally marks (base 1, 卌 for five)', aliases: ['tallies'], base: 1, joined: true,
    fill: false, separator: ' ', digits: ['∅', '|', '||', '|||', '||||', '卌'] },
  // Quarter-filled circles: empty, a quarter, half, three quarters, full. Base 5.
  { id: 'quarters', name: 'Quarter-filled circles (base 5)', aliases: ['pie', 'quarter-circles'], base: 5,
    digits: ['○', '◔', '◑', '◕', '●'] },
  // Clock faces with the half hours: twelve, twelve-thirty, one, one-thirty ... base 24.
  { id: 'clock-half', name: 'Clock faces with half hours (base 24)', aliases: ['half-hours'], base: 24,
    digits: ['🕛', '🕧', ...Array.from({ length: 11 }, (_, i) => [cp(0x1f550 + i), cp(0x1f55c + i)]).flat()] },
  // Moon phases from new to waning crescent: base 8.
  { id: 'moon', name: 'Moon phases (base 8)', aliases: ['moon-phases'], base: 8,
    digits: ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'] },
  // I Ching. Solid (yang) lines are 1, broken (yin) lines 0, bottom line most significant,
  // as in Leibniz's binary reading: ☷ = 0 … ☰ = 7, ䷁ = 0 … ䷀ = 63. Unicode stores the
  // hexagrams in King Wen order, so their digits are listed by value, not by code point.
  { id: 'ching-monograms', name: 'I Ching monograms (base 2)', aliases: ['yin-yang'], base: 2,
    digits: ['⚋', '⚊'] },
  { id: 'ching-digrams', name: 'I Ching digrams (base 4)', aliases: ['digrams'], base: 4,
    digits: ['⚏', '⚎', '⚍', '⚌'] },
  { id: 'ching-trigrams', name: 'I Ching trigrams (base 8)', aliases: ['ching', 'i-ching', 'trigrams'], base: 8,
    digits: ['☷', '☶', '☵', '☴', '☳', '☲', '☱', '☰'] },
  { id: 'ching-hexagrams', name: 'I Ching hexagrams (base 64)', aliases: ['hexagrams'], base: 64,
    digits: [...'䷁䷖䷇䷓䷏䷢䷬䷋䷎䷳䷦䷴䷽䷷䷞䷠䷆䷃䷜䷺䷧䷿䷮䷅䷭䷑䷯䷸䷟䷱䷛䷫䷗䷚䷂䷩䷲䷔䷐䷘䷣䷕䷾䷤䷶䷝䷰䷌䷒䷨䷻䷼䷵䷥䷹䷉䷊䷙䷄䷈䷡䷍䷪䷀'] },
  { id: 'counting-rods', name: 'Counting rods (〇 as zero)',
    digits: ['〇', ...seq(0x1d360, 9)] },

  // ---- scripts -------------------------------------------------------------
  ...SCRIPTS.map(([id, name, zero]) => ({
    id, name: `${name} digits`, digits: seq(zero),
    ...(SCRIPT_ALIASES[id] ? { aliases: SCRIPT_ALIASES[id] } : {}),
  })),

  // ---- identity ------------------------------------------------------------
  { id: 'ascii', name: 'ASCII (unchanged)', aliases: ['plain', 'none'],
    digits: [...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'] },
];

// ---------------------------------------------------------------------------
// Tags. Hand-assigned here; 'emoji', 'combining', 'multi-digit' and 'native' are
// added automatically from each set's glyphs (see compile() in index.js).
//
//   arabic-numerals  drawn as the familiar 0-9 shapes, restyled or enclosed
//   script           the digits of another writing system
//   cjk              kanji / Chinese characters and related East Asian forms
//   numeral-system   a number system of its own (Mayan, Kaktovik, Suzhou, rods)
//   abstract         not digit shapes at all: games, codes, clock faces
//   enclosed         inside a circle, square or keycap
//   styled           a typographic variant (bold, superscript, fullwidth ...)
//   game             playing cards, tarot, mahjong, dominoes
//   code             an encoding of digits (braille, Morse)
//   formal           anti-forgery / financial forms
//   historic         no longer in everyday use
//   adopted-zero     the zero is borrowed, as Unicode has none for the set
//   rtl              right-to-left digits; renderers may reorder them
// ---------------------------------------------------------------------------
const A = 'arabic-numerals';
const TAGS = {
  keycap: [A, 'enclosed'],
  'keycap-text': [A, 'enclosed'],
  circled: [A, 'enclosed'],
  'circled-negative': [A, 'enclosed'],
  'circled-sans': [A, 'enclosed'],
  'circled-sans-negative': [A, 'enclosed'],
  'double-circled': [A, 'enclosed', 'adopted-zero'],
  'enclosed-circle': [A, 'enclosed'],
  'enclosed-square': [A, 'enclosed'],
  bold: [A, 'styled'],
  'double-struck': [A, 'styled'],
  sans: [A, 'styled'],
  'sans-bold': [A, 'styled'],
  monospace: [A, 'styled'],
  superscript: [A, 'styled'],
  subscript: [A, 'styled'],
  fullwidth: [A, 'styled'],
  segmented: [A, 'styled'],
  outlined: [A, 'styled'],
  ascii: [A],
  kanji: ['cjk'],
  'kanji-formal': ['cjk', 'formal'],
  'kanji-circled': ['cjk', 'enclosed'],
  'kanji-hour': ['cjk', A],
  'chinese-financial': ['cjk', 'formal'],
  suzhou: ['cjk', 'numeral-system'],
  'counting-rods': ['cjk', 'numeral-system', 'historic', 'adopted-zero'],
  mayan: ['numeral-system', 'historic'],
  kaktovik: ['numeral-system'],
  braille: ['abstract', 'code'],
  morse: ['abstract', 'code'],
  'domino-vertical': ['abstract', 'game'],
  'domino-horizontal': ['abstract', 'game'],
  'cards-spades': ['abstract', 'game', 'adopted-zero'],
  'cards-hearts': ['abstract', 'game', 'adopted-zero'],
  'cards-diamonds': ['abstract', 'game', 'adopted-zero'],
  'cards-clubs': ['abstract', 'game', 'adopted-zero'],
  tarot: ['abstract', 'game'],
  mahjong: ['abstract', 'game', 'adopted-zero'],
  'mahjong-bamboo': ['abstract', 'game', 'adopted-zero'],
  'mahjong-circles': ['abstract', 'game', 'adopted-zero'],
  clock: ['abstract', 'adopted-zero'],
  hands: ['abstract'],
  dice: ['abstract', 'game', 'adopted-zero'],
  dots: ['abstract', 'count'],
  tally: ['abstract', 'count'],
  babylonian: ['numeral-system', 'historic', 'adopted-zero'],
  quarters: ['abstract'],
  'clock-half': ['abstract', 'adopted-zero'],
  moon: ['abstract'],
  'ching-monograms': ['abstract', 'code', 'historic'],
  'ching-digrams': ['abstract', 'code', 'historic'],
  'ching-trigrams': ['abstract', 'code', 'historic'],
  'ching-hexagrams': ['abstract', 'code', 'historic'],
  dashes: ['abstract', 'count'],
};
const RTL = ['arabic-indic', 'nko', 'hanifi-rohingya', 'adlam'];
for (const def of BUILTIN) {
  def.tags = TAGS[def.id] ?? (RTL.includes(def.id) ? ['script', 'rtl'] : ['script']);
  // a borrowed zero, or a count of nothing, reads best as nothing at all: convert(0) gives ''.
  // Zero digits inside a number keep their glyph, so 2026 still differs from 226.
  def.emptyByDefault = def.tags.includes('adopted-zero') || def.tags.includes('count');
}
