import test from 'node:test';
import assert from 'node:assert/strict';
import emcojings, { convert, converter, identify, sets, define, compatibility, sample, tones } from '../src/index.js';

const eq = (actual, expected) => assert.equal(actual, expected);

test('defaults: keycap, digit by digit', () => {
  eq(convert(2026), '2️⃣0️⃣2️⃣6️⃣');
  eq(convert(0), '0️⃣');
  eq(convert(10), '1️⃣0️⃣');
  eq(convert(2026n), '2️⃣0️⃣2️⃣6️⃣');
  eq(emcojings.convert(7), '7️⃣');
});

test('set by id, alias, example, object and options', () => {
  eq(convert(2026, 'circled'), '②⓪②⑥');
  eq(convert(2026, 'persian'), '۲۰۲۶');
  eq(convert(2026, '❸'), '❷⓿❷❻');
  eq(convert(2026, '3️⃣'), '2️⃣0️⃣2️⃣6️⃣');
  eq(convert(2026, { set: 'bold' }), '𝟐𝟎𝟐𝟔');
  eq(convert(5, { digits: '🌑🌒🌓🌔🌕🌖🌗🌘🌙⭐' }), '🌖');
  eq(convert(40, { extends: 'circled', glyphs: { 0: '◯' } }), '④◯');
  eq(convert(40, { extends: 'circled', digits: ['◯', null, null, null, null, null, null, null, null, null] }), '④◯');
  assert.throws(() => convert(1, 'no-such-set!'), /unknown set/);
  assert.throws(() => convert(1, { mdoe: 'x' }), /unknown option/);
  assert.throws(() => convert(1, { mode: 'x' }), /mode must be/);
  assert.throws(() => convert(1, { digits: '1' }), /at least 2/);
});

test('every built-in set can write each digit of its default base, with distinct glyphs', () => {
  const all = sets();
  assert.ok(all.length >= 90);
  for (const s of all) {
    // every set can write each digit of its default base: with one glyph each, or by joining
    if (s.joined === 1) for (let d = 0; d < s.defaultBase; d++) assert.ok(s.glyphs[d] != null, `${s.id} ${d}`);
    assert.ok(s.digits.length >= 2, s.id);
    eq(new Set(s.digits).size, s.digits.length, s.id);
    assert.ok(s.digits.every((g) => typeof g === 'string' && g.length > 0), s.id);
    eq(sets(s.id).id, s.id);
    for (const a of s.aliases) eq(sets(a).id, s.id);
  }
  eq(new Set(all.map((s) => s.id)).size, all.length);
});

test('identify round-trips every set from its own digits', () => {
  const shared = new Set(['keycap-text', 'clock-half']); // keycap-text differs from keycap only by a variation selector; clock-half shares the whole hours
  for (const s of sets()) {
    eq(identify(s.example), s.id, s.id);
    if (!shared.has(s.id)) for (const g of s.digits.slice(1, 4)) eq(identify(g), s.id, `${s.id} ${g}`);
  }
});

test('identify', () => {
  eq(identify('3️⃣'), 'keycap');
  eq(identify('2⃣'), 'keycap-text');
  eq(identify('③'), 'circled');
  eq(identify('➁'), 'circled-sans');
  eq(identify('二〇二六'), 'kanji');
  eq(identify('壱'), 'kanji-formal');
  eq(identify('🔟'), 'keycap');
  eq(identify('㊿'), 'circled');
  eq(identify('3'), 'ascii');
  eq(identify('hello'), null);
  eq(identify(''), null);
});

test('modes: whole and greedy', () => {
  eq(convert(10, { mode: 'whole' }), '🔟');
  eq(convert(11, { mode: 'whole' }), '1️⃣1️⃣');
  eq(convert(17, 'circled', { mode: 'whole' }), '⑰');
  eq(convert(50, 'circled', { mode: 'whole' }), '㊿');
  eq(convert(51, 'circled', { mode: 'whole' }), '⑤①');
  eq(convert('010', { mode: 'whole' }), '0️⃣1️⃣0️⃣');
  eq(convert(2026, 'circled', { mode: 'greedy' }), '⑳㉖');
  eq(convert(1005, 'circled', { mode: 'greedy' }), '⑩⓪⑤');
  eq(convert(10.5, { mode: 'whole' }), '🔟.5️⃣');
  eq(convert(24, 'kanji-hour', { mode: 'whole' }), '㍰');
  eq(convert(19, 'mayan', { mode: 'whole' }), '𝋳');
});

test('kanji, positional', () => {
  eq(convert(2026, 'kanji'), '二〇二六');
  eq(convert(3.14, 'kanji'), '三・一四');
  eq(convert(105, 'kanji-circled'), '㊀◯㊄');
});

test('kanji, native', () => {
  const k = converter('kanji', { mode: 'native' });
  const cases = {
    0: '零', 1: '一', 10: '十', 11: '十一', 20: '二十', 25: '二十五', 100: '百', 105: '百五',
    110: '百十', 111: '百十一', 1000: '千', 1001: '千一', 1999: '千九百九十九', 2026: '二千二十六',
    10000: '一万', 10010: '一万十', 11111: '一万千百十一', 100000: '十万', 10000000: '一千万',
    12345678: '一千二百三十四万五千六百七十八', 100000000: '一億', 100010000: '一億一万',
    1000000000000: '一兆',
  };
  for (const [n, expected] of Object.entries(cases)) eq(k(Number(n)), expected);
  eq(k('12345678901234567890'), '一千二百三十四京五千六百七十八兆九千十二億三千四百五十六万七千八百九十');
  eq(k(-42), 'マイナス四十二');
  eq(k('+42'), 'プラス四十二');
  eq(k('1,234,567'), '百二十三万四千五百六十七');
  eq(k('007'), '七');
});

test('kanji, native decimals', () => {
  const k = converter('kanji', { mode: 'native' });
  eq(k(3.14), '三点一四');
  eq(k(0.5), '零点五');
  eq(k(0.05), '零点〇五');
  eq(k(10.01), '十点〇一');
  eq(k(-1234.5), 'マイナス千二百三十四点五');
  eq(k('2.50'), '二点五〇');
  eq(k(-0.0), '零');
  eq(k(3.14, { native: { point: '・' } }), '三・一四');
});

test('kanji, formal native keeps 壱 and uses 拾', () => {
  const d = converter('daiji', { mode: 'native' });
  eq(d(10), '壱拾');
  eq(d(110000), '壱拾壱万');
  eq(d(1230), '壱千弐百参拾');
  eq(d(0), '零');
});

test('native mode falls back to digits for sets without one, and past the largest unit', () => {
  eq(convert(25, 'circled', { mode: 'native' }), '②⑤');
  const huge = '1' + '0'.repeat(52);
  eq(convert(huge, 'kanji', { mode: 'native' }), '一' + '〇'.repeat(52));
});

