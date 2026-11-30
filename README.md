# emcojings

Convert numbers to emoji and Unicode digit sets: keycaps 1️⃣, circled ①, bold 𝟏, kanji 一, and 100 more. Pick a set by name, or by pasting an example glyph.

- Every function takes the same arguments: `(value, set?, options?)`
- Choose a set by id (`'circled'`), alias (`'persian'`), or example (`'③'`)
- Numbers above 9 are written digit by digit, or with a single glyph where one exists (🔟, ⑰, ㊿)
- Japanese numbers written the Japanese way (`二千二十六`), including decimals and negatives
- Number bases from 1 to 64, depending on the set: clock faces in base 12, Mayan in base 20, tally marks in base 1
- Accepts numbers, BigInts, and text with numbers in it
- Zero dependencies, ESM and CommonJS, TypeScript types included

```bash
npm install emcojings
```

## Usage

```js
import { convert, converter, identify, sets, compatibility, sample } from 'emcojings';

convert(2026);                               // '2️⃣0️⃣2️⃣6️⃣'   (default set: keycap)
convert(2026, 'circled');                    // '②⓪②⑥'     by id
convert(2026, '❸');                          // '❷⓿❷❻'     by example
convert(2026, 'kanji');                      // '二〇二六'
convert(2026, 'kanji', { mode: 'native' });  // '二千二十六'
convert(-3.14, 'superscript');               // '⁻³˙¹⁴'
convert('Room 101, floor 3', 'bold');        // 'Room 𝟏𝟎𝟏, floor 𝟑'
```

To reuse one conversion, make a converter. It takes the same `(set, options)` and returns a function:

```js
const n = converter('3️⃣');           // or converter('keycap'), converter({ set: 'keycap', mode: 'whole' })

n(42);                               // '4️⃣2️⃣'
n(42, { separator: ' ' });           // '4️⃣ 2️⃣'   per-call override
n.set;                               // 'keycap'
n.example;                           // '0️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣8️⃣9️⃣'
const big = n.with({ mode: 'whole' });
big(10);                             // '🔟'
```

To find out which set a glyph belongs to, or to read a set's details:

```js
identify('③');        // 'circled'
identify('二〇二六');   // 'kanji'
identify('hello');    // null

sets('③');            // { id: 'circled', name: 'Circled', example: '⓪①②③④⑤⑥⑦⑧⑨', max: 50, ... }
sets();               // every set, in the same shape
```

## API

| Function | Returns |
|---|---|
| `convert(value, set?, options?)` | The converted string. |
| `converter(set?, options?)` | A reusable function `(value, override?) => string` with `.set`, `.example`, `.info`, `.options` and `.with(set?, options?)`. |
| `identify(example)` | The id of the set the example belongs to, or `null`. |
| `sets(ref?)` | Metadata for one set (glyphs, tags, compatibility ...), or an array for all sets when called with no argument. |
| `compatibility(set?)` | Facts and a rough rating for how widely a set renders (see below). |
| `sample(set?, options?)` | A ready-made demonstration of one set or several (see below). |
| `define(id, definition)` | Registers a custom set so it works by id and by example. |

`value` is a number, BigInt or string. In a string, every number is converted and everything else is left alone.

`set` is an id, alias, example string or a set definition object. It can also be given as `options.set`, so `convert(5, { set: 'bold' })` works too.

### Options

