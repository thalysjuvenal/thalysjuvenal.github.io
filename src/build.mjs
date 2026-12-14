import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableLangs, loadContent } from './content.mjs';
import { renderSite, sitePath } from './site.mjs';

const ROOT = new URL('../', import.meta.url);

const langs = availableLangs();
const outputs = new Map(
  langs.map((lang) => [sitePath(lang), renderSite(loadContent(lang), langs)]),
);

// Everything is rendered before the first write, so a failure leaves no partial output.
for (const [path, data] of outputs) {
  const file = fileURLToPath(new URL(path, ROOT));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  console.log(`wrote ${path}`);
}