test('empty', () => {
  eq(convert(0, 'kanji', { empty: true }), '空');
  eq(convert(0, 'kanji-circled', { empty: true }), '🈳');
  eq(convert(0, 'kanji', { empty: true, mode: 'native' }), '空');
  eq(convert(105, 'kanji', { empty: true }), '一〇五');
  eq(convert(0, { empty: true }), ''); // keycap has no empty glyph, so true means nothing
  eq(convert(0, { empty: '🫙' }), '🫙');
  eq(convert('0.0', { empty: '🫙' }), '🫙');
  eq(convert(0, { empty: true, glyphs: { empty: '🕳️' } }), '🕳️');
});

test('signs and decimals', () => {
  eq(convert(-3.14), '➖3️⃣.1️⃣4️⃣');
  eq(convert(-3.14, 'superscript'), '⁻³˙¹⁴');
  eq(convert(3.14, 'superscript', { period: '.' }), '³.¹⁴');
  eq(convert(-3.14, 'fullwidth'), '－３．１４');
  eq(convert('−5', 'bold'), '−𝟓'.replace('−', '-'));
  eq(convert(3.14, 'bold', { glyphs: { '.': '•' } }), '𝟑•𝟏𝟒');
  eq(convert(1e21, 'bold'), '𝟏' + '𝟎'.repeat(21));
  eq(convert(1.5e-7, 'bold'), '𝟎.𝟎𝟎𝟎𝟎𝟎𝟎𝟏𝟓');
  assert.throws(() => convert(NaN), /cannot convert/);
  assert.throws(() => convert(Infinity), /cannot convert/);
  assert.throws(() => convert(null), /value must be/);
});

test('strings: numbers inside text', () => {
  eq(convert('The year was 1984.', 'bold'), 'The year was 𝟏𝟗𝟖𝟒.');
  eq(convert('2020-2026', 'bold'), '𝟐𝟎𝟐𝟎-𝟐𝟎𝟐𝟔');
  eq(convert('1-2-3'), '1️⃣-2️⃣-3️⃣');
  eq(convert('it was -5 out', 'keycap'), 'it was ➖5️⃣ out');
  eq(convert('1,234,567.50', 'fullwidth'), '１，２３４，５６７．５０');
  eq(convert('11:05', 'segmented'), '🯱🯱:🯰🯵');
  eq(convert('v1.2.3', 'circled'), 'v①.②.③');
  eq(convert('no numbers'), 'no numbers');
});

test('separator, prefix, missing, glyph overrides', () => {
  eq(convert('07'), '0️⃣7️⃣');
  assert.throws(() => convert(7, { pad: 2 }), /unknown option/);
  eq(convert(123, { separator: ' ' }), '1️⃣ 2️⃣ 3️⃣');
  eq(convert(42, 'morse'), '....- ..---');
  eq(convert(42, 'braille'), '⠼⠙⠃');
  eq(convert(42, { glyphs: { 4: '🍀' } }), '🍀2️⃣');
  const dice = { digits: [null, '⚀', '⚁', '⚂', '⚃', '⚄', '⚅', null, null, null] };
  eq(convert(1670, dice), '⚀⚅70');
  eq(convert(1670, dice, { missing: '?' }), '⚀⚅??');
  assert.throws(() => convert(1670, dice, { missing: 'throw' }), /no glyph for 7/);
});

test('converter', () => {
  const n = converter('3️⃣');
  eq(n.set, 'keycap');
  eq(n.example, '0️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣8️⃣9️⃣');
  eq(n(42), '4️⃣2️⃣');
  eq(n(42, { separator: ' ' }), '4️⃣ 2️⃣');
  eq(n(42, 'kanji'), '四二');
  eq(n.with({ mode: 'whole' })(10), '🔟');
  eq(n.with('circled', { mode: 'whole' })(10), '⑩');
  eq(n(10), '1️⃣0️⃣');
  eq(n.options.mode, 'digits');
  eq(converter({ set: 'kanji', mode: 'native' })(25), '二十五');
  eq(converter()(1), '1️⃣');
});

test('define', () => {
  const info = define('fruit', { digits: '🍏🍎🍐🍊🍋🍌🍉🍇🍓🍒', empty: '🧺' });
  eq(info.id, 'fruit');
  eq(convert(405, 'fruit'), '🍋🍏🍌');
  eq(identify('🍐'), 'fruit');
  eq(convert(0, '🍐', { empty: true }), '🧺');
  assert.throws(() => define('Bad Id', { digits: '0123456789' }), /set id/);
});

test('period, minus, plus shorthands', () => {
  eq(convert(3.14, 'bold', { period: '•' }), '𝟑•𝟏𝟒');
  eq(convert(-5, 'bold', { minus: '−' }), '−𝟓');
  eq(convert(-5, 'bold', { negative: 'neg ' }), 'neg 𝟓');
  eq(convert('+5', 'bold', { plus: '➕' }), '➕𝟓');
  eq(convert('+5', 'bold', { positive: '➕' }), '➕𝟓');
  eq(convert(5, 'bold', { plus: '➕' }), '𝟓');
  eq(convert(-3.5, { set: 'bold', period: ',', minus: '~' }), '~𝟑,𝟓');
  eq(convert('ends here. 1.5', 'bold', { period: '•' }), 'ends here. 𝟏•𝟓');
  // native mode honours them too; `native` is more specific and wins
  eq(convert(-3.14, 'kanji', { mode: 'native', period: '・', minus: '負' }), '負三・一四');
  eq(convert(3.14, 'kanji', { mode: 'native', glyphs: { '.': '・' } }), '三・一四');
  eq(convert(3.14, 'kanji', { mode: 'native', period: '・', native: { point: '点' } }), '三点一四');
  // converter levels merge without clobbering each other
  const n = converter('bold', { period: '•', glyphs: { 0: 'o' } });
  eq(n(-10.5, { minus: '~' }), '~𝟏o•𝟓');
  eq(n(10.5, { period: ',' }), '𝟏o,𝟓');
  eq(n.with({ glyphs: { 1: 'i' } })(10.5), 'io•𝟓');
});

test('setting the same glyph twice warns once and the named option wins', () => {
  const seen = [];
  const original = console.warn;
  console.warn = (m) => seen.push(m);
  try {
    eq(convert(1.5, 'bold', { period: '•', glyphs: { '.': '•' } }), '𝟏•𝟓');
    eq(seen.length, 1);
    assert.match(seen[0], /"period" and glyphs\["\."\]/);
    convert(1.5, 'bold', { period: '•', glyphs: { '.': ',' } });
    eq(seen.length, 1); // same message is not repeated
    eq(convert(-1, 'bold', { minus: 'a', negative: 'b' }), 'a𝟏');
    eq(seen.length, 2);
    eq(convert(-1, 'bold', { negative: 'b', glyphs: { '-': 'c' } }), 'b𝟏');
    eq(seen.length, 3);
    eq(convert('+1', 'bold', { plus: 'p', glyphs: { '+': 'q' } }), 'p𝟏');
    eq(seen.length, 4);
    // different levels are an override, not a conflict
    converter('bold', { glyphs: { '.': ',' } })(1.5, { period: '•' });
    eq(seen.length, 4);
  } finally {
    console.warn = original;
  }
});

