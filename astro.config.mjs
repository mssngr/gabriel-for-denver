// @ts-check
import { appendFile } from 'node:fs/promises'
import netlify from '@astrojs/netlify'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, fontProviders } from 'astro/config'
import { noindexHeaders } from './src/lib/deploy-context'
import { DONATIONS_OPEN, donationRedirects } from './src/lib/donations'
import { issueRedirects } from './src/lib/redirects'
import { includeInSitemap, readDraftGuideSlugs } from './src/lib/sitemap'

// Read once at config time: `astro:content` isn't available here, and the
// filter below runs per page.
const draftGuideSlugs = readDraftGuideSlugs()

// Keeps copies of the site, such as the `content` branch deploy, out of search
// results; `noindexHeaders` carries the reasoning and the cases.
const noindexNonProduction = () => ({
  name: 'noindex-non-production',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const headers = noindexHeaders(process.env)
      if (!headers) return
      await appendFile(new URL('_headers', dir), headers)
      logger.info(`noindex _headers rule added for ${headers.split('\n')[0]}`)
    },
  },
})

// https://astro.build/config
export default defineConfig({
  site: 'https://gabrielfordenver.com',
  integrations: [
    sitemap({ filter: page => includeInSitemap(page, draftGuideSlugs) }),
    noindexNonProduction(),
  ],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      // Vite's defaults plus .astro, so a folder with an index.astro can be
      // imported by its bare path (e.g. `components/donation-form`)
      extensions: [
        '.mjs',
        '.js',
        '.mts',
        '.ts',
        '.jsx',
        '.tsx',
        '.json',
        '.astro',
      ],
    },
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'League Spartan',
      cssVariable: '--font-league-spartan',
      weights: ['300', '400', '500', '600', '700'],
    },
    {
      provider: fontProviders.google(),
      name: 'Edu SA Hand',
      cssVariable: '--font-edu-sa-hand',
    },
  ],
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'en',
  },
  redirects: {
    // The platform replaced /issues. These take priority over the pages that
    // still build from src/pages/issues/, which PR 4 removes.
    ...issueRedirects(),
    // Empty while donations are open; the switch is in src/lib/donations.ts.
    ...donationRedirects(DONATIONS_OPEN),
    '/get-involved/donate': '/donate',
    '/get-involved/donate/thank-you': '/donate/thank-you',
    '/es/get-involved/donate': '/es/donate',
    '/es/get-involved/donate/thank-you': '/es/donate/thank-you',
  },
  adapter: netlify({
    // Netlify resizes photos when a page asks for them. Cloudflare has no such
    // service here, so its builds make every size up front.
    imageCDN: !process.env.WORKERS_CI,
    // The site defines no edge functions, so there is nothing to emulate, and
    // the emulator shells out to a Deno that has to accept `--allow-scripts`.
    // On a machine whose Deno doesn't, `astro dev` dies with an unhandled
    // rejection. Dev-only: production builds are unaffected. The type requires
    // all three keys; the other two restate the adapter's defaults.
    devFeatures: {
      images: true,
      environmentVariables: false,
      edgeFunctions: false,
    },
  }),
})
