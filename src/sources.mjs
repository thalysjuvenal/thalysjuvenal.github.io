import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { availableLangs, FOCUSES, loadContent } from './content.mjs';
import { ogPath, renderOgImage } from './og.mjs';
import { renderResume } from './pdf.mjs';
import { pdfPath, renderSite, sitePath } from './site.mjs';

/** HTML behind each generated file, by path: published, printed or captured. */
export function renderSources() {
  const langs = availableLangs();
  const photo = readFileSync(new URL('../assets/avatar.jpg', import.meta.url), 'base64');
  const sources = { pages: new Map(), pdfs: new Map(), images: new Map() };
  for (const lang of langs) {
    const content = loadContent(lang);
    // English-speaking recruiters usually prefer resumes without a photo.
    const avatar = lang === 'en' ? null : `data:image/jpeg;base64,${photo}`;
    sources.pages.set(sitePath(lang), renderSite(content, langs));
    sources.images.set(ogPath(lang), renderOgImage(content));
    for (const focus of FOCUSES) {
      sources.pdfs.set(pdfPath(focus, lang), renderResume(content, focus, avatar));
    }
  }
  return sources;
}

/** Hashes that reveal a PDF or image built from older sources. */
export function fingerprints({ pdfs, images }) {
  const hash = (html) => createHash('sha256').update(html).digest('hex');
  return Object.fromEntries([...pdfs, ...images].map(([path, html]) => [path, hash(html)]));
}
