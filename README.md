# EmbedPass

Live app: https://aleph7.github.io/embedpass/

Minimal, client-side web app that generates pixel-exact, scannable ISO/IEC 16388 Code 39 student ID barcodes for AIT Embedded Systems classes (matching the official student ID card format: Code 39, `]A0`, no check digit). All encoding and PNG rendering run 100% locally in the browser.

## Modes

- **Wallpaper:** Phone lock-screen wallpapers (`1170×2532`, `1290×2796`, `1080×2400`) with pure `#000000` bars on `#FFFFFF`.
- **Print Card (A4):** Up to 10 student IDs merged onto a single 300 DPI A4 sheet (`2480×3508 px`) with dashed credit-card-sized (`85.6 × 54 mm`) cut guides, direct browser printing (`@media print`), and A4 PNG download.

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
