export type Value = number | bigint | string;

/**
 * - `digits`  one glyph per digit (default)
 * - `whole`   use a single glyph when the set has one for the whole integer (10 → 🔟, 17 → ⑰)
 * - `greedy`  longest multi-digit glyphs from the left (2026 → ⑳㉖)
 * - `native`  the set's own number system, where it has one (kanji: 2026 → 二千二十六)
 */
export type Mode = 'digits' | 'whole' | 'greedy' | 'native';

/** Keys: '0'-'9', multi-digit numbers ('10'), '-', '+', '.', ',', '/' and 'empty'. */
export type Glyphs = Record<string | number, string>;

export interface NativeConfig {
  /** ['', '十', '百', '千'] */
  units: string[];
  /** ['', '万', '億', '兆', …] one per group of four digits */
  big: string[];
  zero: string;
  point: string;
  minus: string;
  plus: string;
  /** Write 一 before 十/百/千 (formal style) */
  keepOne: boolean;
}

export interface SetDefinition {
  /**
   * One glyph per digit, starting at 0: an array, or a string that is split into graphemes.
   * Usually ten (0-9); fewer gives a lower maximum base (six hand shapes = base 6). null = no glyph.
   */
  digits?: string | Array<string | null>;
  /** The base numbers are written in by default. Default: 10, or the glyph count if lower. */
  base?: number;
  /** How many glyphs may add up to one digit by default (hands: 2, dice: 3; true = no limit, as in tally). Default 1 */
  joined?: number | true;
  /** Pad joined groups after the first to full size with the zero glyph. Default true */
  fill?: boolean;
  /** The mode used when none is asked for. */
  mode?: Mode;
  /**
   * Alternative digit rows by column, cycling leftwards from the ones column. A null row, or a
   * null glyph within a row, uses the main digits. Applies to plain positional digits only.
   */
  columns?: Array<string | Array<string | null> | null>;
  /** Start from another set (id, alias or example) and override parts of it. */
  extends?: SetRef;
  /** Single glyphs for multi-digit numbers, e.g. { 10: '🔟' } */
  multi?: Glyphs;
  /** Glyphs for '-', '+', '.', ',' */
  glyphs?: Glyphs;
  /** Glyph used for a zero value when the `empty` option is true */
  empty?: string;
  /** Whether a value of zero becomes '' unless told otherwise (sets with a borrowed zero). Default false */
  emptyByDefault?: boolean;
  /** A specialist font the glyphs need; sets with one rate 'rare' for compatibility */
  font?: string;
  separator?: string;
  /** Written once before each number (e.g. the braille number sign) */
  prefix?: string;
  native?: Partial<NativeConfig>;
  name?: string;
  aliases?: string[];
  tags?: string[];
}

/** A set id ('circled'), alias ('persian'), example ('③', '3️⃣') or definition object. */
export type SetRef = string | SetDefinition;

