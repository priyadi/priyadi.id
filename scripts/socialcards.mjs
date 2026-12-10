#!/usr/bin/env node
/**
 * Draw the social card of a post from its front matter.
 *
 *     node scripts/socialcards.mjs POST_DIR [OUTPUT]
 *
 * The card is written next to the post as socialcard.png, which the post's
 * `image` should point to, or to OUTPUT, to try a design without touching the
 * post. `make socialcards` runs this for every post that has a `socialcard`
 * block and whose card is older than the post, its figure or this script.
 *
 * A post without the block is an error here, and `make` leaves it alone, so
 * it can keep a card made by hand.
 *
 * Every card has the masthead (the wordmark with the post's address after it),
 * the date, the headline and the hill of the site's logo. What fills the
 * right-hand side is up to the post:
 *
 *     socialcard:
 *       variant: pattern      # default: a halftone sunset, unique per post
 *
 *     socialcard:
 *       variant: stat
 *       value: 14,5%
 *       label: dari total emisi gas rumah kaca berasal dari peternakan
 *
 *     socialcard:
 *       variant: figure
 *       image: ./chart.png
 *       fit: contain          # default; `cover` fills a square, for photos
 *       position: left top    # which part survives the crop when `cover`
 *
 *     socialcard:
 *       variant: backdrop     # a photo behind the right of the card
 *       image: ./photo.jpeg
 *       position: right center  # which part survives the crop
 *
 * A backdrop fills the card from top to bottom and fades into the paper on
 * every side, so it has no edge: under the headline on the left, under the
 * masthead along the top and under the hill along the bottom. It suits a
 * dark photo with its subject to the right; a light one shows as a pale
 * patch however it fades.
 *
 * `title` and `description` in the block override those of the post, and
 * `description: false` leaves it out. `kicker` adds a label before the date.
 *
 * A post with a `style` block (src/lib/postStyle.ts) gets its card in that
 * style too: the dark colours, the horizon in place of the sunset, the
 * display face, case and gradient of the headline.
 * The title and description may use the inline markdown of
 * src/lib/inlineMarkdown.ts.
 *
 * An SVG figure is drawn by resvg, which ignores CSS variables: a chart that
 * takes its colours from `var(--…)` loses them, so use a PNG export of it.
 *
 * Fonts come from scripts/socialcard-fonts (see scripts/socialcard-fonts.py).
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Resvg} from '@resvg/resvg-js';
import {imageSize} from 'image-size';
import {load as parseYaml} from 'js-yaml';
import satori from 'satori';
import {parseInline} from '../src/lib/inlineMarkdown.ts';
import {inMode, OUTLINE_WIDTH, outlineShadow, postFont, POST_FONTS} from '../src/lib/postStyle.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONT_DIR = path.join(ROOT, 'scripts/socialcard-fonts');

const W = 1200;
const H = 630;
const MARGIN = 64;
const BAR = 10; // sunset strip along the top edge
const BODY_TOP = 132; // where the headline and the right-hand side start
const BODY_BOTTOM = 560;
const GAP = 48; // between the headline column and the right-hand side

// The dusk end of the site palette (dark mode in src/css/custom.css). A post
// with a `style` block replaces some of it: see applyStyle. One run draws one
// card, so these are simply reassigned.
let C = {
  paper: '#17121a',
  ink: '#efe9ea',
  soft: '#aba1ab',
  rule: '#382e3c',
  accent: '#ff9068',
  hill: '#3a2443',
};
let SUNSET = ['#f7994e', '#f3674a', '#d94a4c', '#93405c', '#4b3052'];
let SUNSET_AT = [0, 0.3, 0.58, 0.82, 1];
const sunsetCss = () =>
  `linear-gradient(90deg, ${SUNSET.map(
    (c, i) => `${c} ${SUNSET_AT[i] * 100}%`,
  ).join(', ')})`;

// How the headline is set.
let HEAD = {
  fontFamily: 'Newsreader',
  fontWeight: 600,
  letterSpacing: '-0.014em',
  textTransform: 'none',
  fill: null, // a gradient, top to bottom
  color: null, // a plain colour in place of the ink
  outline: null, // colour of a rim around the letters
};

const font = (file, name, weight, style = 'normal') => ({
  name,
  weight,
  style,
  data: fs.readFileSync(path.join(FONT_DIR, file)),
});
const FONTS = [
  font('Newsreader-Display-SemiBold.ttf', 'Newsreader', 600),
  font('Newsreader-Display-SemiBoldItalic.ttf', 'Newsreader', 600, 'italic'),
  font('Inter-Regular.ttf', 'Inter', 400),
  font('Inter-SemiBold.ttf', 'Inter', 600),
  font('Inter-Italic.ttf', 'Inter', 400, 'italic'),
  font('Inter-SemiBoldItalic.ttf', 'Inter', 600, 'italic'),
  font('JetBrainsMono-Medium.ttf', 'JetBrains Mono', 500),
  // Faces that a post's `style` can ask for.
  ...Object.values(POST_FONTS)
    .map(({card}) => card)
    .filter((card) => card?.file)
    .map((card) => font(card.file, card.family, card.weight)),
];

// resvg scans every system font unless told not to, which can take minutes.
// The card's own fonts are enough: satori turns its text into outlines, and
// the text of an SVG figure falls back to these.
const RESVG_FONTS = {
  loadSystemFonts: false,
  fontFiles: fs
    .readdirSync(FONT_DIR)
    .filter((name) => name.endsWith('.ttf'))
    .map((name) => path.join(FONT_DIR, name)),
  defaultFontFamily: 'Inter',
  sansSerifFamily: 'Inter',
  serifFamily: 'Newsreader',
  monospaceFamily: 'JetBrains Mono',
};

// --- Small helpers -----------------------------------------------------------

/** A satori node. Every box is a flex container, as satori requires. */
function box(style, ...children) {
  const kids = children.flat().filter((c) => c != null && c !== false);
  return {
    type: 'div',
    props: {
      style: {display: 'flex', ...style},
      children: kids.length === 1 ? kids[0] : kids,
    },
  };
}

