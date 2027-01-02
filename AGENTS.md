## Commands

Always `bun run <script>`, never `bun <script>`. `bun test` and `bun build` are
Bun's own built-in test runner and bundler; they shadow the package scripts of
the same name and silently do something else. `bun test` in particular reports
failures in tests that pass under Vitest, which is a confusing way to lose
twenty minutes.

| Command | Action |
| :------ | :----- |
| `bun run test` | Run the suite once |
| `bun run build` | Astro build — run it before opening a PR; it catches content-schema errors nothing else does |
| `bun run lint` | Biome. Currently exits non-zero on pre-existing SVG accessibility errors — check your own files are clean rather than the exit code |
| `bun run format` | Biome, plus Prettier for `.astro`. Scope it to the files you touched; running it bare reformats the repo |

There is no working `preview`: the script exists but the Netlify adapter refuses
the command.

## CI

`.github/workflows/test.yml` runs `bun run test`, then `bun run build`, on every
PR into `main`. Its job is named **test**, and that is a **required status check on
`main`**. That name is load-bearing, and it fails *closed*: rename the job
without updating the ruleset and nothing can merge, because the check it waits for
never reports.

So `main` doesn't accept a direct push. Every change goes through a PR, one to the
content included.

## Development

`astro` isn't on `PATH`, so run it through Bun. When starting the dev server, use background mode:

```
bunx astro dev --background
```

Manage the background server with `bunx astro dev stop`, `bunx astro dev status`, and `bunx astro dev logs`.

## Tests

Vitest, `src/**/*.test.ts`, node environment. **There is no way to test an
`.astro` component**, so logic that needs coverage gets extracted into a plain
`src/lib/*.ts` module first and the component stays a thin template. A module
that imports `astro:content` cannot be unit tested at all — that virtual module
doesn't resolve outside the Astro build, which is why `src/lib/events.ts` has no
tests. Keep pure logic in files free of that import and let the pages do the
loading.

Match the existing style rather than inventing one — read `src/lib/fees.test.ts`
and `src/lib/instagram.test.ts` first:

- Flat `describe` blocks, never nested. Name them for the function under test,
  or for the behaviour when a group spans several.
- `it` titles are lowercase third-person sentences naming a concrete outcome —
  `it('grosses up a $50 contribution to $51.81')`. Never "should".
- Comment *why* a case matters, especially boundaries and regressions. Test
  every limit on both sides of the line.
- Build test data with a plain function taking `Partial<T>` overrides. Prefer
  dependency injection over `vi.mock` where the source allows it.

## Content

Most of what the pages say is in `src/content/`, one YAML file per entry. The rest
is in the code: the ballot's fixed wording in `src/lib/ballot-copy.ts` and
`src/lib/ballot-steps.ts`, and short strings in the components, the pages, and
elsewhere in `src/lib/`. To change any of it, edit the file, in both languages, and
open a PR. Merging it publishes it.

The site had an editor at `/admin` until January 2027, which was retired with the
campaign over. Its notes on what each field is for are in the history:
`git show f4196a6:public/admin/config.yml`. It also rejected some bad values that
nothing checks now, such as a source link that isn't a web address.

- **Prefer permissive Zod schemas** in `src/content.config.ts` and what it imports.
  One entry they reject stops the whole site from building, so reserve them for
  what would break a page.
- Content is YAML with markdown inside string fields, parsed at render with
  `marked.parse()`. `slug` is always an explicit field, not derived from the
  filename.

## Spanish

Every translatable field is duplicated with an `_es` suffix in the same file.
There is no dictionary and no locale routing; `src/pages/es/` is a hand-written
mirror. Components that differ only in hardcoded strings ship as an
`index.astro`/`es.astro` pair.

That duplication has already caused real drift — the Spanish issue page is
missing its analytics entirely, and its index anchor is `#retos` while every
back-link points at `#what-will-i-tackle`. **For new components, take a `lang`
prop instead of writing a second file.** When you do touch an existing pair,
change both halves.

Analytics follow one shape: `window.posthog?.capture()`, always optional-chained,
always in an `is:inline` script, snake_case event and property names, and a
matching entry added to `.posthog-events.json`. That file is hand-maintained and
its `file` paths are already stale in places; don't trust them as a map.

(`src/components/platform/sheet-behavior.astro` is a deliberate exception to
the `is:inline` rule: it needs to import from `src/lib/sheet.ts` so that logic
is covered by unit tests, which an inline script can't do.
`src/components/ballot/ballot-behavior.astro` is the same exception, for the
same reason: it imports the ballot guide's phase logic from
`src/lib/ballot-calendar.ts`.)

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Deploys

Cloudflare hosts the site and builds it from `main`; see "Hosting" below. So a
merge publishes the site, in a few minutes.

Content is validated by Zod schemas in `src/content.config.ts`. A single entry that
fails validation fails the *whole build*, not just its own page. The **test** check
catches that on the PR. A build that fails only on Cloudflare shows as a failed
check on the commit, and the site stays as it was.

Netlify hosted the site until January 2, 2027. Its copy stays until mid-January as
the way back, and each merge still updates it, for **15 credits**. Two things go
with it: a PR's preview there, and the **Deploy failed** email. The `content` branch
is left from the retired editor. Nothing publishes it or keeps it up to date.

### Hosting

Cloudflare builds https://gabrielfordenver.com from `main`. The same build also
answers at https://gabriel-for-denver.gabriel-konkle.workers.dev. `wrangler.jsonc`
says what Cloudflare serves, which is only the built files. The build variables,
and the domain's route and DNS, are set in Cloudflare. The Instagram photos need
the variable `FEEDFRAMER_API_KEY`, and change only when the site is built.
Cloudflare sets `WORKERS_CI` on its builds, and three things in
`astro.config.mjs` go by it:

- Every photo size is made during the build, because Netlify's resizing service
  isn't there.
- The workers.dev address is kept out of search results. The domain isn't.
- Browsers may keep the files in `/_astro/`. On Netlify, the adapter asks for
  that.

Taking donations again needs code there first: `/api/donate/intent` runs on
Netlify only, so on Cloudflare the form would come back without a payment
endpoint to answer it.
