import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { captureOgImage } from './og.mjs';
import { PRINT_PAGE, printPdf } from './pdf.mjs';
import { pdfPath } from './site.mjs';
import { fingerprints, renderSources } from './sources.mjs';

const ROOT = new URL('../', import.meta.url);

const sources = renderSources();
const outputs = new Map(sources.pages);

const browser = await chromium.launch();
try {
  const page = await browser.newPage(PRINT_PAGE);
  for (const [path, html] of sources.pdfs) outputs.set(path, await printPdf(page, html));
  for (const [path, html] of sources.images) outputs.set(path, await captureOgImage(page, html));
} finally {
  await browser.close();
}
// Address shared before the focused resumes existed.
outputs.set('thalys-augusto-cv.pdf', outputs.get(pdfPath('protheus', 'pt')));
outputs.set('src/fingerprints.json', `${JSON.stringify(fingerprints(sources), null, 2)}\n`);

// Everything is rendered before the first write, so a failure leaves no partial output.
for (const [path, data] of outputs) {
  const file = fileURLToPath(new URL(path, ROOT));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  console.log(`wrote ${path}`);
}
