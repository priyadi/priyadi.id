import React, {useState} from 'react';
import styles from './styles.module.css';

/**
 * Back to the top of the page, and keyboard focus to the title. Focus goes
 * first: moving it during a smooth scroll stops the scroll.
 */
function keAtas(event: React.MouseEvent<HTMLButtonElement>): void {
  const title = event.currentTarget
    .closest('article')
    ?.querySelector<HTMLElement>('h1');
  if (title) {
    title.tabIndex = -1;
    title.focus({preventScroll: true});
  }
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top: 0, behavior: smooth ? 'smooth' : 'auto'});
}

/**
 * A toggle that hides the post's footnote markers and its "Catatan kaki"
 * section until the reader asks for them, and a button back to the top of
 * the article to read it again. The hiding is pure CSS keyed on the toggle's
 * aria-pressed (see styles.module.css), so the server-rendered page is
 * already hidden and nothing flashes before hydration.
 */
export default function TampilkanReferensi(): React.JSX.Element {
  const [shown, setShown] = useState(false);
  return (
    <div className={styles.baris}>
      <button
        type="button"
        className={styles.tombol}
        aria-pressed={shown}
        onClick={() => setShown((s) => !s)}>
        {shown ? 'Sembunyikan taut referensi' : 'Tampilkan taut referensi'}
      </button>
      <button type="button" className={styles.tombolAtas} onClick={keAtas}>
        Kembali ke atas ↑
      </button>
    </div>
  );
}