export interface Options {
  /** Default 'keycap' */
  set?: SetRef;
  /** Default 'digits', unless the set has its own default mode */
  mode?: Mode;
  /**
   * The base to write in (1 = tally style, with joined: true). Default: the set's `defaultBase` (10 for most sets). Changing `joined`
   * without a base picks the highest base that many glyphs can write. Throws if the set cannot
   * write it; the message gives the `joined` needed.
   */
  base?: number;
  /**
   * How many glyphs may add up to one digit, largest first, like counting on two hands.
   * 1 (or false) = one glyph per digit; n = up to n glyphs; true = as many as needed.
   * With `true`, base 1 writes the whole number as one group, like tally marks.
   * Default: the set's own (1 for most sets, 2 for hands, 3 for dice).
   */
  joined?: number | boolean;
  /** Pad each joined group after the first to full size with the zero glyph. Default: the set's own */
  fill?: boolean;
  /** Write zero as a blank (the blank braille cell, which is never trimmed). Same as `glyphs: { 0: '⠀' }` */
  blankZero?: boolean;
  /**
   * Skin tone for every glyph that can take one (the hands set): a name from `tones`, a modifier
   * ('🏽'), or an example ('✋🏽'). 'none' removes any tone. Picking the set by a toned example
   * (`convert(7, '✋🏽')`) uses that tone too.
   */
  tone?: ToneName | 'none' | 'default' | (string & {});
  /**
   * How the part after the point is written.
   * - 'convert' (default): a point, then a true conversion to the base, rounded to `precision` digits
   * - 'integer': a point, then the digits after it read as a whole number in the base: 0.95 in base 12 is 0.7B
   * - 'ratio': a fraction in lowest terms, in the set's glyphs: 64.95 in base 16 is 40 13/14
   * - 'compact': ½ or ¹³⁄₁₄ (plain superscript and subscript digits) when every digit is 0-9 in the
   *   base, otherwise the 'ratio' form. `period` replaces the gap before the fraction; glyphs['/'] the slash.
   */
  fraction?: 'convert' | 'integer' | 'ratio' | 'compact';
  /** Most fraction digits when the base is not 10 (rounded). Default 6 */
  precision?: number;
  /**
   * What a value of zero becomes: a string ('' for nothing), true for the set's own empty glyph
   * (kanji 空, otherwise ''), or false to write the zero digit. Default: '' for sets whose zero
   * is borrowed (cards, clock, dice, tally ...), otherwise the zero digit. Also `nothing`, `null`.
   */
  empty?: boolean | string;
  /** Alias of `empty` */
  nothing?: boolean | string;
  /** Alias of `empty` */
  null?: boolean | string;
  /** Glyph for a 0 digit inside a number, such as the 0 in 105. Same as `glyphs: { 0: … }` */
  zero?: string;
  /** Placed between glyphs. Default: the set's own (usually '') */
  separator?: string;
  /** A digit the set has no glyph for: 'keep' it as ASCII (default), 'throw', or a replacement. */
  missing?: 'keep' | 'throw' | (string & {});
  /** Decimal point glyph. Shorthand for `glyphs['.']` */
  period?: string;
  /** Negative sign glyph. Shorthand for `glyphs['-']` */
  minus?: string;
  /** Alias of `minus` */
  negative?: string;
  /** Positive sign glyph, used when the input has a '+'. Shorthand for `glyphs['+']` */
  plus?: string;
  /** Alias of `plus` */
  positive?: string;
  /** Per-glyph overrides merged over the set */
  glyphs?: Glyphs;
  /** Overrides for the set's native number system */
  native?: Partial<NativeConfig>;
}

export interface Compatibility {
  /**
   * Rough rating of how widely the set renders. Heuristic: real rendering depends on fonts.
   * - `wide`     safe almost everywhere
   * - `partial`  fine on current systems, gaps on older ones
   * - `limited`  expect boxes or broken glyphs on older or minimal systems
   * - `rare`     needs a specialist font almost no device has by default (see `font`)
   */
  level: 'wide' | 'partial' | 'limited' | 'rare';
  /** The specialist font the set needs, if any (babylonian: 'Noto Sans Cuneiform') */
  font: string | null;
  /** Unicode version needed for the digits 0-9 (null for custom sets) */
  unicode: string | null;
  /** Unicode version needed for every glyph, including multi-digit ones */
  unicodeAll: string | null;
  /** Glyphs are built from combining sequences (keycaps, digit + enclosing circle) */
  combining: boolean;
  /** Glyphs render as colour emoji */
  emoji: boolean;
  /** Uses characters outside the Basic Multilingual Plane */
  astral: boolean;
  /** Plain-language reasons behind the level */
  notes: string[];
}

/**
 * Built-in tags. Shape: `arabic-numerals` (the familiar 0-9 shapes, restyled), `script`
 * (another writing system's digits), `cjk`, `numeral-system`, `abstract` (not digit shapes).
 * Form: `enclosed`, `styled`, `game`, `code`, `count`, `formal`, `historic`, `adopted-zero`, `rtl`.
 * Derived from the glyphs: `emoji`, `combining`, `multi-digit`, `native`, `skin-tone`. Custom sets: `custom`.
 */
