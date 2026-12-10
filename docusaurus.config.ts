import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import postCard from './src/remark/postCard';
import dropCap from './src/remark/dropCap';
import inlineMarkdownPlugin, {
  processBlogPosts,
} from './src/plugins/inlineMarkdown';
import undatedUrlsPlugin, {
  createRedirects,
  undateBlogPosts,
} from './src/plugins/undatedUrls';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

// Drops footnote definitions from a post's Markdown: a `[^label]:` line and
// the blank or indented lines that continue it. Used for the reading time,
// so a post's list of sources doesn't count as reading.
function stripFootnotes(markdown: string): string {
  let inFootnote = false;
  return markdown
    .split('\n')
    .filter((line) => {
      if (/^\[\^[^\]]+\]:/.test(line)) {
        inFootnote = true;
      } else if (inFootnote && line.trim() !== '' && !/^[ \t]/.test(line)) {
        inFootnote = false;
      }
      return !inFootnote;
    })
    .join('\n');
}

const config: Config = {
  title: 'priyadi.id',
  // Shown at the top of the front page. May use *emphasis*, **strong** and
  // `code`.
  // FILLER (draft): rewrite in your own words before publishing. Drawn only
  // from PRODUCT.md: who writes, on what, and what sets the posts apart.
  tagline:
    'Tulisan Priyadi Iman Nurcahyo, narablog dari tahun 2000-an. Kembali menulis di tahun 2025 dengan format baru. Berprofesi di bidang teknologi informasi. Gemar menulis untuk meluruskan hoax, hasutan, dan misinformasi. Merasa bahwa science communication adalah sebuah tantangan. Dosa terbesarnya adalah jejak karbon tinggi akibat penggunaan AI.',
  favicon: 'img/favicon.ico',

  // Set the production url of your site here
  url: 'https://priyadi.id',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: '/',
  trailingSlash: true,

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'priyadi', // Usually your GitHub org/user name.
  projectName: 'priyadi.id', // Usually your repo name.

  onBrokenLinks: 'throw',
  // Posts share the root with the site's pages (see src/plugins/undatedUrls).
  onDuplicateRoutes: 'throw',

  // Opt in to the Docusaurus v4 defaults now: Rspack/SWC/Lightning CSS builds
  // (needs @docusaurus/faster), CSS cascade layers (Infima sits in a layer, so
  // our unlayered CSS wins), namespaced localStorage keys, and no legacy
  // postBuild({head}).
  future: {
    v4: true,
    faster: true,
  },

  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
    // v4 turns MDX 1 syntax off. Posts here and on the draft/* branches still
    // use `<!-- truncate -->` and other HTML comments, `{#id}` heading IDs and
    // `:::note Title` admonitions, so keep it on until they are migrated.
    mdx1Compat: {
      comments: true,
      admonitions: true,
      headingIds: true,
    },
    // What screen readers hear around the footnotes, in Indonesian.
    remarkRehypeOptions: {
      footnoteLabel: 'Catatan kaki',
      footnoteBackLabel: 'Kembali ke teks',
    },
  },

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'id',
    locales: ['id'],
  },

  presets: [
    [
      'classic',
      {
        docs: false,
        blog: {
          routeBasePath: '/',
          // Title of the later pages of the list and of the feeds; the
          // description is also what a shared link to the front page shows.
          blogTitle: 'Semua tulisan',
          blogDescription:
            'Esai berbahasa Indonesia tentang politik, lingkungan, agama, sejarah, bahasa, teknologi informasi, energi, dan keuangan, dengan data dan sumbernya.',
          showReadingTime: true,
          // Count the article only: footnote definitions (a `[^label]:` line
          // and its indented continuation lines) are sources, not reading.
          readingTime: ({content, defaultReadingTime, ...rest}) =>
            defaultReadingTime({...rest, content: stripFootnotes(content)}),
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          editUrl:
            'https://github.com/priyadi/priyadi.id/edit/main/',
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
          // The front page lays out 1 lead + 2 side stories + 3 cards, then
          // lists the rest in two columns: keep the rest an even number.
          postsPerPage: 14,
          blogSidebarCount: 0,
          beforeDefaultRemarkPlugins: [postCard, dropCap],
          // Strips inline markdown from titles and descriptions in metadata
          // (see src/plugins/inlineMarkdown.ts) and drops the date from the
          // permalinks (see src/plugins/undatedUrls.ts).
          processBlogPosts: async ({blogPosts}) =>
            undateBlogPosts(await processBlogPosts({blogPosts})),
        },
        theme: {
          customCss: [
            require.resolve('@fontsource-variable/newsreader/opsz.css'),
            require.resolve('@fontsource-variable/newsreader/opsz-italic.css'),
            require.resolve('@fontsource-variable/inter/wght.css'),
            require.resolve('@fontsource-variable/inter/wght-italic.css'),
            require.resolve('@fontsource-variable/jetbrains-mono/wght.css'),
            './src/css/custom.css',
            './src/css/print.css',
          ],
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/priyadi.id.png',
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: true,
    },
    // The masthead and footer are custom components: see src/theme/Navbar
    // and src/theme/Footer.
    navbar: {
      title: 'priyadi.id',
      logo: {
        alt: 'priyadi.id',
        src: 'img/logo.svg',
      },
      items: [],
    },
    footer: {
      copyright: `Copyright © ${new Date().getFullYear()} Priyadi Iman Nurcahyo`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,

  clientModules: [
    require.resolve('./src/clientModules/instantPageScroll.ts'),
    require.resolve('./src/clientModules/printMode.ts'),
  ],

  plugins: [
    require.resolve('docusaurus-lunr-search'),
    inlineMarkdownPlugin,
    undatedUrlsPlugin,
    // A redirect page at the old, dated address of each post.
    ['@docusaurus/plugin-client-redirects', {createRedirects}],
  ],
};

export default config;