test('compatibility', () => {
  const level = (id) => compatibility(id).level;
  for (const id of ['keycap', 'circled', 'circled-negative', 'kanji', 'kanji-circled', 'superscript', 'fullwidth', 'braille', 'morse', 'ascii']) eq(level(id), 'wide', id);
  for (const id of ['circled-sans', 'circled-sans-negative', 'bold', 'monospace', 'domino', 'domino-horizontal', 'thai', 'arabic']) eq(level(id), 'partial', id);
  for (const id of ['enclosed-circle', 'enclosed-square', 'keycap-text', 'segmented', 'outlined', 'mayan', 'kaktovik', 'adlam']) eq(level(id), 'limited', id);

  assert.deepEqual(
    { ...compatibility('3️⃣'), notes: 0 },
    { level: 'wide', unicode: '3.2', unicodeAll: '6.0', combining: true, emoji: true, astral: false, font: null, notes: 0 },
  );
  const ec = compatibility('enclosed-circle');
  eq(ec.combining, true);
  eq(ec.emoji, false);
  assert.ok(ec.notes.length > 0);
  eq(compatibility('segmented').unicode, '13.0');
  eq(compatibility('circled').unicode, '1.1');
  eq(compatibility('circled-sans').astral, true);
  eq(compatibility().level, 'wide'); // default set

  for (const s of sets()) {
    assert.ok(['wide', 'partial', 'limited', 'rare'].includes(s.compatibility.level), s.id);
    if (s.tags.includes('custom')) eq(s.compatibility.unicode, null, s.id); // defined in an earlier test
    else assert.match(s.compatibility.unicode, /^\d+\.\d+$/, s.id);
    if (s.compatibility.level !== 'wide') assert.ok(s.compatibility.notes.length > 0, s.id);
  }
  // custom sets: facts are worked out, the Unicode version is unknown
  const custom = compatibility({ digits: '🌑🌒🌓🌔🌕🌖🌗🌘🌙⭐' });
  eq(custom.unicode, null);
  eq(custom.emoji, true);
  eq(custom.level, 'wide');
});

test('sample', () => {
  // the pangram really does cover everything
  for (const d of '0123456789') assert.ok(sample.text.includes(d), d);
  for (const sym of ['.', ' -', ' +10 ', ' 0 ']) assert.ok(sample.text.includes(sym), sym);

  assert.ok(!/\d,\d/.test(sample.text)); // no thousands separators
  eq(sample('bold'), 'Fox paid $𝟔𝟒.𝟗𝟓 for 𝟏𝟑𝟕𝟐𝟖 jumps at -𝟓°, scored +𝟏𝟎 with 𝟎 faults.');
  eq(sample(), convert(sample.text));
  eq(sample({ set: 'bold' }), sample('bold'));
  eq(sample('kanji', { mode: 'native', empty: true }),
    'Fox paid $六十四点九五 for 一万三千七百二十八 jumps at マイナス五°, scored プラス十 with 空 faults.');
  assert.ok(sample('keycap', { mode: 'whole' }).includes('➕🔟'));
  assert.ok(sample('bold', { period: '•' }).includes('𝟔𝟒•𝟗𝟓'));

  eq(sample('bold', { style: 'sequence' }), '𝟎 𝟏 𝟐 𝟑 𝟒 𝟓 𝟔 𝟕 𝟖 𝟗  -𝟏 +𝟏 𝟎.𝟓');
  eq(sample('keycap', { style: 'sequence' }), '0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣  🔟  ➖1️⃣ ➕1️⃣ 0️⃣.5️⃣');
  eq(sample('kanji', { style: 'sequence', mode: 'native' }),
    '零 一 二 三 四 五 六 七 八 九  十 百 千 一万 一億  マイナス一 プラス一 零点五  空');
  assert.ok(sample('circled', { style: 'sequence' }).includes('㊿'));
  assert.throws(() => sample('bold', { style: 'fancy' }), /style must be/);

  const lines = sample(['③', 'kanji', { digits: '🌑🌒🌓🌔🌕🌖🌗🌘🌙⭐' }]).split('\n');
  eq(lines.length, 3);
  assert.match(lines[0], /^circled {2,}Fox paid \$⑥④\.⑨⑤ /);
  assert.match(lines[1], /^kanji {2,}Fox paid \$六四・九五 /);
  const every = sample(sets(), { style: 'sequence' }).split('\n');
  eq(every.length, sets().length);
  eq(convert(5, sets('③')), '⑤'); // a sets() entry works wherever a set does
});

test('sets with an adopted zero', () => {
  eq(convert(2026, 'double-circled'), '⓶Ⓞ⓶⓺');
  eq(convert(10, 'double-circled', { mode: 'whole' }), '⓾');
  eq(convert(2026, 'cards'), '🂢🂠🂢🂦');
  eq(convert(2026, 'cards-hearts'), '🂲🂠🂲🂶');
  eq(convert(10, 'cards-clubs', { mode: 'whole' }), '🃚');
  eq(convert(2026, 'tarot'), '🃢🃠🃢🃦');
  eq(convert(21, 'tarot', { mode: 'whole' }), '🃵');
  eq(convert(2026, 'mahjong'), '🀈🀆🀈🀌');
  eq(convert(2026, 'mahjong-bamboo'), '🀑🀆🀑🀕');
  eq(convert(2026, 'mahjong-circles'), '🀚🀆🀚🀞');
  eq(convert(2026, 'clock', { base: 10 }), '🕑🕛🕑🕕');
  eq(convert(11, 'clock', { mode: 'whole' }), '🕚');
  eq(convert(2026, 'counting-rods'), '𝍡〇𝍡𝍥');
  eq(convert(2026, 'cards', { glyphs: { 0: '🃟' } }), '🂢🃟🂢🂦');

  eq(identify('⓷'), 'double-circled');
  eq(identify('🃖'), 'cards-clubs');
  eq(identify('🂠'), 'cards-spades'); // shared zero: first registered wins
  eq(identify('🕓'), 'clock');
  eq(identify('〇'), 'kanji');
  eq(compatibility('clock').level, 'wide');
  eq(compatibility('double-circled').level, 'wide');
  eq(compatibility('cards').level, 'partial');
  eq(compatibility('tarot').level, 'partial');
});

