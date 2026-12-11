# Design

## Context

This repository has held only services so far: `telemetry/`, deployed to Neon, with CI that
tests it on every pull request. The site is the first thing here that is neither a service nor
deployed to Neon, and more folders are expected to follow, so the site must build and deploy on
its own without touching anything else. The desktop app's look is set by `DESIGN.md` in
`mini-me-v2`; the site starts from a reference design and borrows the app's typography and
avatars.

## Goals / Non-Goals

**Goals:**
- A site that needs no server of its own: static files, with the only live data fetched by the
  visitor's browser.
- A deploy that runs only for the site, only from reviewed code, and can be re-run by hand.

**Non-Goals:**
- Sharing code with `mini-me-v2`. The avatar parts and the wordmark are copied, not imported.
- Following `DESIGN.md` everywhere: the site is a marketing page, not the app.

## Decisions

**Vite, React and Tailwind CSS v4 in `web/`, with its own `package.json`.** The site has nothing
to share with `telemetry/` and must not change how it builds. No shadcn/ui: a page with two kinds
of button and one dropdown does not need it.

**Releases are looked up in the browser, not at build time.** A build-time lookup goes stale until
the next deploy, and would need a deploy triggered from `mini-me-v2`'s releases. Asking at page
load shows each release as soon as it is published. The cost is GitHub's unauthenticated limit
of 60 requests an hour per address, handled below.

**One request, kept for an hour.** `GET /releases?per_page=30` returns both the latest stable
release and the newest Canary build; `GET /releases/latest`, which skips pre-releases, is asked
only when all 30 are Canary builds. The answer is kept in `localStorage` for an hour and used
past that whenever GitHub refuses. Without it, an office behind one address would exhaust the
limit after about 30 page loads. A proxy or serverless cache would also solve this, but adds a
service, a cost and a credential.

**A build is recognised by the end of its file name.** `mini-me-v2` names files
`Mini-Me_<version>_<suffix>` and `Mini-Me.Canary_<version>_<suffix>`, so matching on
`_aarch64.dmg`, `_x64-setup.exe`, `_amd64.AppImage` and `_amd64.deb` works for both channels and
never picks the updater's `.sig` or `.app.tar.gz` files.

**The visitor's system is read from the browser.** User-Agent Client Hints where the browser has
them, the user agent string otherwise. Android, ChromeOS and iOS are ruled out first, because
their user agents also name Linux or Mac OS, and an iPad that reports itself as a Mac is told
apart by its touch points.

**Deploy from `main`, only when `web/` changes.** One workflow, `.github/workflows/web.yml`:
- On a pull request into `dev` or `main` that changes `web/`, it typechecks and builds the site.
- On a push to `main` that changes `web/`, or when run by hand, it builds the site and publishes
  it with GitHub's Pages actions. Pages' source is set to GitHub Actions, so no `gh-pages` branch
  of built files lives in the repository.

Alternatives: deploying from `dev` would publish unmerged-to-`main` work; pushing a `gh-pages`
branch by hand skips review and mixes built files into a shared repository.

**The base path comes from the build environment.** The workflow builds with
`BASE_PATH=/mini-me-services/`; local development and `vite preview` stay at `/`. Moving to a
custom domain changes only that variable.

**Fonts are bundled, and the sans font's metrics are tuned for this page.** Schibsted Grotesk's
`descent-override` is 20.7%, against the app's 32.5%, which centres its capitals in the line box
so icons beside a label line up with it. With fixed line heights this moves glyphs, not layout.

## Risks / Trade-offs

- [`mini-me-v2` renames its release files] → Every affected download falls back to the releases
  page; the site keeps working, one click further from the file. The suffixes live in one table
  in `web/src/lib/releases.ts`.
- [An office uses up GitHub's hourly limit] → The kept answer covers every browser that visited
  before; a browser that never did is sent to the releases page.
- [A release takes up to an hour to show for a recent visitor] → Accepted: a first visit sees it
  at once.
- [Intel Mac visitors are detected as macOS but get an Apple silicon file] → The macOS card says
  "For Macs with Apple silicon"; browsers cannot reliably tell the two apart.
- [Share previews need an absolute image URL] → `og:image` is relative until the site has a
  settled address.

## Migration Plan

1. Merge the change into `dev` through its pull request.
2. Set the repository's Pages source to GitHub Actions (once, by someone with admin rights).
3. Merge `dev` into `main`; the workflow publishes the site. To roll back, re-run the workflow on
   an earlier `main` commit, or turn Pages off in the repository settings.
