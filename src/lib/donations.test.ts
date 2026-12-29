import { describe, expect, it } from 'vitest'
import { donationRedirects } from './donations'

describe('donationRedirects', () => {
  it('sends the donate page to the closed notice in each language', () => {
    const redirects = donationRedirects(false)
    expect(redirects['/donate'].destination).toBe('/donations-closed')
    expect(redirects['/es/donate'].destination).toBe('/es/donations-closed')
  })

  // Browsers remember a 301 indefinitely, so a visitor who saw one would keep
  // landing on the notice even after donations reopened.
  it('uses a temporary redirect so reopening takes effect for everyone', () => {
    for (const { status } of Object.values(donationRedirects(false))) {
      expect(status).toBe(302)
    }
  })

  // A payment confirmed just before closing still returns here, and that
  // donor needs their receipt page rather than a notice.
  it('leaves the thank-you pages alone', () => {
    const sources = Object.keys(donationRedirects(false))
    expect(sources.filter(path => path.includes('thank-you'))).toEqual([])
  })

  it('redirects nothing while donations are open', () => {
    expect(donationRedirects(true)).toEqual({})
  })
})
