// Non-positional ("proper") number writing, e.g. Japanese 二千二十六.
// Driven entirely by a set's `native` config, so custom sets can reuse it.

/**
 * @param {string} sign  '', '-' or '+'
 * @param {string} int   integer digits (ASCII, no separators)
 * @param {string} frac  fraction digits (ASCII) or ''
 * @param {(key: string) => string} glyph  digit lookup for the active set
 * @returns {string | null} null when the number is too large for the system
 */
export function writeNative(sign, int, frac, glyph, cfg) {
  int = int.replace(/^0+(?=\d)/, '');
  const groups = [];
  for (let end = int.length; end > 0; end -= 4) groups.push(int.slice(Math.max(0, end - 4), end));
  if (groups.length > cfg.big.length) return null;

  let out = '';
  groups.forEach((group, g) => {
    let s = '';
    const len = group.length;
    for (let i = 0; i < len; i++) {
      const d = group[len - 1 - i];
      if (d === '0') continue;
      // 一 is dropped before 十/百/千, except 一千 in the 万-and-above groups.
      const drop = !cfg.keepOne && d === '1' && i > 0 && !(i === 3 && g > 0);
      s = (drop ? '' : glyph(d)) + cfg.units[i] + s;
    }
    if (s) out = s + cfg.big[g] + out;
  });
  if (!out) out = cfg.zero;

  if (frac) out += cfg.point + [...frac].map(glyph).join('');
  const isZero = !/[1-9]/.test(int + frac);
  const prefix = isZero ? '' : sign === '-' ? cfg.minus : sign === '+' ? cfg.plus : '';
  return prefix + out;
}
