import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { availableLangs, FOCUSES, FORBIDDEN, loadContent } from '../src/content.mjs';
import { pdfPath, renderSite, sitePath } from '../src/site.mjs';

const fileUrl = (path) => new URL(`../${path}`, import.meta.url);
const html = (lang) => readFileSync(fileUrl(sitePath(lang)), 'utf8');

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(() => browser.close());

test('generated pages are up to date', () => {
  for (const lang of availableLangs()) {
    assert.ok(
      html(lang) === renderSite(loadContent(lang), availableLangs()),
      `${sitePath(lang)} is outdated: run npm run build`,
    );
  }
});

test('sections follow the approved order', () => {
  const ids = [...html('pt').matchAll(/<section id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(ids, [
    'perfil',
    'experiencia',
    'open-source',
    'solucoes',
    'competencias',
    'formacao',
  ]);
});

test('hero shows the current role and both PDFs', () => {
  const header = html('pt').match(/<header[\s\S]*<\/header>/)[0];
  assert.match(header, /Engenheiro de Software Sênior \| IA/);
  for (const focus of FOCUSES) assert.ok(header.includes(pdfPath(focus, 'pt')), focus);
});

test('every job, client and project reaches the page', () => {
  const content = loadContent('pt');
  const page = html('pt');
  const periods = [...content.jobs, ...content.jobs.flatMap((job) => job.clients ?? [])].concat(
    content.earlier,
  );
  for (const { period } of periods) assert.ok(page.includes(period), period);
  for (const { url } of content.projects) assert.ok(page.includes(url), url);
});

test('pages have no forbidden wording', () => {
  for (const lang of availableLangs()) assert.doesNotMatch(html(lang), FORBIDDEN);
});

test('no horizontal scroll on a 360px phone', async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  for (const lang of availableLangs()) {
    await page.goto(fileUrl(sitePath(lang)).href);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 360, `${lang}: page is ${width}px wide`);
  }
  await page.close();
});
