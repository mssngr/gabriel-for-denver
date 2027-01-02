import { describe, expect, it } from 'vitest'
import { headerRules, shouldNoindex } from './deploy-context'

describe('shouldNoindex', () => {
  it('keeps production indexable', () => {
    // The consequence of getting this one backwards is the whole campaign site
    // falling out of search results, so it is worth asserting directly.
    expect(shouldNoindex('production')).toBe(false)
  })

  it('hides a branch deploy', () => {
    // `content` is branch-deployed on every CMS save; without this it competes
    // with the real site as duplicate content.
    expect(shouldNoindex('branch-deploy')).toBe(true)
  })

  it('hides a deploy preview', () => {
    expect(shouldNoindex('deploy-preview')).toBe(true)
  })

  it('hides Netlify’s local dev context', () => {
    expect(shouldNoindex('dev')).toBe(true)
  })

  it('leaves a local build alone when CONTEXT is unset', () => {
    // Off Netlify there is nothing to serve the header, and writing one would
    // only show up as an unexplained diff in `dist`.
    expect(shouldNoindex(undefined)).toBe(false)
  })

  it('leaves a local build alone when CONTEXT is empty', () => {
    // Netlify sets the variable to an empty string in some contexts, which is
    // absence rather than a context named "".
    expect(shouldNoindex('')).toBe(false)
  })
})

describe('headerRules', () => {
  it('hides the whole of a Netlify deploy that is not the live site', () => {
    expect(headerRules({ CONTEXT: 'branch-deploy' })).toBe(
      '/*\n  X-Robots-Tag: noindex\n',
    )
  })

  it('writes nothing for the live site or a local build', () => {
    expect(headerRules({ CONTEXT: 'production' })).toBeUndefined()
    expect(headerRules({})).toBeUndefined()
  })

  it('hides only the workers.dev address of a Cloudflare build', () => {
    // The same files are served at the domain, so a rule for every address
    // would take the whole site out of search results.
    const rules = headerRules({ WORKERS_CI: '1' })
    expect(rules).toContain(
      'https://:name.gabriel-konkle.workers.dev/*\n  X-Robots-Tag: noindex\n',
    )
    expect(rules?.match(/noindex/g)).toHaveLength(1)
  })

  it('lets browsers keep the files a Cloudflare build names by content', () => {
    // On Netlify the adapter asks for this, in a file only Netlify reads.
    expect(headerRules({ WORKERS_CI: '1' })).toContain(
      '/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n',
    )
  })
})