| Option | Default | Meaning |
|---|---|---|
| `set` | `'keycap'` | Which set to use. |
| `mode` | `'digits'` | `'digits'`: one value per digit. `'whole'`: a single glyph if the set has one for the whole integer (10 → 🔟, 17 → ⑰), otherwise digits. `'greedy'`: longest multi-digit glyphs from the left (2026 → ⑳㉖). `'native'`: the set's own number system (`kanji` and `kanji-formal` only; other sets fall back to digits). |
| `joined` | the set's own: 1 for most, 2 for `hands`, 3 for `dice`, unlimited for `tally` | How many glyphs may add up to one digit. See [Joining glyphs](#joining-glyphs). |
| `fill` | the set's own: on, except `hands` and `tally` | Pad each joined group after the first to its full size with the zero glyph. |
| `blankZero` | `false` | Write zero digits as a blank. Shorthand for `glyphs: { 0: '⠀' }`. |
| `tone` | none | Skin tone for glyphs that can take one, such as `hands`. See [Skin tones](#skin-tones). |
| `base` | the set's `defaultBase`, usually 10 | The number base to write in. See [Number bases](#number-bases). |
| `precision` | `6` | Most fraction digits when the base is not 10 (rounded). |
| `fraction` | `'convert'` | How the part after the point is written: `'convert'`, `'integer'`, `'ratio'` (64 19/20) or `'compact'` (64¹⁹⁄₂₀). See [Fractions](#fractions). |
| `empty` (or `nothing`, `null`) | `''` for sets with a borrowed zero, otherwise off | What a value of zero becomes. See [Zero](#zero). |
| `zero` | the set's own | Glyph for a 0 digit inside a number, such as the 0 in 105. Shorthand for `glyphs: { 0: … }`. |
| `separator` | set's own, usually `''` | Text placed between glyphs. |
| `period` | set's own, usually `.` | Decimal point glyph: `convert(3.14, 'bold', { period: '•' })` → 𝟑•𝟏𝟒. |
| `minus` (or `negative`) | set's own, usually `-` | Negative sign glyph. |
| `plus` (or `positive`) | set's own, usually `+` | Positive sign glyph. Only replaces a `+` already in the input (`convert('+5')`); one is never added. |
| `glyphs` | none | Per-glyph overrides: `{ 0: '🅾️', 10: '🔟', '-': '➖', '.': '•', ',': ' ', empty: '🫙' }`. |
| `missing` | `'keep'` | For custom sets with gaps: `'keep'` the plain digit, `'throw'`, or a replacement string. |
| `native` | none | Overrides for native mode, e.g. `{ zero: '〇', keepOne: true }`. |

`period`, `minus` and `plus` are shorthand for `glyphs['.']`, `glyphs['-']` and `glyphs['+']`, and they apply in every mode, including native kanji. Setting the same glyph both ways in one options object logs a warning (once) and the named option wins.

An unknown option throws, so a typo such as `mdoe` is caught.

### Seeing a set in action

`sample()` converts a ready-made sentence that uses every digit, a decimal point, a minus, a plus, a 10, and a lone zero, so you can judge a set without inventing test numbers:

```js
sample('➂');
// Fox paid $➅➃.➈➄ for ➀➂➆➁➇ jumps at -➄°, scored +➀🄋 with 🄋 faults.

sample('kanji', { mode: 'native', empty: true });
// Fox paid $六十四点九五 for 一万三千七百二十八 jumps at マイナス五°, scored プラス十 with 空 faults.

sample('③', { style: 'sequence' });   // no sentence: digits, multi-digit glyphs, then signs
// ⓪ ① ② ③ ④ ⑤ ⑥ ⑦ ⑧ ⑨  ⑩ ⑪ ⑫ … ㊿  -① +① ⓪.⑤

console.log(sample(['③', 'kanji', 'bold']));   // several sets: one labelled line each
console.log(sample(sets(), { style: 'sequence' }));   // every set
```

It returns a string and accepts every `convert()` option, so it also previews your overrides. The unconverted sentence is `sample.text`.

### Zero

A value of zero and a zero digit are controlled separately:

- **A value of zero**, `convert(0)`, is controlled by `empty` (also spelt `nothing` or `null`). Sets whose zero is borrowed (the cards, mahjong, clock, and dice sets, `double-circled`, `counting-rods`, `babylonian`) and the count sets (`dots`, `dashes`, `tally`) return an empty string for it by default, so you don't need to check for zero before calling.
- **A zero digit inside a number**, the 0 in 105, is controlled by `zero` (or `glyphs[0]`, or `blankZero`). It is always written, because dropping it would make 2026 read as 226.

```js
convert(0, 'cards');                       // ''
convert(2026, 'cards');                    // '🂢🂠🂢🂦'   the zero digit is still there
convert(0, 'cards', { empty: false });     // '🂠'
convert(0, 'keycap');                      // '0️⃣'      a real zero, kept by default
convert(0, 'keycap', { empty: '' });       // ''
convert(0, 'kanji', { empty: true });      // '空'       the set's own empty glyph
convert(105, 'bold', { zero: 'o' });       // '𝟏o𝟓'
```

`empty: true` uses the set's own empty glyph where it has one (kanji 空, formal kanji 無, circled kanji 🈳) and `''` otherwise. Inside text, a zero on its own is replaced too: `convert('scored 0', 'dice')` gives `'scored '`.

### Number bases

Every set has a `defaultBase`, the base it writes in unless told otherwise, and a `maxBase`, the highest base it can write with its default settings. For most sets both are 10. Sets with more glyphs allow higher bases, and some sets default to another base:

| Set | `maxBase` | `defaultBase` | `joined` |
|---|---|---|---|
| most sets (`bold`, `kanji`, `thai` ...) | 10 | 10 | 1 |
| `keycap`, `double-circled`, `cards-*` ... | 11 | 10 | 1 |
| `circled` | 51 | 10 | 1 |
| `clock` | 12 | 12 | 1 |
| `mayan`, `kaktovik` | 20 | 20 | 1 |
| `clock-half` | 24 | 24 | 1 |
| `moon` | 8 | 8 | 1 |
| `ching-monograms`, `ching-digrams`, `ching-trigrams`, `ching-hexagrams` | 2, 4, 8, 64 | same | 1 |
| `hands` | 11 | 10 | 2 |
| `tally` | unlimited | 1 | as many as needed |
| `babylonian` | 60 | 60 | 1 |
| `quarters`, `dashes` | 5 | 5 | 1 |
| `dots` | 6 | 6 | 1 |
| `dice` | 19 | 19 | 3 |

```js
convert(2026, 'clock');                    // '🕐🕑🕛🕙'   base 12: 1·1728 + 2·144 + 0·12 + 10
convert(2026, 'clock', { base: 10 });      // '🕑🕛🕑🕕'   decimal digits
convert(2026, 'mayan');                    // '𝋥𝋡𝋦'      base 20: 5·400 + 1·20 + 6
convert(255, 'circled', { base: 16 });     // '⑮⑮'
convert(255, 'bold', { base: 2 });         // '𝟏𝟏𝟏𝟏𝟏𝟏𝟏𝟏'
convert(0.5, 'clock');                     // '🕛.🕕'      fractions convert too

sets('clock').maxBase;                     // 12
sets('clock').defaultBase;                 // 12
```

Asking for a base the set cannot write throws, and the message says what `joined` value would make it possible. Native kanji mode is always decimal.

#### Letters for hexadecimal and beyond

The sets drawn as ordinary digits in another style also carry capital letters for 10 to 35, so they can write any base up to 36. Their default base is still 10.

| Set | Letters | `maxBase` |
|---|---|---|
| `ascii` | A … Z | 36 |
| `bold` | 𝐀 … 𝐙 | 36 |
| `double-struck` | 𝔸 … ℤ | 36 |
| `sans`, `sans-bold` | 𝖠 … 𝖹, 𝗔 … 𝗭 | 36 |
| `monospace` | 𝙰 … 𝚉 | 36 |
| `fullwidth` | Ａ … Ｚ | 36 |
| `outlined` | Unicode 16 outlined capitals | 36 |

```js
convert(255, 'bold', { base: 16 });        // '𝐅𝐅'
convert(48879, 'monospace', { base: 16 }); // '𝙱𝙴𝙴𝙵'
convert(10, 'bold', { mode: 'whole' });    // '𝟏𝟎'   a letter is only ten in base 11 and up
```

`circled` and `circled-negative` keep their numbered glyphs instead (⑩ to ㊿), which already reach base 51. Use `glyphs` to swap in lowercase or circled letters (Ⓐ) if you prefer them.

#### Fractions

A true conversion of a fraction can run forever: one half never ends in an odd base, and 0.95 never ends in base 12. Those are rounded to `precision` digits (6 by default). `fraction: 'integer'` instead reads the digits after the point as a whole number and writes that in the base, keeping any leading zeros. This is not a true base conversion, but every decimal that ends still ends, and the digits after the point stay recognisable:

```js
convert(0.95, 'clock');                          // '🕛.🕚🕓🕘🕖🕑🕔'   a true conversion, rounded
convert(0.95, 'clock', { fraction: 'integer' }); // '🕛.🕖🕚'          95 = 7·12 + 11
convert(64.95, 'bold', { base: 12, fraction: 'integer' });   // '𝟓𝟒.𝟕𝐁'
convert(7.5, 'tally', { fraction: 'integer' });  // '卌|| . 卌'
```

The other two settings drop the point and write a fraction in lowest terms, in any base. `'ratio'` uses the set's own glyphs; `'compact'` uses a single fraction character (½ ¾ ⅛ …) or superscript and subscript digits with a fraction slash, which is narrower and needs no space:

```js
convert(64.95, 'ascii', { fraction: 'ratio' });             // '64 19/20'
convert(64.95, 'ascii', { fraction: 'compact' });           // '64¹⁹⁄₂₀'
convert(64.95, 'ascii', { base: 16, fraction: 'ratio' });   // '40 13/14'
convert(64.95, 'bold', { base: 16, fraction: 'compact' });  // '𝟒𝟎¹³⁄₁₄'
convert(2.5, 'ascii', { fraction: 'compact' });             // '2½'
convert(64.95, 'clock', { fraction: 'ratio' });             // '🕔🕓 🕐🕖/🕐🕗'   base 12: 19/20 = 17/18
```

The compact form is written in plain superscript and subscript digits whatever the set, so it suits the digit-style sets best. It is only possible when every digit of the fraction is 0 to 9 in the base, so a fraction such as B/10 in hexadecimal falls back to the ratio form. Change the gap before the fraction with `period` (`{ period: '+' }` gives 64+19/20) and the slash with `glyphs: { '/': '⁄' }`.

### Joining glyphs

`joined` is how many glyphs may add up to one digit, the way you count past five on two hands. With `joined: 1` (the default for most sets) each digit is one glyph. With `joined: n`, a digit is made of up to n glyphs, largest first, and the most a set can write per digit is its largest glyph times n. `joined: true` allows as many as each digit needs.

Joined digits are separated by a space so the groups stay readable. With `fill` on, every group except the first is padded to its full size with the zero glyph, so the columns line up like an abacus.

#### Dice

`dice` has seven glyphs, a blank face for zero and ⚀ to ⚅: ◻ ⚀ ⚁ ⚂ ⚃ ⚄ ⚅. By default up to three dice make a digit, which gives base 19 (⚅⚅⚅ is 18), and groups are filled with blank faces:

```js
convert(7, 'dice');                        // '⚅⚀'
convert(18, 'dice');                       // '⚅⚅⚅'
convert(19, 'dice');                       // '⚀ ◻◻◻'
convert(2026, 'dice');                     // '⚄ ⚅⚄◻ ⚅⚅◻'      5·361 + 11·19 + 12
convert(2026, 'dice', { fill: false });    // '⚄ ⚅⚄ ⚅⚅'
convert(2026, 'dice', { joined: 2 });      // '⚅⚄ ⚅⚅ ⚅⚄'      two dice per digit: base 13
convert(2026, 'dice', { joined: 1 });      // '⚄⚅⚁⚂'          one die per digit: base 7
convert(2026, 'dice', { base: 10 });       // '⚁ ◻◻◻ ⚁◻◻ ⚅◻◻'  decimal digits, still in dice
```

Changing `joined` without a `base` picks the highest base that many glyphs can write.

#### Hands

`hands` has six glyphs, a fist and one to five fingers: ✊ ☝️ ✌️ 🤟 ✋ 🖐️. With one glyph per digit, six glyphs can only write base 6, which is hard to read. So by default the set uses `joined: 2` in base 10: ordinary decimal digits, with 6 to 9 shown as an open hand plus the rest, the way children count. Ten is 👐. Groups are not filled, so 2 is ✌️ rather than ✌️✊.

```js
convert(7, 'hands');                       // '🖐️✌️'
convert(10, 'hands');                      // '👐'
convert(2026, 'hands');                    // '✌️ ✊ ✌️ 🖐️👆'
convert(2026, 'hands', { joined: 1 });     // '👆🤟✌️☝️🤚'      true base 6: 1·1296 + 3·216 + 2·36 + 1·6 + 4
```

Two-hand numbers are mirrored where Unicode allows it, so the thumbs face inwards like someone holding up their hands to you. The right-hand glyph switches to its back-of-hand version where one exists: 6 is 🖐️👆 and 9 is 🖐️🤚. Unicode has no mirrored ✌️, 🤟 or 🖐️, so 7 (🖐️✌️) and 8 (🖐️🤟) cannot mirror. Which side the thumb is drawn on is up to each platform's emoji font, so check `sample('hands', { style: 'sequence' })` on your target devices.

With `joined: 1` the same back-of-hand row (👊 👆 🤚) is used for the ones column and the ordinary glyphs for the sixes column, alternating leftwards, so neighbouring columns read as two different hands. Custom sets can do the same with `columns`, a list of digit rows that cycles leftwards from the ones column. When digits are joined, the first row is used for the last glyph of each group instead:

```js
define('beads', { digits: '○●', columns: ['◇◆', null] });   // null = the main digits
convert(5, 'beads');                                       // '◆○◆'   binary 101
```

#### I Ching

Four sets use the I Ching's lines as binary digits: a solid (yang) line is 1, a broken (yin) line is 0, and the bottom line is the most significant, as in Leibniz's reading of the hexagrams. `ching` on its own means the trigrams.

| Set | Digits | Base |
|---|---|---|
| `ching-monograms` | ⚋ ⚊ | 2 |
| `ching-digrams` | ⚏ ⚎ ⚍ ⚌ | 4 |
| `ching-trigrams` (`ching`) | ☷ ☶ ☵ ☴ ☳ ☲ ☱ ☰ | 8 |
| `ching-hexagrams` | ䷁ ䷖ ䷇ … ䷀ (0 to 63) | 64 |

```js
convert(2026, 'ching');                    // '☴☰☲☵'   base 8: 3752 in octal
convert(2026, 'ching-hexagrams');          // '䷫䷾'     base 64: 31·64 + 42
convert(2026, 'moon');                     // '🌔🌘🌖🌓'   base 8
convert(2026, 'clock-half');               // '🕜🕕🕔'    base 24: 3·576 + 12·24 + 10
```

Unicode stores the hexagrams in the traditional King Wen order, so the first character, ䷀, is worth 63 and the second, ䷁, is 0.

#### Tally marks

`tally` writes a number in base 1: one group of five-bar gates (卌) and strokes, like counting on paper. True fractions are not possible in base 1, but `fraction: 'integer'` tallies the digits after the point. Values are limited to a million.

```js
convert(7, 'tally');                       // '卌||'
convert(23, 'tally');                      // '卌卌卌卌|||'
convert(0, 'tally');                       // ''
convert(2026, 'tally', { base: 6 });       // '| ||| || | ||||'   positional, one tally per digit
```

In a positional base a zero digit is marked ∅. Any set can count tally-style with `base: 1, joined: true`.

#### Quarters

`quarters` is a base 5 set of circles filled by quarters: ○ ◔ ◑ ◕ ●. It needs the reader's font to have all five; some fonts draw ◔ and ◕ smaller than the rest.

#### Babylonian

`babylonian` writes base 60 the way Babylonian scribes did: each digit is a tens sign followed by a units sign, and digits are separated by spaces.

```js
convert(59, 'babylonian');                 // '𒐐𒐎'
convert(2026, 'babylonian');               // '𒌍𒐈 𒐏𒐋'   33·60 + 46
convert(3601, 'babylonian');               // '𒁹 𒑲 𒁹'    1·3600 + 0·60 + 1
```

Unicode has no Babylonian zero, and the scribes originally left a gap, so a zero digit borrows 𒑲 (a diagonal colon, close to the later placeholder sign) and a value of zero is empty. Very few devices have a cuneiform font, so this set rates `rare` for compatibility; readers need [Noto Sans Cuneiform](https://fonts.google.com/noto/specimen/Noto+Sans+Cuneiform) or similar.

#### Dots and dashes

In these two count sets, each digit is that many marks and zero is an empty outline:

| Set | Glyphs | Base |
|---|---|---|
| `dots` | ◦ · ⁚ ⁖ ⁘ ⁙ | 6: the dot punctuation family, one to five dots |
| `dashes` | ▯ ┃ ╏ ┇ ┋ | 5: a bar, then two to four dashes |

```js
convert(2026, 'dots');                     // '·⁖⁚·⁘'   base 6: 1·1296 + 3·216 + 2·36 + 1·6 + 4
convert(2026, 'dashes');                   // '┇┃┃▯┃'   base 5
convert(2026, 'dots', { joined: 2 });      // '· ⁙◦ ⁙⁖ ⁚◦'  up to two clusters per digit: base 11
```

A zero digit is visible by default. `blankZero: true` writes it as the blank braille cell instead. That cell is a real character, so it is never trimmed or collapsed the way a space is:

```js
convert(2026, 'dashes', { blankZero: true });   // '┇┃┃⠀┃'
```

`blankZero` works with every set, and is shorthand for `glyphs: { 0: '⠀' }`; setting both logs a warning.

#### Skin tones

Any glyph that can take an emoji skin tone, which in the built-in sets means `hands`, follows the `tone` option. Give a name, the modifier itself, or any emoji already in that tone:

```js
convert(7, 'hands', { tone: 'medium' });   // '🖐🏽✌🏽'
convert(7, 'hands', { tone: '🏿' });       // '🖐🏿✌🏿'
convert(7, 'hands', { tone: '👍🏻' });      // '🖐🏻✌🏻'
convert(7, '✋🏾');                         // '🖐🏾✌🏾'   picking the set by a toned example uses its tone
convert(7, '✋🏾', { tone: 'none' });       // '🖐️✌️'

tones;   // { light: '🏻', 'medium-light': '🏼', medium: '🏽', 'medium-dark': '🏾', dark: '🏿' }
```

The names are the five official Unicode skin tones. `'none'` (or `'default'`) gives the plain yellow glyphs. Glyphs you pass in `glyphs` keep their own tone, and signs such as ➖ are unaffected. Toned emoji date from 2015, so on older systems they may show as a hand followed by a coloured square.

### Set metadata and tags

`sets()` returns the details of one set or of all of them:

```js
sets('clock');
// {
//   id: 'clock',
//   name: "Clock faces (twelve o'clock as zero)",
//   example: '🕛🕐🕑🕒🕓🕔🕕🕖🕗🕘',
//   digits: ['🕛', '🕐', ...],
//   glyphs: { 0: '🕛', ..., 10: '🕙', 11: '🕚' },
//   maxBase: 12,                   // highest base it can write with its default settings
//   defaultBase: 12,               // the base it writes in unless told otherwise
//   mode: 'digits',                // the mode it uses unless told otherwise
//   joined: 1,                     // glyphs that add up to one digit by default
//   fill: true,                    // whether joined groups are padded to full size
//   columns: null,                 // alternative digit rows by column, if any
//   max: 11,                       // largest number with a single glyph
//   native: false,
//   empty: null,
//   aliases: ['clocks'],
//   tags: ['abstract', 'adopted-zero', 'emoji', 'multi-digit'],
//   compatibility: { level: 'wide', ... }
// }
```

The result of `sets()` is a plain array, so filter it as usual:

```js
const all = sets();

all.filter((s) => s.tags.includes('arabic-numerals'));        // familiar 0-9 shapes only
all.filter((s) => !s.tags.includes('abstract'));              // no cards, clocks, Morse ...
all.filter((s) => s.tags.includes('enclosed') && s.compatibility.level === 'wide');
all.filter((s) => !['script', 'rtl', 'combining'].some((t) => s.tags.includes(t)));

[...new Set(all.flatMap((s) => s.tags))];                     // every tag in use
```

| Tag | Meaning |
|---|---|
| `arabic-numerals` | Drawn as the familiar 0-9 shapes, restyled or enclosed (keycap, circled, bold, superscript ...). Not to be confused with the `arabic-indic` set, which is the digits used in Arabic script. |
| `script` | The digits of another writing system (Thai, Devanagari, Arabic-Indic ...). |
| `cjk` | Kanji, Chinese characters and related East Asian forms. |
| `numeral-system` | A number system of its own: Mayan, Kaktovik, Suzhou, counting rods. |
| `abstract` | Not digit shapes at all: cards, tarot, mahjong, dominoes, clock faces, braille, Morse. |
| `enclosed` | Inside a circle, square or keycap. |
| `styled` | A typographic variant: bold, monospace, superscript, fullwidth, seven-segment ... |
| `game` | Playing cards, tarot, mahjong, dominoes. |
| `code` | An encoding of digits: braille, Morse. |
| `count` | The digit is the number of marks: dots, dashes, tally. |
| `formal` | Anti-forgery or financial forms. |
| `historic` | No longer in everyday use. |
| `adopted-zero` | The zero is borrowed, because Unicode has none for the set. |
| `rtl` | Right-to-left digits, which text renderers may reorder. |
| `emoji` | Renders as colour emoji. *(derived)* |
| `combining` | Built from combining sequences. *(derived)* |
| `multi-digit` | Has single glyphs for numbers above 9, for `mode: 'whole'` and `'greedy'`. *(derived)* |
| `native` | Supports `mode: 'native'`. *(derived)* |
| `skin-tone` | Has glyphs that follow the `tone` option. *(derived)* |
| `custom` | A set you defined yourself. |

The five *derived* tags are worked out from the glyphs, so they apply to custom sets too.

### Compatibility

Not every device can draw every set. `compatibility()` reports what a set depends on. The same object is on every entry from `sets()`:

```js
compatibility('enclosed-circle');
// {
//   level: 'limited',        // 'wide' | 'partial' | 'limited' | 'rare'
//   unicode: '1.1',          // Unicode version needed for 0-9
//   unicodeAll: '1.1',       // ...and for every glyph, including multi-digit ones
//   combining: true,         // built from combining sequences
//   emoji: false,            // renders as colour emoji
//   astral: false,           // uses characters outside the Basic Multilingual Plane
//   notes: ['Built from a digit plus a combining enclosing mark; ...']
// }

// only the sets that are safe almost everywhere
sets().filter((s) => s.compatibility.level === 'wide').map((s) => s.id);
```

`level` is an estimate worked out from those facts. It is not a test of the device, because the library cannot see which fonts are installed. Treat `wide` as safe, `partial` as fine on current systems, `limited` as something to check on your oldest target device, and `rare` as needing a specialist font that almost nobody has installed (the `font` field names it).

### Japanese numbers

```js
const k = converter('kanji', { mode: 'native' });

k(25);            // '二十五'
k(105);           // '百五'
k(10000);         // '一万'
k(12345678);      // '一千二百三十四万五千六百七十八'
k(3.14);          // '三点一四'
k(0.05);          // '零点〇五'
k(-42);           // 'マイナス四十二'
k('12345678901234567890');  // BigInt-sized values work as strings or BigInts

convert(110000, 'kanji-formal', { mode: 'native' });  // '壱拾壱万'
convert(0, 'kanji', { empty: true });                 // '空'
```

Native mode follows these rules: groups of four (万, 億, 兆, 京 … up to 極), no zero placeholders, 一 dropped before 十/百/千 except 一千 in the 万-and-above groups, and decimals written digit by digit after 点. The formal set keeps 壱 everywhere and uses 拾.

### Custom sets

```js
// inline
convert(405, { digits: '🌑🌒🌓🌔🌕🌖🌗🌘🌙⭐' });          // '🌕🌑🌖'

// tweak an existing set
convert(40, { extends: 'circled', glyphs: { 0: '◯' } });   // '④◯'

// register once, then use by id or example
define('fruit', { digits: '🍏🍎🍐🍊🍋🍌🍉🍇🍓🍒', empty: '🧺', multi: { 10: '🥝' } });
convert(7, 'fruit');                                       // '🍇'
convert(7, '🍐');                                          // '🍇'
```

A definition takes `digits` (one glyph per digit from zero, as an array or a string; usually ten, at least two), and optionally `multi`, `glyphs`, `empty`, `emptyByDefault`, `separator`, `prefix`, `native`, `base`, `joined`, `fill`, `mode`, `columns`, `font`, `extends`, `name`, `aliases`, and `tags`.

Calling `define()` again with an id of your own replaces that set. It throws if the id is a built-in set, or if the id or one of its aliases already names another set, so a custom set can never change what `'circled'` or `'③'` means. To change a built-in set, give yours a new id and `extends` the original.

### Command line

```bash
npx emcojings 2026 --set circled
npx emcojings "Room 101" --set kanji
npx emcojings 2026 --set kanji --mode native
npx emcojings --list
npx emcojings --sample --set ➂
npx emcojings --sequence --all
npx emcojings --help
```

An unknown `--option` is an error. Everything else is text to convert, so a negative number such as `-5` needs no escaping.

## Sets

Most built-in sets have a glyph for each of 0-9. The sets with fewer either write in a lower base (`moon`, `quarters`, `dots`, `dashes`, the `ching-*` sets) or join several glyphs into one digit (`hands`, `dice`, `tally`). The Digits column shows each set's default base, and the Support column is the `compatibility().level` rating described above.

| Id (and aliases) | Digits | Support | Extras |
|---|---|---|---|
| `keycap`, `emoji` | 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ | wide | single glyphs to 10 |
| `keycap-text` | 0⃣ 1⃣ 2⃣ 3⃣ 4⃣ 5⃣ 6⃣ 7⃣ 8⃣ 9⃣ | limited |  |
| `circled` | ⓪ ① ② ③ ④ ⑤ ⑥ ⑦ ⑧ ⑨ | wide | single glyphs to 50 |
| `circled-negative` | ⓿ ❶ ❷ ❸ ❹ ❺ ❻ ❼ ❽ ❾ | wide | single glyphs to 20 |
| `circled-sans` | 🄋 ➀ ➁ ➂ ➃ ➄ ➅ ➆ ➇ ➈ | partial | single glyphs to 10 |
| `circled-sans-negative` | 🄌 ➊ ➋ ➌ ➍ ➎ ➏ ➐ ➑ ➒ | partial | single glyphs to 10 |
| `double-circled` | Ⓞ ⓵ ⓶ ⓷ ⓸ ⓹ ⓺ ⓻ ⓼ ⓽ | wide | single glyphs to 10 |
| `enclosed-circle` | 0⃝ 1⃝ 2⃝ 3⃝ 4⃝ 5⃝ 6⃝ 7⃝ 8⃝ 9⃝ | limited |  |
| `enclosed-square` | 0⃞ 1⃞ 2⃞ 3⃞ 4⃞ 5⃞ 6⃞ 7⃞ 8⃞ 9⃞ | limited |  |
| `bold` | 𝟎 𝟏 𝟐 𝟑 𝟒 𝟓 𝟔 𝟕 𝟖 𝟗 | partial |  |
| `double-struck` | 𝟘 𝟙 𝟚 𝟛 𝟜 𝟝 𝟞 𝟟 𝟠 𝟡 | partial |  |
| `sans` | 𝟢 𝟣 𝟤 𝟥 𝟦 𝟧 𝟨 𝟩 𝟪 𝟫 | partial |  |
| `sans-bold` | 𝟬 𝟭 𝟮 𝟯 𝟰 𝟱 𝟲 𝟳 𝟴 𝟵 | partial |  |
| `monospace` | 𝟶 𝟷 𝟸 𝟹 𝟺 𝟻 𝟼 𝟽 𝟾 𝟿 | partial |  |
| `superscript` | ⁰ ¹ ² ³ ⁴ ⁵ ⁶ ⁷ ⁸ ⁹ | wide |  |
| `subscript` | ₀ ₁ ₂ ₃ ₄ ₅ ₆ ₇ ₈ ₉ | wide |  |
| `fullwidth` | ０ １ ２ ３ ４ ５ ６ ７ ８ ９ | wide |  |
| `segmented` | 🯰 🯱 🯲 🯳 🯴 🯵 🯶 🯷 🯸 🯹 | limited |  |
| `outlined` | 𜳰 𜳱 𜳲 𜳳 𜳴 𜳵 𜳶 𜳷 𜳸 𜳹 | limited |  |
| `kanji`, `japanese` | 〇 一 二 三 四 五 六 七 八 九 | wide | native mode, empty 空 |
| `kanji-formal`, `daiji` | 零 壱 弐 参 四 五 六 七 八 九 | wide | native mode, empty 無 |
| `kanji-circled` | ◯ ㊀ ㊁ ㊂ ㊃ ㊄ ㊅ ㊆ ㊇ ㊈ | wide | single glyphs to 10, empty 🈳 |
| `kanji-hour` | ㍘ ㍙ ㍚ ㍛ ㍜ ㍝ ㍞ ㍟ ㍠ ㍡ | wide | single glyphs to 24 |
| `chinese-financial` | 零 壹 貳 參 肆 伍 陸 柒 捌 玖 | wide |  |
| `suzhou`, `hangzhou` | 〇 〡 〢 〣 〤 〥 〦 〧 〨 〩 | wide |  |
| `mayan` | 𝋠 𝋡 𝋢 𝋣 𝋤 𝋥 𝋦 𝋧 𝋨 𝋩 𝋪 𝋫 𝋬 𝋭 𝋮 𝋯 𝋰 𝋱 𝋲 𝋳 | limited | base 20 |
| `kaktovik` | 𝋀 𝋁 𝋂 𝋃 𝋄 𝋅 𝋆 𝋇 𝋈 𝋉 𝋊 𝋋 𝋌 𝋍 𝋎 𝋏 𝋐 𝋑 𝋒 𝋓 | limited | base 20 |
| `braille` | ⠚ ⠁ ⠃ ⠉ ⠙ ⠑ ⠋ ⠛ ⠓ ⠊ | wide |  |
| `morse` | ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----. | wide |  |
| `domino-vertical`, `domino`, `dominoes` | 🁣 🁤 🁥 🁦 🁧 🁨 🁩 🁰 🁷 🁾 | partial |  |
| `domino-horizontal` | 🀱 🀲 🀳 🀴 🀵 🀶 🀷 🀾 🁅 🁌 | partial |  |
| `cards-spades`, `cards`, `playing-cards` | 🂠 🂡 🂢 🂣 🂤 🂥 🂦 🂧 🂨 🂩 | partial | single glyphs to 10 |
| `cards-hearts` | 🂠 🂱 🂲 🂳 🂴 🂵 🂶 🂷 🂸 🂹 | partial | single glyphs to 10 |
| `cards-diamonds` | 🂠 🃁 🃂 🃃 🃄 🃅 🃆 🃇 🃈 🃉 | partial | single glyphs to 10 |
| `cards-clubs` | 🂠 🃑 🃒 🃓 🃔 🃕 🃖 🃗 🃘 🃙 | partial | single glyphs to 10 |
| `tarot` | 🃠 🃡 🃢 🃣 🃤 🃥 🃦 🃧 🃨 🃩 | partial | single glyphs to 21 |
| `mahjong`, `mahjong-characters` | 🀆 🀇 🀈 🀉 🀊 🀋 🀌 🀍 🀎 🀏 | partial |  |
| `mahjong-bamboo` | 🀆 🀐 🀑 🀒 🀓 🀔 🀕 🀖 🀗 🀘 | partial |  |
| `mahjong-circles` | 🀆 🀙 🀚 🀛 🀜 🀝 🀞 🀟 🀠 🀡 | partial |  |
| `clock`, `clocks` | 🕛 🕐 🕑 🕒 🕓 🕔 🕕 🕖 🕗 🕘 🕙 🕚 | wide | base 12 |
| `hands`, `fingers` | ✊ ☝️ ✌️ 🤟 ✋ 🖐️ | partial | up to 2 glyphs per digit, single glyphs to 10 |
| `dice`, `die` | ◻ ⚀ ⚁ ⚂ ⚃ ⚄ ⚅ | wide | base 19, up to 3 glyphs per digit |
| `dots`, `pips` | ◦ · ⁚ ⁖ ⁘ ⁙ | wide | base 6 |
| `dashes`, `ticks` | ▯ ┃ ╏ ┇ ┋ | wide | base 5 |
| `babylonian`, `cuneiform`, `sexagesimal` | 𒑲 𒁹 𒈫 𒐈 𒐉 𒐊 𒐋 𒐌 𒐍 𒐎 𒌋 𒌋𒁹 𒌋𒈫 𒌋𒐈 𒌋𒐉 𒌋𒐊 𒌋𒐋 𒌋𒐌 𒌋𒐍 𒌋𒐎 𒎙 𒎙𒁹 𒎙𒈫 𒎙𒐈 𒎙𒐉 𒎙𒐊 𒎙𒐋 𒎙𒐌 𒎙𒐍 𒎙𒐎 𒌍 𒌍𒁹 𒌍𒈫 𒌍𒐈 𒌍𒐉 𒌍𒐊 𒌍𒐋 𒌍𒐌 𒌍𒐍 𒌍𒐎 𒐏 𒐏𒁹 𒐏𒈫 𒐏𒐈 𒐏𒐉 𒐏𒐊 𒐏𒐋 𒐏𒐌 𒐏𒐍 𒐏𒐎 𒐐 𒐐𒁹 𒐐𒈫 𒐐𒐈 𒐐𒐉 𒐐𒐊 𒐐𒐋 𒐐𒐌 𒐐𒐍 𒐐𒐎 | rare | base 60 |
| `tally`, `tallies` | ∅ | || ||| |||| 卌            | wide | base 1, up to Infinity glyphs per digit |
| `quarters`, `pie`, `quarter-circles` | ○ ◔ ◑ ◕ ● | wide | base 5 |
| `clock-half`, `half-hours` | 🕛 🕧 🕐 🕜 🕑 🕝 🕒 🕞 🕓 🕟 🕔 🕠 🕕 🕡 🕖 🕢 🕗 🕣 🕘 🕤 🕙 🕥 🕚 🕦 | wide | base 24 |
| `moon`, `moon-phases` | 🌑 🌒 🌓 🌔 🌕 🌖 🌗 🌘 | wide | base 8 |
| `ching-monograms`, `yin-yang` | ⚋ ⚊ | wide | base 2 |
| `ching-digrams`, `digrams` | ⚏ ⚎ ⚍ ⚌ | wide | base 4 |
| `ching-trigrams`, `ching`, `i-ching`, `trigrams` | ☷ ☶ ☵ ☴ ☳ ☲ ☱ ☰ | wide | base 8 |
| `ching-hexagrams`, `hexagrams` | ䷁ ䷖ ䷇ ䷓ ䷏ ䷢ ䷬ ䷋ ䷎ ䷳ ䷦ ䷴ ䷽ ䷷ ䷞ ䷠ ䷆ ䷃ ䷜ ䷺ ䷧ ䷿ ䷮ ䷅ ䷭ ䷑ ䷯ ䷸ ䷟ ䷱ ䷛ ䷫ ䷗ ䷚ ䷂ ䷩ ䷲ ䷔ ䷐ ䷘ ䷣ ䷕ ䷾ ䷤ ䷶ ䷝ ䷰ ䷌ ䷒ ䷨ ䷻ ䷼ ䷵ ䷥ ䷹ ䷉ ䷊ ䷙ ䷄ ䷈ ䷡ ䷍ ䷪ ䷀ | wide | base 64 |
| `counting-rods` | 〇 𝍠 𝍡 𝍢 𝍣 𝍤 𝍥 𝍦 𝍧 𝍨 | partial |  |
| `arabic-indic`, `arabic` | ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩ | partial |  |
| `extended-arabic-indic`, `persian`, `urdu` | ۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹ | partial |  |
| `nko` | ߀ ߁ ߂ ߃ ߄ ߅ ߆ ߇ ߈ ߉ | partial |  |
| `devanagari`, `hindi` | ० १ २ ३ ४ ५ ६ ७ ८ ९ | partial |  |
| `bengali` | ০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯ | partial |  |
| `gurmukhi` | ੦ ੧ ੨ ੩ ੪ ੫ ੬ ੭ ੮ ੯ | partial |  |
| `gujarati` | ૦ ૧ ૨ ૩ ૪ ૫ ૬ ૭ ૮ ૯ | partial |  |
| `oriya` | ୦ ୧ ୨ ୩ ୪ ୫ ୬ ୭ ୮ ୯ | partial |  |
| `tamil` | ௦ ௧ ௨ ௩ ௪ ௫ ௬ ௭ ௮ ௯ | partial |  |
| `telugu` | ౦ ౧ ౨ ౩ ౪ ౫ ౬ ౭ ౮ ౯ | partial |  |
| `kannada` | ೦ ೧ ೨ ೩ ೪ ೫ ೬ ೭ ೮ ೯ | partial |  |
| `malayalam` | ൦ ൧ ൨ ൩ ൪ ൫ ൬ ൭ ൮ ൯ | partial |  |
| `sinhala-lith` | ෦ ෧ ෨ ෩ ෪ ෫ ෬ ෭ ෮ ෯ | partial |  |
| `thai` | ๐ ๑ ๒ ๓ ๔ ๕ ๖ ๗ ๘ ๙ | partial |  |
| `lao` | ໐ ໑ ໒ ໓ ໔ ໕ ໖ ໗ ໘ ໙ | partial |  |
| `tibetan` | ༠ ༡ ༢ ༣ ༤ ༥ ༦ ༧ ༨ ༩ | partial |  |
| `myanmar` | ၀ ၁ ၂ ၃ ၄ ၅ ၆ ၇ ၈ ၉ | partial |  |
| `myanmar-shan` | ႐ ႑ ႒ ႓ ႔ ႕ ႖ ႗ ႘ ႙ | partial |  |
| `khmer` | ០ ១ ២ ៣ ៤ ៥ ៦ ៧ ៨ ៩ | partial |  |
| `mongolian` | ᠐ ᠑ ᠒ ᠓ ᠔ ᠕ ᠖ ᠗ ᠘ ᠙ | partial |  |
| `limbu` | ᥆ ᥇ ᥈ ᥉ ᥊ ᥋ ᥌ ᥍ ᥎ ᥏ | partial |  |
| `new-tai-lue` | ᧐ ᧑ ᧒ ᧓ ᧔ ᧕ ᧖ ᧗ ᧘ ᧙ | partial |  |
| `tai-tham-hora` | ᪀ ᪁ ᪂ ᪃ ᪄ ᪅ ᪆ ᪇ ᪈ ᪉ | partial |  |
| `tai-tham-tham` | ᪐ ᪑ ᪒ ᪓ ᪔ ᪕ ᪖ ᪗ ᪘ ᪙ | partial |  |
| `balinese` | ᭐ ᭑ ᭒ ᭓ ᭔ ᭕ ᭖ ᭗ ᭘ ᭙ | partial |  |
| `sundanese` | ᮰ ᮱ ᮲ ᮳ ᮴ ᮵ ᮶ ᮷ ᮸ ᮹ | partial |  |
| `lepcha` | ᱀ ᱁ ᱂ ᱃ ᱄ ᱅ ᱆ ᱇ ᱈ ᱉ | partial |  |
| `ol-chiki` | ᱐ ᱑ ᱒ ᱓ ᱔ ᱕ ᱖ ᱗ ᱘ ᱙ | partial |  |
| `vai` | ꘠ ꘡ ꘢ ꘣ ꘤ ꘥ ꘦ ꘧ ꘨ ꘩ | partial |  |
| `saurashtra` | ꣐ ꣑ ꣒ ꣓ ꣔ ꣕ ꣖ ꣗ ꣘ ꣙ | partial |  |
| `kayah-li` | ꤀ ꤁ ꤂ ꤃ ꤄ ꤅ ꤆ ꤇ ꤈ ꤉ | partial |  |
| `javanese` | ꧐ ꧑ ꧒ ꧓ ꧔ ꧕ ꧖ ꧗ ꧘ ꧙ | partial |  |
| `myanmar-tai-laing` | ꧰ ꧱ ꧲ ꧳ ꧴ ꧵ ꧶ ꧷ ꧸ ꧹ | partial |  |
| `cham` | ꩐ ꩑ ꩒ ꩓ ꩔ ꩕ ꩖ ꩗ ꩘ ꩙ | partial |  |
| `meetei-mayek` | ꯰ ꯱ ꯲ ꯳ ꯴ ꯵ ꯶ ꯷ ꯸ ꯹ | partial |  |
| `osmanya` | 𐒠 𐒡 𐒢 𐒣 𐒤 𐒥 𐒦 𐒧 𐒨 𐒩 | limited |  |
| `hanifi-rohingya` | 𐴰 𐴱 𐴲 𐴳 𐴴 𐴵 𐴶 𐴷 𐴸 𐴹 | limited |  |
| `brahmi` | 𑁦 𑁧 𑁨 𑁩 𑁪 𑁫 𑁬 𑁭 𑁮 𑁯 | limited |  |
| `sora-sompeng` | 𑃰 𑃱 𑃲 𑃳 𑃴 𑃵 𑃶 𑃷 𑃸 𑃹 | limited |  |
| `chakma` | 𑄶 𑄷 𑄸 𑄹 𑄺 𑄻 𑄼 𑄽 𑄾 𑄿 | limited |  |
| `sharada` | 𑇐 𑇑 𑇒 𑇓 𑇔 𑇕 𑇖 𑇗 𑇘 𑇙 | limited |  |
| `khudawadi` | 𑋰 𑋱 𑋲 𑋳 𑋴 𑋵 𑋶 𑋷 𑋸 𑋹 | limited |  |
| `newa` | 𑑐 𑑑 𑑒 𑑓 𑑔 𑑕 𑑖 𑑗 𑑘 𑑙 | limited |  |
| `tirhuta` | 𑓐 𑓑 𑓒 𑓓 𑓔 𑓕 𑓖 𑓗 𑓘 𑓙 | limited |  |
| `modi` | 𑙐 𑙑 𑙒 𑙓 𑙔 𑙕 𑙖 𑙗 𑙘 𑙙 | limited |  |
| `takri` | 𑛀 𑛁 𑛂 𑛃 𑛄 𑛅 𑛆 𑛇 𑛈 𑛉 | limited |  |
| `ahom` | 𑜰 𑜱 𑜲 𑜳 𑜴 𑜵 𑜶 𑜷 𑜸 𑜹 | limited |  |
| `warang-citi` | 𑣠 𑣡 𑣢 𑣣 𑣤 𑣥 𑣦 𑣧 𑣨 𑣩 | limited |  |
| `dives-akuru` | 𑥐 𑥑 𑥒 𑥓 𑥔 𑥕 𑥖 𑥗 𑥘 𑥙 | limited |  |
| `bhaiksuki` | 𑱐 𑱑 𑱒 𑱓 𑱔 𑱕 𑱖 𑱗 𑱘 𑱙 | limited |  |
| `masaram-gondi` | 𑵐 𑵑 𑵒 𑵓 𑵔 𑵕 𑵖 𑵗 𑵘 𑵙 | limited |  |
| `gunjala-gondi` | 𑶠 𑶡 𑶢 𑶣 𑶤 𑶥 𑶦 𑶧 𑶨 𑶩 | limited |  |
| `kawi` | 𑽐 𑽑 𑽒 𑽓 𑽔 𑽕 𑽖 𑽗 𑽘 𑽙 | limited |  |
| `mro` | 𖩠 𖩡 𖩢 𖩣 𖩤 𖩥 𖩦 𖩧 𖩨 𖩩 | limited |  |
| `tangsa` | 𖫀 𖫁 𖫂 𖫃 𖫄 𖫅 𖫆 𖫇 𖫈 𖫉 | limited |  |
| `pahawh-hmong` | 𖭐 𖭑 𖭒 𖭓 𖭔 𖭕 𖭖 𖭗 𖭘 𖭙 | limited |  |
| `nyiakeng-puachue-hmong` | 𞅀 𞅁 𞅂 𞅃 𞅄 𞅅 𞅆 𞅇 𞅈 𞅉 | limited |  |
| `wancho` | 𞋰 𞋱 𞋲 𞋳 𞋴 𞋵 𞋶 𞋷 𞋸 𞋹 | limited |  |
| `nag-mundari` | 𞓰 𞓱 𞓲 𞓳 𞓴 𞓵 𞓶 𞓷 𞓸 𞓹 | limited |  |
| `adlam` | 𞥐 𞥑 𞥒 𞥓 𞥔 𞥕 𞥖 𞥗 𞥘 𞥙 | limited |  |
| `ascii`, `plain`, `none` | 0 1 2 3 4 5 6 7 8 9 | wide |  |

## Notes

- Formatting is left to you. The library only swaps number glyphs, so padding, brackets, list punctuation and the like belong in your own template string: `` `(${convert(n)})` ``, `convert(String(n).padStart(2, '0'))`. Leading zeros in a string are preserved.
- `keycap-text` differs from `keycap` only by an invisible variation selector, so some platforms draw them identically.
- `superscript` has no real full stop, so the decimal point is ˙ (dot above): ⁶⁴˙⁹⁵. Change it with `period`.
- Some sets have no zero in Unicode, so one is adopted: `double-circled` uses Ⓞ (a circled letter O), the `cards-*` sets use the card back 🂠, the `mahjong*` sets use the blank white dragon tile 🀆, `clock` uses twelve o'clock 🕛 and `counting-rods` uses 〇. `tarot` needs no stand-in: the Fool is card 0. Swap any of them with `glyphs: { 0: '…' }`.
- `domino-vertical` (also `domino`) and `domino-horizontal` use pip totals (0-0 to 0-6, then 1-6, 2-6, 3-6); that mapping is this library's own convention.
- `braille` writes the number sign ⠼ before each number, and `morse` separates digits with spaces.
- Thousands separators in text (`1,234,567`) are kept in `digits` mode and dropped in the other modes.

## Changes

See [CHANGELOG.md](https://github.com/JoelMahon/emcojings/blob/main/CHANGELOG.md).

## License

MIT