export type Tag =
  | 'arabic-numerals' | 'script' | 'cjk' | 'numeral-system' | 'abstract'
  | 'enclosed' | 'styled' | 'game' | 'code' | 'count' | 'formal' | 'historic' | 'adopted-zero' | 'rtl'
  | 'emoji' | 'combining' | 'multi-digit' | 'native' | 'skin-tone' | 'custom'
  | (string & {});

export interface SetInfo {
  id: string | null;
  name: string;
  /** Every digit of the set's default base, joined (0-9 for most sets) */
  example: string;
  digits: Array<string | null>;
  /** The highest base the set can write with its default `joined` (Infinity when glyphs may join without limit) */
  maxBase: number;
  /** The base used when none is asked for. Usually 10; 12 for clock faces, 20 for Mayan, 19 for dice */
  defaultBase: number;
  /** The mode used when none is asked for */
  mode: Mode;
  /** How many glyphs add up to one digit by default */
  joined: number;
  /** Whether joined groups are padded to full size by default */
  fill: boolean;
  /** Alternative digit rows by column (ones column first), or null */
  columns: Array<Array<string | null>> | null;
  glyphs: Glyphs;
  /** Largest number with a single glyph */
  max: number;
  /** Supports mode: 'native' */
  native: boolean;
  empty: string | null;
  /** Whether a value of zero becomes '' by default */
  emptyByDefault: boolean;
  compatibility: Compatibility;
  aliases: string[];
  tags: Tag[];
}

export interface Converter {
  (value: Value, override?: SetRef | SetInfo | Options): string;
  readonly set: string | null;
  readonly example: string;
  readonly info: Readonly<SetInfo>;
  readonly options: Readonly<Options>;
  /** A new converter based on this one */
  with(set?: SetRef | SetInfo | Options, options?: Options): Converter;
}

export declare const defaults: Readonly<Required<Pick<Options, 'set' | 'mode' | 'missing' | 'precision' | 'fraction'>>>;

export declare function convert(value: Value, options?: Options): string;
export declare function convert(value: Value, set?: SetRef | SetInfo, options?: Options): string;

export declare function converter(options?: Options): Converter;
export declare function converter(set?: SetRef | SetInfo, options?: Options): Converter;

/** The id of the set an example belongs to, or null. */
export declare function identify(example: string): string | null;

export declare function sets(): SetInfo[];
export declare function sets(ref: SetRef): SetInfo;

export type ToneName = 'light' | 'medium-light' | 'medium' | 'medium-dark' | 'dark';

/** The emoji skin tone modifiers by name: { light: '🏻', 'medium-light': '🏼', medium: '🏽', 'medium-dark': '🏾', dark: '🏿' } */
export declare const tones: Readonly<Record<ToneName, string>>;

/** Compatibility facts and a rough rating for a set (the default set if omitted). */
export declare function compatibility(ref?: SetRef): Compatibility;

export interface SampleOptions extends Options {
  /** 'pangram' (default): a sentence using every symbol. 'sequence': a plain run of glyphs. */
  style?: 'pangram' | 'sequence';
}

/**
 * A ready-made demonstration of a set. One set gives one line; an array (for example
 * `sets()`) gives one labelled line per set.
 */
export declare const sample: {
  (options?: SampleOptions): string;
  (set?: SetRef | SetInfo | Array<SetRef | SetInfo>, options?: SampleOptions): string;
  /** The unconverted pangram */
  readonly text: string;
};

/**
 * Register a custom set under an id. Defining an id of your own again replaces that set.
 * Throws if the id is a built-in set, or if the id or an alias already names another set.
 */
export declare function define(id: string, definition: SetDefinition): SetInfo;

declare const emcojings: {
  convert: typeof convert;
  converter: typeof converter;
  identify: typeof identify;
  sets: typeof sets;
  compatibility: typeof compatibility;
  tones: typeof tones;
  sample: typeof sample;
  define: typeof define;
  defaults: typeof defaults;
};
export default emcojings;
