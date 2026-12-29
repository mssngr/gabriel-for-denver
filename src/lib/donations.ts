/**
 * Whether the campaign is taking donations. This one line is the switch: set
 * it to `true` and the donate pages, the form and its payment endpoint all
 * come back.
 *
 * While it is `false`, `astro.config.mjs` redirects the donate pages to the
 * closed notice, and `/api/donate/intent` refuses to start a payment.
 */
export const DONATIONS_OPEN: boolean = false

type TemporaryRedirect = { status: 302; destination: string }

/**
 * The redirects that stand in for the donate pages while donations are
 * closed. Like `issueRedirects`, they win over the pages that still build at
 * the same paths, so those pages can stay in the repo untouched.
 */
export function donationRedirects(
  donationsOpen: boolean,
): Record<string, TemporaryRedirect> {
  if (donationsOpen) return {}
  return {
    '/donate': { status: 302, destination: '/donations-closed' },
    '/es/donate': { status: 302, destination: '/es/donations-closed' },
  }
}
