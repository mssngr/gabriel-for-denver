/**
 * The `_headers` rules each kind of build needs, above all the one that keeps
 * copies of the site out of search results.
 *
 * Netlify adds `X-Robots-Tag: noindex` to deploy previews and to *stale*
 * branch deploys, but not to the current deploy of a live branch. Since every
 * CMS save branch-deploys `content` (see AGENTS.md, "Deploys"), that URL is a
 * full copy of the site and would otherwise be indexable duplicate content.
 */

/** Netlify's own name for the live site; every other context is a copy of it. */
const PRODUCTION = 'production'

/**
 * `context` is Netlify's `CONTEXT` environment variable, absent off Netlify.
 * A local build gets no header at all — there is nothing to serve it, and
 * writing one would only show up as an unexplained diff in `dist`.
 */
export const shouldNoindex = (context: string | undefined): boolean =>
  Boolean(context) && context !== PRODUCTION

/** The build variables that say who is building the site, and for what. */
interface BuildVariables {
  /** Set by Netlify, to its deploy context. */
  CONTEXT?: string
  /** Set by Cloudflare, to `1`. */
  WORKERS_CI?: string
}

/** Keeps every page at the addresses out of search results. */
const noindexRule = (addresses: string) =>
  `${addresses}\n  X-Robots-Tag: noindex\n`

/**
 * Lets browsers keep the files whose names change with their content. The
 * Netlify adapter asks Netlify for this in a file that Cloudflare doesn't read.
 */
const longCacheRule =
  '/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n'

/**
 * The rules a build adds to its `_headers` file, if it needs any. Netlify makes
 * a deploy for each address, so its noindex rule covers the whole deploy.
 * Cloudflare serves one build at both the domain and its own workers.dev
 * address, so that rule names the workers.dev one.
 */
export const headerRules = ({
  CONTEXT,
  WORKERS_CI,
}: BuildVariables): string | undefined => {
  if (WORKERS_CI) {
    return (
      noindexRule('https://:name.gabriel-konkle.workers.dev/*') + longCacheRule
    )
  }
  return shouldNoindex(CONTEXT) ? noindexRule('/*') : undefined
}
