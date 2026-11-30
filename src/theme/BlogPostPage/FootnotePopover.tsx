import React, {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import styles from './FootnotePopover.module.css';

/** Room kept between the mark and the note, and the note and the window. */
const GAP = 8;

type Note = {
  /** The footnote mark in the text. */
  anchor: HTMLAnchorElement;
  /** The note's entry in the list at the end of the post. */
  item: HTMLElement;
};

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The note's text, without the link back to the mark or any ids. */
function noteContent(item: HTMLElement): Node[] {
  const copy = item.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[data-footnote-backref]').forEach((el) => el.remove());
  copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  return Array.from(copy.childNodes);
}

/**
 * Footnotes open beside their mark instead of sending the reader to the end
 * of the post. The list at the end stays in the page and is hidden on
 * screen once this has taken over; printed, the post keeps it and the marks
 * point to it as before. Without JavaScript the marks are plain links.
 */
export default function FootnotePopover({
  container,
}: {
  /** The post body, which holds the marks and the list. */
  container: RefObject<HTMLElement | null>;
}): ReactNode {
  const [note, setNote] = useState<Note | null>(null);
  // Closed, and on its way out: kept on screen until its exit has played.
  const [leaving, setLeaving] = useState(false);
  const popover = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // For the click handler, which outlives any one render.
  const state = useRef({note, leaving});
  state.current = {note, leaving};

  const close = useCallback(() => {
    // Without motion there is no exit to wait for.
    if (reducedMotion()) {
      setNote(null);
    } else {
      setLeaving(true);
    }
  }, []);

  // Marks open their note; the list at the end leaves the screen.
  useEffect(() => {
    const root = container.current;
    if (!root) {
      return undefined;
    }
    root.setAttribute('data-footnote-popups', '');

    const onClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element).closest<HTMLAnchorElement>(
        'a[data-footnote-ref]',
      );
      const id = anchor?.hash && decodeURIComponent(anchor.hash.slice(1));
      const item = id ? document.getElementById(id) : null;
      if (!anchor || !item || !root.contains(item)) {
        return;
      }
      event.preventDefault();
      const current = state.current;
      if (current.note?.anchor === anchor && !current.leaving) {
        close();
      } else {
        setNote({anchor, item});
        setLeaving(false);
      }
    };

    root.addEventListener('click', onClick);
    return () => {
      root.removeEventListener('click', onClick);
      root.removeAttribute('data-footnote-popups');
    };
  }, [container, close]);

  // Fills the note, places it by its mark, and keeps it there.
  useLayoutEffect(() => {
    const el = popover.current;
    if (!note || !el || !body.current) {
      return undefined;
    }
    const {anchor, item} = note;
    body.current.replaceChildren(...noteContent(item));

    const place = () => {
      const mark = anchor.getBoundingClientRect();
      // Layout sizes: the opening animation scales the note.
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      const viewWidth = document.documentElement.clientWidth;
      const viewHeight = window.innerHeight;

      // Below the mark, unless it only fits above.
      const below = viewHeight - mark.bottom - GAP;
      const above = mark.top - GAP;
      const side = below < height + GAP && above > below ? 'above' : 'below';
      const top = side === 'above' ? mark.top - GAP - height : mark.bottom + GAP;
      // Centred on the mark, inside the window.
      const left = Math.max(
        Math.min(
          Math.max(mark.left + mark.width / 2 - width / 2, GAP * 2),
          viewWidth - width - GAP * 2,
        ),
        GAP,
      );
      // It grows out of the mark and shrinks back into it.
      el.dataset.side = side;
      el.style.transformOrigin = `${mark.left + mark.width / 2 - left}px ${
        side === 'above' ? '100%' : '0'
      }`;
      // From the viewport to whatever the note is positioned in.
      const origin = el.offsetParent?.getBoundingClientRect() ?? {
        top: -window.scrollY,
        left: -window.scrollX,
      };
      el.style.top = `${top - origin.top}px`;
      el.style.left = `${left - origin.left}px`;
    };

    place();
    el.focus({preventScroll: true});
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [note]);

  // The mark says whether its note is open.
  useEffect(() => {
    if (!note || leaving) {
      return undefined;
    }
    note.anchor.setAttribute('aria-expanded', 'true');
    return () => note.anchor.removeAttribute('aria-expanded');
  }, [note, leaving]);

  // Closes on Escape, and on a click or focus elsewhere.
  useEffect(() => {
    if (!note || leaving) {
      return undefined;
    }
    const outside = (target: EventTarget | null) =>
      target instanceof Node &&
      !popover.current?.contains(target) &&
      !note.anchor.contains(target);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        note.anchor.focus({preventScroll: true});
        close();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (outside(event.target)) {
        close();
      }
    };
    const onFocus = (event: FocusEvent) => {
      if (outside(event.target)) {
        close();
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('focusin', onFocus);
    };
  }, [note, leaving, close]);

  if (!note) {
    return null;
  }

  const number = note.anchor.textContent?.trim();

  return (
    <div
      // A different note is a new element, which plays its opening again.
      key={note.item.id}
      ref={popover}
      className={clsx(styles.popover, leaving && styles.leaving)}
      role="dialog"
      aria-label={`Catatan kaki ${number}`}
      tabIndex={-1}
      inert={leaving || undefined}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) {
          setNote(null);
          setLeaving(false);
        }
      }}>
      <span className={styles.number} aria-hidden="true">
        {number}
      </span>
      <div ref={body} className={styles.body} />
    </div>
  );
}
