/**
 * A page prints in light mode, whatever the mode on screen: ink on white
 * paper. Switching the `data-theme` attribute, rather than restating the
 * light palette in print CSS, brings along everything keyed to the mode: a
 * post's own light colours (src/lib/postStyle.ts), the colours of charts and
 * tools, and images marked #gh-light-mode-only.
 *
 * Only the attribute changes, not the reader's choice of mode, and it is put
 * back once the print dialog closes. The print styles are in
 * src/css/print.css.
 */
import type {ClientModule} from '@docusaurus/types';

let screenTheme: string | null = null;

function beforePrint() {
  const root = document.documentElement;
  // A second beforeprint before the afterprint of the first must not take
  // the print mode for the screen's.
  if (screenTheme !== null) {
    return;
  }
  screenTheme = root.getAttribute('data-theme');
  if (screenTheme !== 'light') {
    root.setAttribute('data-theme', 'light');
  }
}

function afterPrint() {
  const root = document.documentElement;
  // Leave alone a change of mode made meanwhile (the system's, say).
  if (screenTheme && root.getAttribute('data-theme') === 'light') {
    root.setAttribute('data-theme', screenTheme);
  }
  screenTheme = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', afterPrint);
}

const clientModule: ClientModule = {};

export default clientModule;