test('tags', () => {
  const tags = (id) => sets(id).tags;
  assert.deepEqual(tags('keycap'), ['arabic-numerals', 'enclosed', 'emoji', 'combining', 'multi-digit']);
  assert.deepEqual(tags('bold'), ['arabic-numerals', 'styled']);
  assert.deepEqual(tags('kanji'), ['cjk', 'native']);
  assert.deepEqual(tags('clock'), ['abstract', 'adopted-zero', 'emoji', 'multi-digit']);
  assert.deepEqual(tags('tarot'), ['abstract', 'game', 'multi-digit']);
  assert.deepEqual(tags('thai'), ['script']);
  assert.deepEqual(tags('arabic'), ['script', 'rtl']);
  assert.deepEqual(tags('enclosed-circle'), ['arabic-numerals', 'enclosed', 'combining']);

  const all = sets().filter((s) => !s.tags.includes('custom'));
  const withTag = (t) => all.filter((s) => s.tags.includes(t)).map((s) => s.id);
  eq(withTag('arabic-numerals').length, 21);
  assert.ok(!withTag('arabic-numerals').includes('arabic-indic'));
  assert.deepEqual(withTag('code'), ['braille', 'morse', 'ching-monograms', 'ching-digrams', 'ching-trigrams', 'ching-hexagrams']);
  assert.deepEqual(withTag('native'), ['kanji', 'kanji-formal']);
  eq(withTag('script').length, 60);
  eq(withTag('abstract').length, 25);
  assert.deepEqual(withTag('count'), ['dots', 'dashes', 'tally']);
  // every built-in set says what kind of shape it is
  const shape = ['arabic-numerals', 'script', 'cjk', 'numeral-system', 'abstract'];
  for (const s of all) assert.ok(s.tags.some((t) => shape.includes(t)), s.id);
  // every 'emoji' / 'combining' tag agrees with the compatibility facts
  for (const s of sets()) {
    eq(s.tags.includes('emoji'), s.compatibility.emoji, s.id);
    eq(s.tags.includes('combining'), s.compatibility.combining, s.id);
  }
  // custom sets get the derived tags
  assert.deepEqual(sets({ digits: '🌑🌒🌓🌔🌕🌖🌗🌘🌙⭐', multi: { 10: '🌝' } }).tags, ['custom', 'emoji', 'multi-digit']);
});

test('bases: metadata', () => {
  const b = (id) => [sets(id).maxBase, sets(id).defaultBase];
  assert.deepEqual(b('bold'), [36, 10]);
  assert.deepEqual(b('kanji'), [10, 10]);
  assert.deepEqual(b('keycap'), [11, 10]);
  assert.deepEqual(b('circled'), [51, 10]);
  assert.deepEqual(b('tarot'), [22, 10]);
  assert.deepEqual(b('clock'), [12, 12]);
  assert.deepEqual(b('mayan'), [20, 20]);
  assert.deepEqual(b('kaktovik'), [20, 20]);
  assert.deepEqual(b('hands'), [11, 10]);
  assert.deepEqual(b('dice'), [19, 19]);
  for (const s of sets()) {
    assert.ok(s.defaultBase >= (s.joined > 1 ? 1 : 2) && s.defaultBase <= s.maxBase, s.id);
    if (s.joined === 1) eq([...new Intl.Segmenter().segment(s.example.replaceAll(' ', ''))].length >= s.defaultBase, true, s.id);
  }
  eq(sets('clock').example, '🕛🕐🕑🕒🕓🕔🕕🕖🕗🕘🕙🕚');
  eq(sets('hands').joined, 2);
  eq(sets('dice').joined, 3);
  eq(sets('bold').mode, 'digits');
  // a custom set's bases follow from its glyph count
  assert.deepEqual([sets({ digits: 'ab' }).maxBase, sets({ digits: 'ab' }).defaultBase], [2, 2]);
  assert.deepEqual([sets({ digits: '0123456789abcdef' }).maxBase, sets({ digits: '0123456789abcdef' }).defaultBase], [16, 10]);
  eq(sets({ digits: '0123456789abcdef', base: 16 }).defaultBase, 16);
  assert.throws(() => sets({ digits: 'ab', base: 3 }), /base must be a whole number from 2 to 2/);
});

test('bases: conversion', () => {
  eq(convert(2026, 'clock'), '🕐🕑🕛🕙'); // 1*1728 + 2*144 + 0*12 + 10
  eq(convert(11, 'clock'), '🕚');
  eq(convert(12, 'clock'), '🕐🕛');
  eq(convert(0, 'clock'), ''); // a borrowed zero: a value of zero is nothing
  eq(convert(0, 'clock', { empty: false }), '🕛');
  eq(convert(2026, 'mayan'), '𝋥𝋡𝋦'); // 5*400 + 1*20 + 6
  eq(convert(2026, 'mayan', { base: 10 }), '𝋢𝋠𝋢𝋦');
  eq(convert(255, 'circled', { base: 16 }), '⑮⑮');
  eq(convert(2026, 'circled', { base: 16 }), '⑦⑭⑩');
  eq(convert(255, 'bold', { base: 2 }), '𝟏𝟏𝟏𝟏𝟏𝟏𝟏𝟏');
  eq(convert(8, 'bold', { base: 8 }), '𝟏𝟎');
  eq(convert(-8, 'bold', { base: 8 }), '-𝟏𝟎');
  eq(convert(13, { digits: 'ab' }), 'bbab');
  eq(convert(255, { digits: '0123456789abcdef', base: 16 }), 'ff');
  eq(convert(2n ** 64n, 'bold', { base: 2 }), '𝟏' + '𝟎'.repeat(64));
  eq(convert('007', 'clock'), '🕖'); // leading zeros only survive in base 10
  eq(convert('1,234', 'bold', { base: 8 }), '𝟐𝟑𝟐𝟐'); // nor do thousands separators
  eq(convert('at 2026 and 12', 'clock'), 'at 🕐🕑🕛🕙 and 🕐🕛');
  eq(converter('clock')(12), '🕐🕛');
  eq(converter('clock', { base: 10 })(12), '🕐🕑');
  eq(converter('bold')(8, { base: 8 }), '𝟏𝟎');
  // whole-number glyphs still win in 'whole' mode, whatever the base
  eq(convert(17, 'circled', { mode: 'whole', base: 16 }), '⑰');
  // greedy only makes sense in base 10; elsewhere it is plain digits
  eq(convert(255, 'circled', { mode: 'greedy', base: 16 }), '⑮⑮');
  // native kanji is always decimal
  eq(convert(2026, 'kanji', { mode: 'native', base: 6 }), '二千二十六');

  assert.throws(() => convert(255, 'kanji', { base: 16 }), /bases up to 10; base 16 needs joined: 2/);
  eq(convert(255, 'bold', { base: 16 }), '𝐅𝐅'); // letter digits
  assert.throws(() => convert(1, 'clock', { base: 13 }), /bases up to 12/);
  assert.throws(() => convert(1, 'bold', { base: 0 }), /base must be a whole number of 1 or more/);
  assert.throws(() => convert(1, 'bold', { base: 2.5 }), /base must be/);
  assert.throws(() => convert(1, 'bold', { precision: -1 }), /precision must be/);
});

