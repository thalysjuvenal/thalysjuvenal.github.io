import { esc } from './html.mjs';

export const OG_SIZE = { width: 1200, height: 630 };

const FONTS =
  'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@112,600&family=IBM+Plex+Mono:wght@400&display=block';

/** Path of a language's share image, relative to the repository root. */
export function ogPath(lang) {
  return `assets/og-${lang}.png`;
}

/** Renders the card shown when a page is shared, in the spec sheet look. */
export function renderOgImage({ locale, name, role, tagline, siteUrl }) {
  const [first, second, ...rest] = name.split(' ');
  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
<meta charset="UTF-8">
<link rel="stylesheet" href="${esc(FONTS)}">
<style>
* { box-sizing: border-box; margin: 0; }
body {
  display: flex;
  flex-direction: column;
  width: ${OG_SIZE.width}px;
  height: ${OG_SIZE.height}px;
  padding: 64px 72px;
  color: #0e1a2b;
  background: #edf0f3;
  font: 400 27px/1.4 "IBM Plex Mono", monospace;
}
.url { padding-top: 22px; border-top: 5px solid #0e1a2b; }
h1, .role { font-family: "Archivo", sans-serif; font-weight: 600; font-stretch: 112%; }
h1 { margin-top: auto; font-size: 104px; line-height: 1; letter-spacing: -0.035em; }
.role { margin-top: 26px; font-size: 46px; line-height: 1.15; letter-spacing: -0.015em; color: #1238e0; }
.tagline { margin-top: auto; padding-top: 22px; border-top: 2px solid #bcc5cf; }
</style>
</head>
<body>
<p class="url">${esc(siteUrl.replace(/^https:\/\/|\/$/g, ''))}</p>
<h1>${esc(`${first} ${second}`)}<br>${esc(rest.join(' '))}</h1>
<p class="role">${esc(role)}</p>
<p class="tagline">${esc(tagline)}</p>
</body>
</html>
`;
}

/** Captures the card as a PNG buffer, refusing to fall back to other fonts. */
export async function captureOgImage(page, html) {
  await page.setViewportSize(OG_SIZE);
  await page.setContent(html, { waitUntil: 'load' });
  const allLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    const loaded = [...document.fonts].filter((face) => face.status === 'loaded');
    return new Set(loaded.map((face) => face.family)).size === 2;
  });
  if (!allLoaded) throw new Error('Fonts not loaded: check your internet connection');
  return page.screenshot({ type: 'png' });
}
