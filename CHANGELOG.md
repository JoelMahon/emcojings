# Changelog

## 0.2.1 (2026-11-30)

- No code changes. The source is now on GitHub, and the package gains `repository`, `homepage`, and `bugs` links.
- The change history moves from the README to this file.

## 0.2.0

- Number bases: `base` and `precision` options, and `maxBase` / `defaultBase` on every set's metadata.
- **Changed:** `clock` now writes in base 12 and `mayan` / `kaktovik` in base 20 by default. Pass `base: 10` for the 0.1.0 output.
- New `hands` and `dice` sets, the `joined` and `fill` options, and `columns`, `base`, `joined`, `fill` and `mode` in set definitions. Custom sets no longer need exactly ten digits.
- `tone` option and `tones` export, for skin tones on the `hands` set.
- `domino` now means the vertical tiles; the horizontal ones are `domino-horizontal`.
- Styled digit sets (`bold`, `monospace`, `fullwidth`, `ascii` ...) gain letters for bases up to 36, and the `fraction` option is new (point-free fractions included).
- New sets `dots`, `dashes`, `tally` (base 1), `quarters` and `babylonian` (base 60), the `blankZero` and `zero` options, and the `rare` compatibility level.
- **Changed:** a value of zero now gives `''` by default for sets with a borrowed zero. `empty` gains the aliases `nothing` and `null`, accepts `''`, and `empty: false` restores the zero glyph.
- New sets: `moon` (base 8), `clock-half` (base 24) and four I Ching sets (bases 2, 4, 8 and 64; `ching` means the trigrams).
- `sets().example` now shows every digit of the set's default base.
- **Changed:** `define()` throws if the id is a built-in set, or if the id or an alias already names another set. Redefining an id of your own still replaces it.
- **Changed:** the command line rejects an unknown `--option` instead of converting it as text.