test('bases: fractions', () => {
  eq(convert(0.5, 'clock'), '🕛.🕕');
  eq(convert(0.5, 'bold', { base: 2 }), '𝟎.𝟏');
  eq(convert(0.75, 'bold', { base: 2 }), '𝟎.𝟏𝟏');
  eq(convert(0.1, 'bold', { base: 2 }), '𝟎.𝟎𝟎𝟎𝟏𝟏'); // 0.000110011... rounded to 6 places
  eq(convert(0.1, 'bold', { base: 2, precision: 12 }), '𝟎.𝟎𝟎𝟎𝟏𝟏𝟎𝟎𝟏𝟏𝟎𝟏');
  eq(convert(0.999999999, 'bold', { base: 2 }), '𝟏'); // rounding carries into the integer
  eq(convert(1.5, 'bold', { base: 2, precision: 0 }), '𝟏𝟎');
  eq(convert('2.50', 'bold'), '𝟐.𝟓𝟎'); // base 10 keeps the digits as written
});

test('hands and joined digits', () => {
  const expected = ['✊', '☝️', '✌️', '🤟', '✋', '🖐️', '🖐️👆', '🖐️✌️', '🖐️🤟', '🖐️🤚', '👐'];
  expected.forEach((g, n) => eq(convert(n, 'hands'), g, String(n)));
  eq(convert(11, 'hands'), '☝️ ☝️');
  eq(convert(2026, 'hands'), '✌️ ✊ ✌️ 🖐️👆');
  eq(convert(2026, 'hands', { separator: '|' }), '✌️|✊|✌️|🖐️👆');
  eq(convert(6, 'hands', { glyphs: { 1: '1' } }), '🖐️1'); // an override beats the mirror row
  eq(convert(10, 'hands', { glyphs: { 10: '🖐️🖐️' } }), '🖐️🖐️');
  eq(identify('👐'), 'hands');
  eq(convert(-3.5, 'hands'), '➖ 🤟 . 🖐️');
  eq(convert(2026, 'fingers'), convert(2026, 'hands'));
  eq(identify('✌️'), 'hands');
  eq(identify('👆'), 'hands');
  eq(compatibility('hands').emoji, true);

  // true base 6, with the back-of-hand variants in every other column
  eq(convert(2026, 'hands', { base: 6 }), '☝️🤟✌️☝️✋'); // 1 3 2 1 4, still joined: no column rows
  eq(convert(2026, 'hands', { joined: 1 }), '👆🤟✌️☝️🤚');
  eq(convert(2026, 'hands', { joined: false }), '👆🤟✌️☝️🤚');
  eq(convert(4, 'hands', { joined: 1 }), '🤚');
  eq(convert(24, 'hands', { joined: 1 }), '✋👊'); // 4 0
  eq(convert(2026, 'hands', { joined: 1, glyphs: { 4: '4' } }), '👆🤟✌️☝️4');
  assert.throws(() => convert(7, 'hands', { joined: 1, base: 10 }), /bases up to 6; base 10 needs joined: 2/);
  assert.throws(() => convert(11, 'hands', { base: 12 }), /bases up to 11 with joined: 2; base 12 needs joined: 3/);
  eq(convert(11, 'hands', { base: 12, joined: 3 }), '🖐️🖐️👆');
  eq(convert(2026, 'hands', { fill: true }), '✌️ ✊✊ ✌️✊ 🖐️👆');

  // joined works for any set, and in any base
  eq(convert(7, { digits: '⚀⚁⚂⚃⚄⚅' }, { joined: true, base: 10 }), '⚅⚂');
  assert.throws(() => convert(1, 'hands', { mode: 'joined' }), /mode must be/);
  assert.throws(() => convert(1, 'bold', { joined: -2 }), /joined must be/);
  eq(convert(10, 'hands', { base: 12, joined: 3 }), '👐');
  eq(convert(2026, 'bold', { joined: true }), '𝟐𝟎𝟐𝟔'); // nothing to join: no extra spacing
  eq(convert(10, 'keycap', { joined: true }), '🔟');

  // columns in a custom set: rows cycle leftwards from the ones column
  const dots = { digits: '○●', columns: ['◇◆', null] };
  eq(convert(5, dots), '◆○◆'); // binary 101
  eq(convert(2, dots), '●◇');
  eq(sets(dots).columns.length, 2);
  eq(identify('◆'), null); // inline sets are not registered
  define('beads', dots);
  eq(identify('◆'), 'beads');
  eq(convert(5, 'beads'), '◆○◆');
});

test('dice: joined count and fill', () => {
  const cases = { 0: '', 5: '⚄', 6: '⚅', 7: '⚅⚀', 18: '⚅⚅⚅', 19: '⚀ ◻◻◻', 20: '⚀ ⚀◻◻', 26: '⚀ ⚅⚀◻', 38: '⚁ ◻◻◻', 361: '⚀ ◻◻◻ ◻◻◻' };
  for (const [n, g] of Object.entries(cases)) eq(convert(Number(n), 'dice'), g, n);
  eq(convert(2026, 'dice'), '⚄ ⚅⚄◻ ⚅⚅◻'); // 5*361 + 11*19 + 12
  eq(convert(2026, 'dice', { fill: false }), '⚄ ⚅⚄ ⚅⚅');
  eq(convert(2026, 'dice', { joined: 2 }), '⚅⚄ ⚅⚅ ⚅⚄'); // base 13
  eq(convert(2026, 'dice', { joined: 1 }), '⚄⚅⚁⚂'); // base 7
  eq(convert(2026, 'dice', { base: 10 }), '⚁ ◻◻◻ ⚁◻◻ ⚅◻◻');
  eq(convert(2026, 'dice', { separator: '|' }), '⚄|⚅⚄◻|⚅⚅◻');
  eq(convert(2026, 'die'), convert(2026, 'dice'));
  assert.throws(() => convert(1, 'dice', { joined: 1, base: 10 }), /bases up to 7; base 10 needs joined: 2/);
  assert.throws(() => convert(1, 'dice', { base: 20 }), /bases up to 19 with joined: 3; base 20 needs joined: 4/);
  eq(convert(19, 'dice', { joined: 4, base: 20 }), '⚅⚅⚅⚀');
  eq(identify('⚂'), 'dice');
  eq(sets('dice').example, '◻⚀⚁⚂⚃⚄⚅');
  assert.deepEqual(sets('dice').tags, ['abstract', 'game', 'adopted-zero']);
  eq(compatibility('dice').level, 'wide');
  // any set can join; the largest single glyph is the most each glyph adds
  eq(convert(255, 'kanji', { base: 16, joined: 2 }), '九六 九六');
  eq(convert(30, 'kanji', { joined: 3 }), '一 二〇〇'); // base 28: 1*28 + 2, filled
});

