# Mini-Me website

The public page for Mini-Me: what it is, and the latest stable and Canary downloads for macOS,
Windows and Linux. Vite, React and Tailwind CSS v4. No server: the visitor's browser reads
[`mini-me-v2`'s releases](https://github.com/CENTRO-INTERNACIONAL-DE-LA-PAPA/mini-me-v2/releases)
from GitHub's public API.

## Commands

```sh
npm ci            # install
npm run dev       # develop at http://localhost:5173
npm run build     # typecheck, then build into dist/
npm run preview   # serve dist/ at http://localhost:4173
```

## How it finds the downloads

`src/lib/releases.ts` asks GitHub for the 30 newest releases and takes the newest stable one and
the newest Canary build (shown only when newer than stable). Each system's file is recognised by
the end of its name, as `mini-me-v2`'s release workflow writes it:

| System  | File ends with      |
| ------- | ------------------- |
| macOS   | `_aarch64.dmg`      |
| Windows | `_x64-setup.exe`    |
| Linux   | `_amd64.AppImage`, `_amd64.deb` |

If `mini-me-v2` renames its files, update that table in `releases.ts`; until then the affected
buttons link to the releases page.

GitHub allows 60 unauthenticated API requests an hour per address. The page keeps each answer in
the browser for an hour, and uses an older one when GitHub refuses. To see a new release at once
while developing, clear the `mini-me-releases-v1` key from the site's local storage.

## Publishing

`.github/workflows/web.yml` builds the site on every pull request that changes `web/`, and
publishes it to GitHub Pages when `main` changes `web/`. It can also be run by hand from the
Actions tab, on `main`.

The repository's Pages source must be set to **GitHub Actions** (Settings → Pages), once.

## Assets

- The avatar parts in `src/assets/avatar/` and the wordmark in `src/components/Wordmark.tsx` are
  copied from `mini-me-v2`, which holds the full set. Copy a new part from there rather than
  drawing one.
- `src/assets/cip-logo.png`, `public/favicon.png` and `public/og.png` are placeholders until the
  final one-colour logo, favicon and share image are supplied.