function image(src, style) {
  return {type: 'img', props: {src, style}};
}

const svgUri = (svg) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

/** Seeded random numbers, so a post always gets the same sunset. */
function random(seed) {
  let a = 2166136261;
  for (const ch of seed) {
    a = Math.imul(a ^ ch.codePointAt(0), 16777619);
  }
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = (lo, hi, x) => {
  const t = clamp((x - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

/** a and b, two #rrggbb colours, mixed: t of b in a. */
function mix(a, b, t) {
  const channel = (o) => {
    const va = parseInt(a.slice(o, o + 2), 16);
    const vb = parseInt(b.slice(o, o + 2), 16);
    return Math.round(va + (vb - va) * t)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** The post's `style` (src/lib/postStyle.ts), in its dark mode. */
function applyStyle(style) {
  if (!style) return;
  const colour = (name) => {
    const value = inMode(style.colors?.[name], 'dark');
    if (value != null && !/^#[0-9a-f]{6}$/i.test(value)) {
      throw new Error(`style.colors.${name}: the card needs #rrggbb, not ${value}`);
    }
    return value;
  };
  const paper = colour('paper');
  const accent = colour('accent');
  C = {
    paper: paper ?? C.paper,
    ink: colour('ink') ?? C.ink,
    soft: colour('inkSoft') ?? C.soft,
    rule: colour('rule') ?? C.rule,
    accent: accent ?? C.accent,
    // The hill is the paper with a little of the accent in it.
    hill: paper || accent ? mix(paper ?? C.paper, accent ?? C.accent, 0.15) : C.hill,
  };
  if (style.horizon?.length >= 2) {
    SUNSET = style.horizon;
    SUNSET_AT = SUNSET.map((_, i) => i / (SUNSET.length - 1));
  }
  const display = postFont(style.fonts?.display);
  if (display?.card) {
    HEAD = {
      ...HEAD,
      fontFamily: display.card.family,
      fontWeight: display.card.weight,
      letterSpacing: `${display.tracking ?? -0.014}em`,
    };
  }
  const textCase = {upper: 'uppercase', lower: 'lowercase'}[style.headline?.case];
  if (textCase) HEAD.textTransform = textCase;
  const fill = inMode(style.headline?.gradient, 'dark');
  if (fill?.length >= 2) HEAD.fill = fill;
  HEAD.color = inMode(style.headline?.color, 'dark') ?? null;
  HEAD.outline = inMode(style.headline?.outline, 'dark') ?? null;
}

/** Colour at t (0 to 1) along the sunset gradient. */
function sunset(t) {
  const x = clamp(t);
  let i = SUNSET_AT.findIndex((stop) => stop >= x);
  i = Math.max(1, i);
  const f = (x - SUNSET_AT[i - 1]) / (SUNSET_AT[i] - SUNSET_AT[i - 1]);
  return mix(SUNSET[i - 1], SUNSET[i], f);
}

/**
 * Inline markdown (see src/lib/inlineMarkdown.ts) as a list of words, each
 * with the style of its marks and its trailing space, so that it can be cut
 * between any two words.
 */
function richWords(text) {
  const MARKS = {
    em: {fontStyle: 'italic'},
    strong: {fontWeight: 600},
    code: {fontFamily: 'JetBrains Mono', fontWeight: 500},
  };
  const words = [];
  const walk = (nodes, style) => {
    for (const node of nodes) {
      const inner = {...style, ...MARKS[node.type]};
      if (node.children) walk(node.children, inner);
      else {
        const value = node.type === 'code' ? node.value : typeset(node.value);
        for (const word of value.split(/(?<=\s)/)) words.push({text: word, style: inner});
      }
    }
  };
  walk(parseInline(text), {});
  return words;
}

/**
 * Words as satori spans, one span per run of the same style; text without
 * marks stays a plain string.
 */
function spans(words) {
  const runs = [];
  for (const {text, style} of words) {
    const last = runs.at(-1);
    if (last && JSON.stringify(last.style) === JSON.stringify(style)) last.text += text;
    else runs.push({text, style});
  }
  if (runs.length === 1 && Object.keys(runs[0].style).length === 0) {
    return runs[0].text;
  }
  return runs.map(({text, style}) => ({type: 'span', props: {style, children: text}}));
}

/**
 * Text in at most `lines` lines, ending in an ellipsis when it had to be cut.
 * satori's lineClamp only works on a single string, so text with marks is
 * cut by hand: the most words that still fit, found by bisection.
 */
async function clampText(words, style, width, lines) {
  if (words.every((word) => Object.keys(word.style).length === 0)) {
    return box({...style, lineClamp: lines}, words.map((word) => word.text).join(''));
  }
  const maxH = lines * style.fontSize * style.lineHeight + 1;
  const draw = (n) => {
    const cut = words.slice(0, n);
    if (n < words.length) {
      const last = cut.at(-1);
      cut[cut.length - 1] = {...last, text: `${last.text.trimEnd()}…`};
    }
    return box(style, spans(cut));
  };
  if ((await heightOf(draw(words.length), width)) <= maxH) return draw(words.length);
  let lo = 1;
  let hi = words.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if ((await heightOf(draw(mid), width)) <= maxH) lo = mid;
    else hi = mid - 1;
  }
  return draw(lo);
}

/** Typographic quotes, for titles written with straight ones. */
function typeset(text) {
  return text
    .replace(/"(\S[^"]*)"/g, '\u201c$1\u201d')
    .replace(/(^|[\s(])'(\S[^']*)'/g, '$1\u2018$2\u2019')
    .replace(/'/g, '\u2019');
}

/** Height that satori gives a node laid out at this width. */
async function heightOf(node, width) {
  const svg = await satori(node, {width, fonts: FONTS});
  return Number(svg.match(/<svg[^>]*\sheight="([\d.]+)"/)[1]);
}

// --- Artwork -----------------------------------------------------------------

/** The masthead wordmark, taken from the component that the site uses. */
function wordmark() {
  const tsx = fs.readFileSync(
    path.join(ROOT, 'src/theme/Navbar/Wordmark.tsx'),
    'utf8',
  );
  const viewBox = tsx.match(/viewBox="([^"]+)"/)[1];
  const paths = [...tsx.matchAll(/<path fill="[^"]+" d="([^"]+)"/g)];
  if (paths.length !== 2) {
    throw new Error('Wordmark.tsx no longer has the two paths expected here');
  }
  const [, minY, width, height] = viewBox.split(' ').map(Number);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">` +
    `<path fill="${C.ink}" d="${paths[0][1]}"/>` +
    `<path fill="${C.accent}" d="${paths[1][1]}"/></svg>`;
  // The glyphs sit on y = 0.
  return {uri: svgUri(svg), ratio: width / height, baseline: -minY / height};
}

/**
 * The hill of the logo along the bottom edge and, when `sun` is set, a
 * halftone sun going down behind it.
 */
function landscape(seed, {sun}) {
  const rnd = random(seed);
  const between = (lo, hi) => lo + (hi - lo) * rnd();
  const parts = [];

  if (sun) {
    const cx = between(900, 1020);
    const cy = between(395, 445); // low enough for the hill to cut it off
    const radius = between(122, 152);
    const glow = between(200, 250);
    const step = 21;
    for (let row = 0, y = BAR + step; y < H; row++, y += step * 0.866) {
      for (let x = (row % 2) * (step / 2) + 600; x < W + step; x += step) {
        const d = Math.hypot(x - cx, y - cy);
        // 1 inside the disc, fading to 0 across the glow around it.
        const light = d <= radius ? 1 : clamp(1 - (d - radius) / glow) ** 1.7;
        const r = step * 0.47 * light * smooth(690, 800, x);
        if (r < 0.6) continue;
        const colour =
          d <= radius
            ? sunset(0.02 + 0.5 * ((y - (cy - radius)) / (2 * radius)))
            : sunset(0.6 + 0.4 * ((d - radius) / glow));
        parts.push(
          `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${colour}"/>`,
        );
      }
    }
  }

  // The outline of the hill in static/img/priyadi.id.svg, as heights above
  // the bottom edge at x in 0 to 1280, nudged a little for each post.
  const tall = between(0.62, 0.78);
  const lift = () => between(-10, 10);
  const pt = (x, h) =>
    `${((x * W) / 1280).toFixed(1)} ${(H - h * tall + lift()).toFixed(1)}`;
  parts.push(
    `<path fill="${C.hill}" d="M${pt(0, 77.7)}` +
      `C${pt(180, 128.7)} ${pt(340, 140.7)} ${pt(500, 116.7)}` +
      `C${pt(650, 94.2)} ${pt(760, 98.7)} ${pt(900, 130.2)}` +
      `C${pt(1032, 160.2)} ${pt(1152, 164.7)} ${pt(1280, 139.2)}` +
      `V${H}H0Z"/>`,
  );

  return svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`,
  );
}

// --- Right-hand side ---------------------------------------------------------

const SIDE_H = BODY_BOTTOM - BODY_TOP;

async function statSide(card) {
  if (card.value == null) throw new Error('variant "stat" needs a `value`');
  const width = 388;
  const value = String(card.value);
  const number = (fontSize) =>
    box(
      {
        fontFamily: 'Newsreader',
        fontWeight: 600,
        fontSize,
        lineHeight: 1,
        letterSpacing: '-0.02em',
        wordBreak: 'break-all',
        backgroundImage: `linear-gradient(100deg, ${SUNSET[0]}, ${SUNSET[1]} 55%, ${SUNSET[2]})`,
        backgroundClip: 'text',
        color: 'transparent',
      },
      value,
    );
  // The largest size at which the number still fits on one line.
  let size = 200;
  while (size > 60 && (await heightOf(number(size), width)) > size * 1.5) {
    size -= 8;
  }
  return {
    width: width + 41,
    node: box(
      {
        width: width + 41,
        flexDirection: 'column',
        paddingLeft: 40,
        borderLeft: `1px solid ${C.rule}`,
      },
      number(size),
      card.label &&
        box(
          {
            marginTop: 18,
            fontFamily: 'Inter',
            fontSize: 27,
            lineHeight: 1.36,
            color: C.soft,
            textWrap: 'balance',
          },
          String(card.label),
        ),
    ),
  };
}

function figureSide(card, postDir) {
  if (!card.image) throw new Error('variant "figure" needs an `image`');
  const file = path.resolve(postDir, card.image);
  let data = fs.readFileSync(file);
  let mime = MIME[path.extname(file).toLowerCase()];
  if (!mime) throw new Error(`unsupported image type: ${card.image}`);
  // The figure goes on white, which a transparent one needs. It is flattened
  // here rather than given a white background on the card: under the rounded
  // corners, a background shows through as a light fringe.
  if (mime === 'image/svg+xml') {
    // Drawn here rather than embedded: resvg leaves out the text of an SVG
    // that sits inside another one.
    data = new Resvg(data, {
      fitTo: {mode: 'width', value: 1200},
      font: RESVG_FONTS,
      background: '#ffffff',
    })
      .render()
      .asPng();
  } else {
    const {width, height} = imageSize(data);
    const href = `data:${mime};base64,${data.toString('base64')}`;
    data = new Resvg(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
        `<image width="${width}" height="${height}" href="${href}"/></svg>`,
      {font: RESVG_FONTS, background: '#ffffff'},
    )
      .render()
      .asPng();
  }
  mime = 'image/png';
  const src = `data:${mime};base64,${data.toString('base64')}`;
  // No border: around a dark image, a hairline lighter than both it and the
  // card reads as a stray outline. The figure's own edge is enough.
  const frame = {borderRadius: 10};

  if ((card.fit ?? 'contain') === 'cover') {
    const side = SIDE_H;
    return {
      width: side,
      node: image(src, {
        ...frame,
        width: side,
        height: side,
        objectFit: 'cover',
        objectPosition: card.position ?? 'center',
      }),
    };
  }

  // Shown whole, as large as the space allows.
  const size = imageSize(data);
  const scale = Math.min(540 / size.width, SIDE_H / size.height);
  const width = Math.round(size.width * scale);
  const height = Math.round(size.height * scale);
  return {width, node: image(src, {...frame, width, height})};
}

/**
 * The backdrop variant: the image as tall as the card on its right, faded
 * into the paper on every side. Returns the layer and the width left for
 * the headline. Composed here, in resvg, because satori has no masks.
 */
function backdrop(card, postDir) {
  if (!card.image) throw new Error('variant "backdrop" needs an `image`');
  const file = path.resolve(postDir, card.image);
  const mime = MIME[path.extname(file).toLowerCase()];
  if (!mime || mime === 'image/svg+xml') {
    throw new Error(`a backdrop is a raster image: ${card.image}`);
  }
  const data = fs.readFileSync(file);
  const size = imageSize(data);

  // As tall as the card, at most three quarters of its width; a wider image
  // is cropped at `position`.
  const width = Math.min(Math.round((W * 3) / 4), Math.round((H * size.width) / size.height));
  const left = W - width;
  const [px = 'center', py = 'center'] = String(card.position ?? 'center').split(/\s+/);
  const align = (word) =>
    ({left: 'Min', top: 'Min', right: 'Max', bottom: 'Max'})[word] ?? 'Mid';
  // `position: top` alone means the vertical one.
  const [ax, ay] = ['top', 'bottom'].includes(px) ? ['center', px] : [px, py];
  const aspect = `x${align(ax)}Y${align(ay)} slice`;

  // A fade as gradient stops: smoothstep, so it has no visible start or end.
  const ramp = (from, to, flip) =>
    Array.from({length: 9}, (_, i) => {
      const t = i / 8;
      const a = flip ? 1 - smooth(0, 1, t) : smooth(0, 1, t);
      return `<stop offset="${(from + (to - from) * t).toFixed(4)}" stop-color="#fff" stop-opacity="${a.toFixed(3)}"/>`;
    }).join('');
  // Across: in over the left 55%, out over the last 4%. Down: in under the
  // masthead, out above the hill, which covers the rest.
  const across = ramp(0, 0.55) + ramp(0.96, 1, true);
  const down = ramp(BAR / H, 0.3) + ramp(0.72, 1, true);
  const href = `data:${mime};base64,${data.toString('base64')}`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}">` +
    '<defs>' +
    `<linearGradient id="x" x2="1" y2="0">${across}</linearGradient>` +
    `<linearGradient id="y" x2="0" y2="1">${down}</linearGradient>` +
    `<mask id="mx"><rect width="${width}" height="${H}" fill="url(#x)"/></mask>` +
    `<mask id="my"><rect width="${width}" height="${H}" fill="url(#y)"/></mask>` +
    '</defs>' +
    `<rect width="${width}" height="${H}" fill="${C.paper}"/>` +
    '<g mask="url(#mx)"><g mask="url(#my)">' +
    `<image width="${width}" height="${H}" preserveAspectRatio="${aspect}" href="${href}"/>` +
    '</g></g></svg>';
  const png = new Resvg(svg, {font: RESVG_FONTS}).render().asPng();

  return {
    // The headline may run into the faded part, not past its middle.
    columnW: left + Math.round(width * 0.3) - MARGIN,
    node: image(`data:image/png;base64,${png.toString('base64')}`, {
      position: 'absolute',
      left,
      top: 0,
      width,
      height: H,
    }),
  };
}

// --- The card ----------------------------------------------------------------

async function drawCard(post) {
  const card = post.card;
  const variant = card.variant ?? 'pattern';

  let side = null;
  let behind = null;
  if (variant === 'stat') side = await statSide(card);
  else if (variant === 'figure') side = figureSide(card, post.dir);
  else if (variant === 'backdrop') behind = backdrop(card, post.dir);
  else if (variant !== 'pattern') {
    throw new Error(`unknown variant "${variant}"`);
  }

  const columnW = side
    ? W - 2 * MARGIN - GAP - side.width
    : behind
      ? Math.min(640, behind.columnW)
      : 640;

  // Headline: the largest size that leaves it within its share of the column.
  const LINE = 1.08; // line height of the headline
  const title = spans(post.title);
  const headline = (fontSize) =>
    box(
      {
        // Spans in a flex box would each be laid out as a column.
        ...(Array.isArray(title) && {display: 'block'}),
        fontFamily: HEAD.fontFamily,
        fontWeight: HEAD.fontWeight,
        fontSize,
        lineHeight: LINE,
        letterSpacing: HEAD.letterSpacing,
        textTransform: HEAD.textTransform,
        textWrap: 'balance',
        color: HEAD.color ?? C.ink,
        // In pixels: em in a shadow is not certain to be read as such here.
        ...(HEAD.outline && {
          textShadow: outlineShadow(HEAD.outline, OUTLINE_WIDTH * fontSize, 'px'),
        }),
        ...(HEAD.fill && {
          backgroundImage: `linear-gradient(180deg, ${HEAD.fill.join(', ')})`,
          backgroundClip: 'text',
          color: 'transparent',
        }),
      },
      title,
    );
  // Large type gets three lines at most: four short lines of it look ragged.
  const sizes = [84, 76, 68, 62, 56, 50, 46, 42, 38];
  let size = sizes.at(-1);
  let headlineH = 0;
  for (const candidate of sizes) {
    headlineH = await heightOf(headline(candidate), columnW);
    size = candidate;
    const lines = Math.round(headlineH / (candidate * LINE));
    if (headlineH <= 300 && (lines <= 3 || candidate <= 56)) break;
  }

  // Description: as many lines as still fit above the hill, or none.
  let description = null;
  if (post.description) {
    const fontSize = 27;
    const lineHeight = 1.4;
    const marginTop = 22;
    const room = SIDE_H - headlineH - marginTop;
    const lines = Math.min(3, Math.floor(room / (fontSize * lineHeight)));
    if (lines >= 1) {
      const style = {
        fontFamily: 'Inter',
        fontSize,
        lineHeight,
        color: C.soft,
        display: 'block',
      };
      description = await clampText(post.description, style, columnW, lines);
      description.props.style.marginTop = marginTop;
    }
  }

  // Masthead: the wordmark, the post's path after it, so that a reader can
  // type in the address, and the date. The path is set smaller and lighter
  // than the wordmark, on its baseline, and shrinks to stay on one line.
  const mark = wordmark();
  const markH = 34;
  const INTER_BASELINE = 0.863; // from the top of a line of Inter, line-height 1
  const masthead = (pathSize) =>
    box(
      {width: W - 2 * MARGIN, alignItems: 'flex-start'},
      image(mark.uri, {
        width: Math.round(markH * mark.ratio),
        height: markH,
        flexShrink: 0,
      }),
      box(
        {
          display: 'block',
          flexShrink: 1,
          minWidth: 0,
          marginTop: markH * mark.baseline - pathSize * INTER_BASELINE,
          marginLeft: 5,
          marginRight: 40,
          fontFamily: 'Inter',
          fontWeight: 400,
          fontSize: pathSize,
          lineHeight: 1,
          wordBreak: 'break-all',
          color: C.soft,
        },
        `/${post.permalink}`,
      ),
      box(
        {
          flexShrink: 0,
          marginLeft: 'auto',
          height: markH,
          alignItems: 'center',
          fontFamily: 'JetBrains Mono',
          fontWeight: 500,
          fontSize: 19,
          letterSpacing: '0.09em',
          color: C.soft,
        },
        [card.kicker, post.date].filter(Boolean).join('  ·  ').toUpperCase(),
      ),
    );
  let pathSize;
  for (pathSize of [24, 22, 20, 18]) {
    if ((await heightOf(masthead(pathSize), W - 2 * MARGIN)) <= markH) break;
  }

  const tree = box(
    {
      width: W,
      height: H,
      position: 'relative',
      backgroundColor: C.paper,
      color: C.ink,
    },
    behind?.node,
    image(landscape(post.slug, {sun: variant === 'pattern'}), {
      position: 'absolute',
      left: 0,
      top: 0,
      width: W,
      height: H,
    }),
    box({
      position: 'absolute',
      left: 0,
      top: 0,
      width: W,
      height: BAR,
      backgroundImage: sunsetCss(),
    }),
    box(
      {position: 'absolute', left: MARGIN, top: 52, height: markH},
      masthead(pathSize),
    ),
    // Body
    box(
      {
        position: 'absolute',
        left: MARGIN,
        top: BODY_TOP,
        width: W - 2 * MARGIN,
        height: SIDE_H,
        justifyContent: 'space-between',
        alignItems: 'flex-start',
      },
      box(
        {width: columnW, flexDirection: 'column'},
        headline(size),
        description,
      ),
      side?.node,
    ),
  );

  const svg = await satori(tree, {width: W, height: H, fonts: FONTS});
  return new Resvg(svg, {fitTo: {mode: 'width', value: W}, font: RESVG_FONTS})
    .render()
    .asPng();
}

// --- Posts -------------------------------------------------------------------

const MONTHS = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function readPost(dir) {
  const file = ['index.mdx', 'index.md']
    .map((name) => path.join(dir, name))
    .find((candidate) => fs.existsSync(candidate));
  if (!file) return null;
  const match = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  const meta = (match && parseYaml(match[1])) || {};
  if (meta.socialcard == null) return null;
  const card = meta.socialcard === true ? {} : meta.socialcard;

  // blog/2026-05/26-some-slug
  const day = path.basename(dir);
  const month = path.basename(path.dirname(dir));
  const fromPath = `${month}-${day}`.match(/^(\d{4})-(\d{2})-(\d{2})-/);
  const date = meta.date
    ? new Date(meta.date)
    : fromPath && new Date(Date.UTC(+fromPath[1], fromPath[2] - 1, +fromPath[3]));

  // The address of the post, as src/plugins/undatedUrls.ts makes it: the
  // front matter `slug` or `permalink`, or else the folder name without its
  // date.
  const chosen = meta.slug ?? meta.permalink;
  const permalink = chosen
    ? String(chosen).replace(/^\/+|\/+$/g, '')
    : fromPath
      ? day.replace(/^\d{1,2}-?/, '')
      : `${month}/${day}`;

  const description =
    card.description === false ? null : card.description ?? meta.description;

  return {
    dir,
    style: meta.style,
    slug: `${month}-${day}`,
    permalink,
    title: richWords(String(card.title ?? meta.title ?? '')),
    description: description ? richWords(String(description)) : null,
    date: date ? MONTHS.format(date) : null,
    card,
  };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 1 || args.length > 2) {
    throw new Error('usage: node scripts/socialcards.mjs POST_DIR [OUTPUT]');
  }
  const dir = path.resolve(args[0]);
  const post = readPost(dir);
  if (!post) {
    throw new Error(
      `${path.relative(ROOT, dir)}: no post with a \`socialcard\` block`,
    );
  }

  let png;
  try {
    applyStyle(post.style);
    png = await drawCard(post);
  } catch (error) {
    error.message = `${path.relative(ROOT, post.dir)}: ${error.message}`;
    throw error;
  }
  const target = args[1]
    ? path.resolve(args[1])
    : path.join(post.dir, 'socialcard.png');
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, png);
  console.log(`${path.relative(ROOT, target)}  ${Math.round(png.length / 1024)} KB`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