test('skin tones', () => {
  eq(convert(7, 'hands', { tone: 'medium' }), '🖐🏽✌🏽');
  eq(convert(7, 'hands', { tone: '🏿' }), '🖐🏿✌🏿');
  eq(convert(7, 'hands', { tone: '👍🏻' }), '🖐🏻✌🏻');
  eq(convert(7, '✋🏾'), '🖐🏾✌🏾');
  eq(convert(7, '✋🏾', { tone: 'none' }), '🖐️✌️');
  eq(convert(7, 'hands', { tone: 'default' }), '🖐️✌️');
  eq(convert(10, 'hands', { tone: 'dark' }), '👐🏿');
  eq(convert(2026, 'hands', { tone: 'medium-light' }), '✌🏼 ✊🏼 ✌🏼 🖐🏼👆🏼'); // the mirror row is toned too
  eq(convert(2026, 'hands', { tone: 'medium-dark', joined: 1 }), '👆🏾🤟🏾✌🏾☝🏾🤚🏾');
  eq(convert(-1, 'hands', { tone: 'light' }), '➖ ☝🏻');
  eq(convert(7, 'hands', { tone: 'dark', glyphs: { 2: '✌️' } }), '🖐🏿✌️');
  eq(convert(2026, 'clock', { tone: 'dark' }), '🕐🕑🕛🕙'); // nothing to tone
  eq(converter('✋🏿')(9), '🖐🏿🤚🏿');
  eq(converter('hands', { tone: 'light' }).with({ tone: 'dark' })(1), '☝🏿');
  eq(identify('🖐🏽'), 'hands');
  assert.deepEqual(Object.keys(tones), ['light', 'medium-light', 'medium', 'medium-dark', 'dark']);
  eq(Object.values(tones).join(''), '🏻🏼🏽🏾🏿');
  eq(emcojings.tones, tones);
  assert.ok(sets('hands').tags.includes('skin-tone'));
  assert.ok(!sets('keycap').tags.includes('skin-tone'));
  assert.throws(() => convert(1, 'hands', { tone: 'beige' }), /unknown tone "beige"/);
  assert.throws(() => convert(1, 'hands', { tone: '🏻🏿' }), /unknown tone/);
  assert.throws(() => convert(1, 'hands', { tone: 3 }), /tone must be a string/);
});

test('count sets: dots and dashes', () => {
  eq(sets('dots').example, '◦·⁚⁖⁘⁙');
  eq(sets('dashes').example, '▯┃╏┇┋');
  assert.deepEqual([sets('dots').maxBase, sets('dots').defaultBase], [6, 6]);
  assert.deepEqual([sets('dashes').maxBase, sets('dashes').defaultBase], [5, 5]);
  eq(convert(2026, 'dots'), '·⁖⁚·⁘'); // base 6: 1 3 2 1 4
  eq(convert(36, 'dots'), '·◦◦');
  eq(convert(2026, 'dashes'), '┇┃┃▯┃'); // base 5: 3 1 1 0 1
  eq(convert(2026, 'dots', { joined: 2 }), '· ⁙◦ ⁙⁖ ⁚◦'); // base 11: 1 5 8 2, filled
  eq(identify('⁘'), 'dots');
  eq(identify('┋'), 'dashes');
  eq(convert(2026, 'pips'), convert(2026, 'dots'));
  eq(convert(2026, 'ticks'), convert(2026, 'dashes'));
  for (const gone of ['dashes-heavy', 'squares']) assert.throws(() => convert(1, gone), /unknown set/);
  for (const id of ['dots', 'dashes']) eq(compatibility(id).level, 'wide', id);
});

test('blankZero', () => {
  eq(convert(2026, 'dashes', { blankZero: true }), '┇┃┃⠀┃');
  eq(convert(2026, 'dashes', { blankZero: false }), '┇┃┃▯┃');
  eq(convert(105, 'bold', { blankZero: true }), '𝟏⠀𝟓');
  eq(convert(19, 'dice', { blankZero: true }), '⚀ ⠀⠀⠀');
  eq(converter('dashes', { blankZero: true })(5), '┃⠀');
  const seen = [];
  const original = console.warn;
  console.warn = (m) => seen.push(m);
  try {
    eq(convert(10, 'bold', { blankZero: true, glyphs: { 0: 'o' } }), '𝟏⠀');
    eq(seen.length, 1);
    assert.match(seen[0], /"blankZero" and glyphs\["0"\]/);
  } finally {
    console.warn = original;
  }
});

test('I Ching, moon and half-hour clock sets', () => {
  eq(convert(2026, 'ching'), '☴☰☲☵'); // octal 3752
  eq(sets('ching').id, 'ching-trigrams');
  eq(convert(5, 'ching-monograms'), '⚊⚋⚊');
  eq(convert(2026, 'ching-digrams'), '⚎⚌⚌⚍⚍⚍'); // base 4: 133222
  eq(convert(2026, 'ching-hexagrams'), '䷫䷾'); // 31, 42
  // known values: all yin is 0, all yang 63, and ䷂ (water over thunder, lines 100010) is 34
  eq(convert(0, 'hexagrams'), '䷁');
  eq(convert(63, 'hexagrams'), '䷀');
  eq(convert(34, 'hexagrams'), '䷂');
  eq(convert(1, 'hexagrams'), '䷖'); // only the top line solid
  eq(new Set(sets('hexagrams').digits).size, 64);
  for (let n = 0; n < 64; n++) {
    // the digits are every hexagram, ordered by value
    assert.ok(sets('hexagrams').digits[n].codePointAt(0) >= 0x4dc0 && sets('hexagrams').digits[n].codePointAt(0) < 0x4e00);
  }
  assert.deepEqual(['yin-yang', 'digrams', 'trigrams', 'i-ching', 'hexagrams'].map((a) => sets(a).defaultBase), [2, 4, 8, 8, 64]);
  eq(identify('☵'), 'ching-trigrams');
  eq(identify('䷃'), 'ching-hexagrams');

  eq(convert(2026, 'moon'), '🌔🌘🌖🌓');
  eq(convert(4, 'moon-phases'), '🌕');
  eq(identify('🌗'), 'moon');

  eq(sets('clock-half').example, '🕛🕧🕐🕜🕑🕝🕒🕞🕓🕟🕔🕠🕕🕡🕖🕢🕗🕣🕘🕤🕙🕥🕚🕦');
  eq(convert(23, 'clock-half'), '🕦');
  eq(convert(24, 'clock-half'), '🕧🕛');
  eq(convert(2026, 'clock-half'), '🕜🕕🕔'); // 3*576 + 12*24 + 10
  eq(identify('🕓'), 'clock'); // whole hours still identify the plain clock set
  eq(identify('🕟'), 'clock-half');
});

