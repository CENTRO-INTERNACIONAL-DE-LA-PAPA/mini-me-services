# Proposal

## Why

Mini-Me has no page of its own: anyone who wants the desktop app has to find the GitHub releases
page and pick the right file for their system out of a dozen, stable and Canary mixed together.
A landing page that explains Mini-Me in one line and offers the right download for the visitor's
system removes that step.

## What Changes

- Add the site: a static page in `web/` (Vite, React, Tailwind CSS v4) with a hero, a download
  section and a footer, in a look that mixes the reference design with the desktop app's
  `DESIGN.md` (serif headings, the Mini-Me avatars, colour only on Mini-Mes).
- The page asks GitHub's public API for the latest stable release and the newest Canary build
  of `mini-me-v2`, and links straight to each system's file: macOS (Apple silicon `.dmg`),
  Windows (`x64-setup.exe`) and Linux (`.AppImage` or `.deb`).
- It detects the visitor's system, offers that file from the hero, and marks that system's card
  in the download section.
- It keeps GitHub's answer in the browser for an hour, and falls back to the releases page when
  GitHub cannot be reached and nothing is saved.
- Add a GitHub Actions workflow that builds the site on pull requests that change `web/`, and
  publishes it to GitHub Pages when `main` changes `web/`, or when run by hand.

## Capabilities

### New Capabilities

- `download-site`: the public page that presents Mini-Me and offers the latest stable and Canary
  downloads for each desktop system.

### Modified Capabilities

None.

## Impact

- **Wire contract:** untouched. The site never calls the telemetry service, and needs no change
  in `mini-me-v2`. It does depend on the release asset names `mini-me-v2`'s release workflow
  produces (`Mini-Me_<version>_<suffix>` and `Mini-Me.Canary_<version>_<suffix>`): renaming them
  there sends visitors to the releases page until the site is updated.
- **New external services:** GitHub Pages hosts the site, and the browser calls GitHub's REST
  API without a credential. No new credential and no cost: Pages is free for a public
  repository. The API allows 60 unauthenticated requests an hour per address, shared by an
  office behind one address; the page's one-hour cache keeps it within that.
- **Repository:** a new `web/` folder with its own `package.json`, a new workflow file, and a
  one-time repository setting (Pages source: GitHub Actions). `telemetry/` and its CI are
  untouched.

### Out of scope

- A custom domain; the site is served at
  `https://centro-internacional-de-la-papa.github.io/mini-me-services/`.
- Final brand assets: the one-colour CIP and CGIAR logo, a favicon and a share image. The page
  ships with placeholders (the full-colour logo, the app icon and the README banner).
- Analytics, translations and a dark theme.
- A build for Intel Macs: `mini-me-v2` publishes only an Apple silicon build, and the page says
  so.
