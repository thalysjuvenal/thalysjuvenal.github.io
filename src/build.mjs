import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { availableLangs, FOCUSES, loadContent } from './content.mjs';
import { captureOgImage, ogPath, renderOgImage } from './og.mjs';
import { PRINT_PAGE, printPdf, renderResume } from './pdf.mjs';
import { pdfPath, renderSite, sitePath } from './site.mjs';

const ROOT = new URL('../', import.meta.url);

const langs = availableLangs();
const avatar = `data:image/jpeg;base64,${readFileSync(new URL('assets/avatar.jpg', ROOT), 'base64')}`;
const outputs = new Map();

const browser = await chromium.launch();
try {
  const page = await browser.newPage(PRINT_PAGE);
  for (const lang of langs) {
    const content = loadContent(lang);
    outputs.set(sitePath(lang), renderSite(content, langs));
    outputs.set(ogPath(lang), await captureOgImage(page, renderOgImage(content)));
    for (const focus of FOCUSES) {
      // English-speaking recruiters usually prefer resumes without a photo.
      const html = renderResume(content, focus, lang === 'en' ? null : avatar);
      outputs.set(pdfPath(focus, lang), await printPdf(page, html));
    }
  }
} finally {
  await browser.close();
}
// Address shared before the focused resumes existed.
outputs.set('thalys-augusto-cv.pdf', outputs.get(pdfPath('protheus', 'pt')));

// Everything is rendered before the first write, so a failure leaves no partial output.
for (const [path, data] of outputs) {
  const file = fileURLToPath(new URL(path, ROOT));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  console.log(`wrote ${path}`);
}