test('zero: a value of zero vs a zero digit', () => {
  // sets with a borrowed zero return '' for a value of zero, but keep zero digits
  for (const id of ['cards', 'mahjong', 'clock', 'clock-half', 'double-circled', 'counting-rods', 'dice', 'dots', 'dashes', 'tally', 'babylonian']) {
    eq(convert(0, id), '', id);
    assert.ok(sets(id).emptyByDefault, id);
  }
  eq(convert(2026, 'cards'), '🂢🂠🂢🂦');
  eq(convert(0, 'cards', { empty: false }), '🂠');
  // real zeros are kept
  for (const id of ['keycap', 'bold', 'kanji', 'hands', 'moon', 'ching', 'quarters']) {
    assert.notEqual(convert(0, id), '', id);
    assert.ok(!sets(id).emptyByDefault, id);
  }
  eq(convert(0, 'keycap', { empty: '' }), '');
  eq(convert(0, 'keycap', { nothing: '' }), '');
  eq(convert(0, 'keycap', { null: '-' }), '-');
  eq(convert('0.00', 'dice'), '');
  eq(convert(-0, 'dice'), '');
  eq(convert('scored 0 and 10', 'dice'), 'scored  and ⚁ ◻◻◻'.replace('⚁ ◻◻◻', convert(10, 'dice')));
  eq(converter('cards', { empty: '·' })(0), '·');
  // zero digits
  eq(convert(105, 'bold', { zero: 'o' }), '𝟏o𝟓');
  eq(convert(2026, 'cards', { zero: '🃟' }), '🂢🃟🂢🂦');
  // aliases warn when combined
  const seen = [];
  const original = console.warn;
  console.warn = (m) => seen.push(m);
  try {
    eq(convert(0, 'keycap', { empty: 'a', null: 'b' }), 'a');
    eq(convert(1, 'bold', { zero: 'o', glyphs: { 0: 'q' } }), '𝟏');
    eq(seen.length, 2);
  } finally {
    console.warn = original;
  }
});

test('tally (base 1)', () => {
  const cases = { 1: '|', 4: '||||', 5: '卌', 7: '卌||', 10: '卌卌', 23: '卌卌卌卌|||' };
  for (const [n, g] of Object.entries(cases)) eq(convert(Number(n), 'tally'), g, n);
  eq(convert(0, 'tally'), '');
  eq(convert(0, 'tally', { empty: false }), '∅');
  eq(convert(-7, 'tally'), '- 卌||');
  eq(convert('7.0', 'tally'), '卌||');
  eq(convert(2026, 'tally', { base: 6 }), '| ||| || | ||||');
  eq(convert(36, 'tally', { base: 6 }), '| ∅ ∅');
  eq(convert(20, 'dice', { base: 1, joined: true }), '⚅⚅⚅⚁');
  assert.throws(() => convert(7.5, 'tally'), /cannot write fractions/);
  assert.throws(() => convert(2e6, 'tally'), /limited to 1,000,000/);
  assert.throws(() => convert(5, 'bold', { base: 1 }), /needs glyphs that add up: pass joined: true/);
  eq(sets('tally').maxBase, Infinity);
  eq(sets('tally').defaultBase, 1);
  eq(sets('tally').example, '∅ | || ||| |||| 卌');
  eq(identify('卌'), 'tally');
  assert.ok(sample('tally').startsWith('Fox paid $卌卌卌卌|||'));
});

test('quarters and babylonian', () => {
  eq(convert(2026, 'quarters'), '◕◔◔○◔'); // base 5: 31101
  eq(convert(0, 'quarters'), '○');
  eq(identify('◔'), 'quarters');

  eq(convert(59, 'babylonian'), '𒐐𒐎');
  eq(convert(60, 'babylonian'), '𒁹 𒑲');
  eq(convert(2026, 'babylonian'), '𒌍𒐈 𒐏𒐋');
  eq(convert(3601, 'babylonian'), '𒁹 𒑲 𒁹');
  eq(convert(0, 'babylonian'), '');
  eq(convert(46, 'cuneiform'), '𒐏𒐋');
  eq(identify('𒐏𒐋'), 'babylonian');
  eq(sets('babylonian').digits.length, 60);
  const c = compatibility('babylonian');
  eq(c.level, 'rare');
  eq(c.font, 'Noto Sans Cuneiform');
  assert.ok(c.notes.some((n) => n.includes('Noto Sans Cuneiform')));
  eq(sets().filter((s) => s.compatibility.level === 'rare').map((s) => s.id).join(), 'babylonian');
  eq(compatibility('bold').font, null);
});

test('letters for bases up to 36', () => {
  for (const id of ['ascii', 'bold', 'double-struck', 'sans', 'sans-bold', 'monospace', 'fullwidth', 'outlined']) {
    eq(sets(id).maxBase, 36, id);
    eq(sets(id).defaultBase, 10, id);
    eq(sets(id).max, 9, id);
    eq(new Set(sets(id).digits).size, 36, id);
  }
  eq(convert(255, 'bold', { base: 16 }), '𝐅𝐅');
  eq(convert(255, 'ascii', { base: 16 }), 'FF');
  eq(convert(48879, 'monospace', { base: 16 }), '𝙱𝙴𝙴𝙵');
  eq(convert(255, 'fullwidth', { base: 16 }), 'ＦＦ');
  eq(convert(1295, 'double-struck', { base: 36 }), 'ℤℤ');
  eq(convert(12, 'double-struck', { base: 16 }), 'ℂ');
  eq(convert(2026, 'bold'), '𝟐𝟎𝟐𝟔'); // still decimal by default
  // a letter is a digit of a base, never a number glyph in base 10
  eq(convert(10, 'bold', { mode: 'whole' }), '𝟏𝟎');
  eq(convert(2026, 'bold', { mode: 'greedy' }), '𝟐𝟎𝟐𝟔');
  eq(convert(10, 'bold', { mode: 'whole', base: 16 }), '𝐀');
  eq(convert(20, 'circled', { mode: 'whole' }), '⑳'); // number glyphs still work
  assert.throws(() => convert(1, 'bold', { base: 37 }), /bases up to 36/);
  // identify ignores plain letters, so words are not mistaken for the ascii set
  eq(identify('Hi'), null);
  eq(identify('𝐀'), 'bold');
});

