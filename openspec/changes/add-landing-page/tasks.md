# Tasks

## 1. Set up the site

- [x] 1.1 Create `web/` with Vite, React, TypeScript and Tailwind CSS v4, bundling Schibsted
  Grotesk and Source Serif 4; verify `npm run build` typechecks and builds
- [x] 1.2 Copy the avatar parts the page uses and the wordmark from `mini-me-v2`; verify every
  avatar and the wordmark render in a browser

## 2. Build the page

- [x] 2.1 Build the hero (headline, tagline, main download button, the arch of Mini-Mes with their
  sway) and the header; verify at 360 to 1600px wide that every Mini-Me stays inside the hero
- [x] 2.2 Build the download section with one card per system, the Linux format choice and a
  Canary button on each card; verify each link names the right file for its system and format
- [x] 2.3 Build the footer with the project links, the licence line and the link to CIP; verify
  every link opens
- [x] 2.4 Detect the visitor's system and recommend it; verify macOS, Windows, Linux and phone
  user agents each get the expected main button and marked card
- [x] 2.5 Stop the sway under reduced motion; verify in a browser with reduced motion on

## 3. Look up the releases

- [x] 3.1 Find the latest stable release and the newest newer Canary build with one request, and a
  second only when the newest 30 releases are all Canary builds; verify against a stand-in for
  GitHub's API, counting requests
- [x] 3.2 Keep the answer in the browser for an hour, reuse an older one when GitHub refuses, and
  fall back to the releases page with nothing kept; verify each case against the stand-in

## 4. Publish

- [x] 4.1 Add `.github/workflows/web.yml`: build on pull requests that change `web/`, publish to
  GitHub Pages from `main`; verify `npm run build -- --base=/mini-me-services/` prefixes every asset
  path, and that the workflow parses
- [x] 4.2 Document the site in `web/README.md` and the root `README.md`, and add the site to the
  OpenSpec glossary; verify `openspec validate add-landing-page --strict` passes
- [ ] 4.3 Set the repository's Pages source to GitHub Actions; verify in Settings → Pages
- [ ] 4.4 After `dev` is merged into `main`, verify the workflow publishes the site and that it
  loads at `https://centro-internacional-de-la-papa.github.io/mini-me-services/` with working
  downloads

## Workflow follow-up

- Open the change's pull request into `dev`, and merge it once approved.
- Archive the change with `/openspec-archive-change` after the site is live.
- Replace the placeholder logo, favicon and share image when the final assets arrive.
