/**
 * Remark plugin: marks the paragraph that opens a post with the class
 * `drop-cap`, which src/css/custom.css sets with a three-line initial.
 *
 * The paragraph is the first one at the top level that has text: one that
 * holds nothing but an image is a picture, not the opening, and is passed
 * over. It gets no initial when
 *
 * - it does not begin with a letter or a digit, after an opening quote or
 *   bracket: an initial `#` from inline code, or a footnote mark, looks like
 *   a mistake, not a choice
 * - it is too short to run beside a three-line initial; the initial would
 *   hang below it and push the next block away
 */

type Node = {
  type: string;
  value?: string;
  children?: Node[];
  data?: {hProperties?: Record<string, unknown>};
  [key: string]: unknown;
};

// About three lines of the reading column on a phone, the height of the
// initial.
const MIN_LENGTH = 120;

// What the initial can be: a letter or digit, with an opening quote or
// bracket before it, which ::first-letter takes along.
const OPENING = /^["'“‘«(\[]?[\p{L}\p{N}]/u;

function text(node: Node): string {
  if (node.type === 'text') {
    return node.value ?? '';
  }
  if (node.type === 'inlineCode') {
    return node.value ?? '';
  }
  return (node.children ?? []).map(text).join('');
}

/** The first text the paragraph shows, or undefined if it opens otherwise. */
function leadingText(node: Node): string | undefined {
  for (const child of node.children ?? []) {
    if (child.type === 'text') {
      if (/^\s*$/.test(child.value ?? '')) {
        continue;
      }
      return (child.value ?? '').trimStart();
    }
    if (['emphasis', 'strong', 'link', 'delete'].includes(child.type)) {
      return leadingText(child);
    }
    return undefined;
  }
  return undefined;
}

const hasText = (node: Node) => text(node).trim() !== '';

export default function dropCap() {
  return (tree: Node) => {
    const paragraph = (tree.children ?? []).find(
      (node) => node.type === 'paragraph' && hasText(node),
    );
    if (!paragraph) {
      return;
    }
    const opening = leadingText(paragraph);
    if (
      opening === undefined ||
      !OPENING.test(opening) ||
      text(paragraph).trim().length < MIN_LENGTH
    ) {
      return;
    }
    const data = (paragraph.data ??= {});
    const properties = (data.hProperties ??= {});
    const className = properties.className;
    properties.className = [
      ...(Array.isArray(className) ? className : className ? [className] : []),
      'drop-cap',
    ];
  };
}