test('fraction: integer', () => {
  eq(convert(0.95, 'clock', { fraction: 'integer' }), '🕛.🕖🕚');
  eq(convert(64.95, 'bold', { base: 12, fraction: 'integer' }), '𝟓𝟒.𝟕𝐁');
  eq(convert(0.05, 'bold', { base: 12, fraction: 'integer' }), '𝟎.𝟎𝟓'); // leading zeros kept
  eq(convert(2.5, 'bold', { base: 2, fraction: 'integer' }), '𝟏𝟎.𝟏𝟎𝟏');
  eq(convert(3.14, 'bold', { fraction: 'integer' }), '𝟑.𝟏𝟒'); // base 10 is unchanged
  eq(convert(7.5, 'tally', { fraction: 'integer' }), '卌|| . 卌');
  eq(convert(7.05, 'tally', { fraction: 'integer' }), '卌|| . ∅ 卌');
  eq(convert(0.95, 'clock'), '🕛.🕚🕓🕘🕖🕑🕔'); // the default is a true conversion
  assert.throws(() => convert(1, 'bold', { fraction: 'rounded' }), /fraction must be one of/);
  assert.throws(() => convert(7.5, 'tally'), /fraction: "integer"/);
});

test('dominoes: vertical by default', () => {
  eq(sets('domino').id, 'domino-vertical');
  eq(sets('dominoes').id, 'domino-vertical');
  eq(convert(2026, 'domino'), '🁥🁣🁥🁩');
  eq(convert(2026, 'domino-horizontal'), '🀳🀱🀳🀷');
  eq(identify('🀳'), 'domino-horizontal');
  eq(identify('🁥'), 'domino-vertical');
});

test('fraction: ratio and compact', () => {
  eq(convert(64.95, 'ascii', { base: 16, fraction: 'ratio' }), '40 13/14');
  eq(convert(64.95, 'ascii', { base: 16, fraction: 'compact' }), '40¹³⁄₁₄');
  eq(convert(64.95, 'bold', { base: 16, fraction: 'ratio' }), '𝟒𝟎 𝟏𝟑/𝟏𝟒');
  eq(convert(64.95, 'ascii', { fraction: 'ratio' }), '64 19/20');
  eq(convert(64.95, 'ascii', { fraction: 'compact' }), '64¹⁹⁄₂₀');
  eq(convert(2.5, 'ascii', { fraction: 'compact' }), '2½');
  eq(convert(0.5, 'ascii', { fraction: 'compact' }), '½');
  eq(convert(0.5, 'ascii', { fraction: 'ratio' }), '1/2');
  eq(convert(0.75, 'bold', { fraction: 'compact' }), '¾');
  eq(convert(-2.25, 'ascii', { fraction: 'compact' }), '-2¼');
  eq(convert(-2.25, 'keycap', { fraction: 'ratio' }), '➖2️⃣ 1️⃣/4️⃣');
  eq(convert(0.1, 'ascii', { base: 8, fraction: 'compact' }), '¹⁄₁₂'); // 1/10 is 1/12 in octal
  eq(convert(0.125, 'ascii', { base: 8, fraction: 'compact' }), '⅒'); // 1/8 shows as 1/10 in octal
  eq(convert(0.6875, 'ascii', { base: 16, fraction: 'compact' }), 'B/10'); // a letter digit: ratio form
  eq(convert(64.95, 'clock', { fraction: 'ratio' }), '🕔🕓 🕐🕖/🕐🕗');
  eq(convert(7.5, 'tally', { fraction: 'ratio' }), '卌|| |/||');
  eq(convert(64.95, 'ascii', { fraction: 'ratio', period: '+' }), '64+19/20');
  eq(convert(64.95, 'ascii', { fraction: 'ratio', glyphs: { '/': '⁄' } }), '64 19⁄20');
  eq(convert(64, 'ascii', { fraction: 'compact' }), '64');
  eq(convert('Fox paid $64.95', 'bold', { fraction: 'compact' }), 'Fox paid $𝟔𝟒¹⁹⁄₂₀');
  eq(convert(3.14, 'kanji', { mode: 'native', fraction: 'ratio' }), '三点一四'); // native mode is unchanged
});

test('0.2.0 review fixes', () => {
  // a set object keeps its number glyphs when sample() hands it on already compiled
  const fruit = { digits: 'abcdefghij', multi: { 10: 'X' } };
  eq(sample(fruit, { style: 'sequence' }), 'a b c d e f g h i j  X  -b +b a.f');
  eq(sample([fruit], { style: 'sequence' }), 'Custom set  a b c d e f g h i j  X  -b +b a.f');
  // an override of undefined leaves the converter's own option alone
  eq(converter('circled', { separator: '-' })(42, { separator: undefined }), '④-②');
  // base 1 limits the fraction group as well as the whole number
  assert.throws(() => convert('1.30000000', 'tally', { fraction: 'integer' }), /limited to 1,000,000/);
  eq(convert('2.3', 'tally', { fraction: 'integer' }), '|| . |||');
  // an unregistered set is not called "null" in errors
  assert.throws(() => convert(2, { digits: ['a', 'b', null, 'd'] }, { missing: 'throw' }), /this set has no glyph for 2/);
});

test('define: built-ins are protected, own sets can be replaced', () => {
  assert.throws(() => define('circled', { digits: 'abcdefghij' }), /built-in set and cannot be replaced/);
  eq(convert(12, 'circled'), '①②');
  eq(identify('③'), 'circled');
  // an id or alias that already names another set
  assert.throws(() => define('persian', { digits: 'abcdefghij' }), /already an alias of the set "extended-arabic-indic"/);
  assert.throws(() => define('review-a', { digits: 'abcdefghij', aliases: ['bold'] }), /"bold" is already a set/);
  assert.throws(() => define('review-a', { digits: 'abcdefghij', aliases: ['emoji'] }), /already an alias of the set "keycap"/);
  assert.throws(() => convert(1, 'review-a'), /unknown set/);
  // replacing a set of your own drops its old aliases and example glyphs
  define('review-b', { digits: '🟥🟧🟨🟩🟦🟪🟫⬛⬜🔶', aliases: ['review-squares'] });
  eq(convert(1, 'review-squares'), '🟧');
  eq(identify('🟧'), 'review-b');
  define('review-b', { digits: '🔴🟠🟡🟢🔵🟣🟤⚫⚪🔷', aliases: ['review-circles'] });
  eq(convert(1, 'review-b'), '🟠');
  eq(convert(1, 'review-circles'), '🟠');
  assert.throws(() => convert(1, 'review-squares'), /unknown set/);
  eq(identify('🟧'), null);
  // a definition that fails to compile leaves the old set in place
  assert.throws(() => define('review-b', { digits: 'x' }), /at least 2/);
  eq(convert(1, 'review-b'), '🟠');
});
