# EmbedPass

Live app: https://aleph7.github.io/embedpass/

Minimal, client-side web app that generates pixel-exact, scannable ISO/IEC 16388 Code 39 student ID barcode phone wallpapers for AIT Embedded Systems classes (matching the official student ID card format: Code 39, `]A0`, no check digit). All encoding and PNG rendering run 100% locally in the browser.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

The static output is written to `dist/`.

## GitHub Pages Deployment

The live site is served from the `gh-pages` branch root (`https://aleph7.github.io/embedpass/`).
To redeploy after editing `main`, rebuild `dist/` (`npm run build`) and push the contents of `dist/` (with `.nojekyll`) to the `gh-pages` branch.
