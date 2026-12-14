import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('the page has a single h1 with the full name', () => {
  const titles = [...html('pt').matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((match) => match[1]);
  assert.deepEqual(titles, ['Thalys Augusto Alves Juvenal']);
});

test('both PDFs are in the bar that stays on screen', () => {
  const bar = html('pt').match(/<nav class="bar"[\s\S]*?<\/nav>/)[0];
  for (const focus of FOCUSES) assert.ok(bar.includes(pdfPath(focus, 'pt')), focus);
});

test('the spec sheet shows role, proof and contact up front', () => {
  const header = html('pt').match(/<header[\s\S]*<\/header>/)[0];
  assert.match(header, /Engenheiro de Software Sênior \| IA/);
  assert.match(header, /mailto:thalysaajuvenal@gmail\.com/);
  for (const { value } of loadContent('pt').metrics) assert.ok(header.includes(value), value);
});

test('chart labels every value and draws bars on one scale', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fileUrl(sitePath('pt')).href);
  const bars = await page.$$eval('.chart .value', (items) =>
    items.map((item) => ({
      text: item.textContent.trim(),
      width: item.querySelector('i').getBoundingClientRect().width,
    })),
  );
  await page.close();
  assert.deepEqual(
    bars.map((bar) => bar.text),
    ['160 h', '20 h', '240 h', '40 h'],
  );
  const perHour = bars.map((bar) => bar.width / Number.parseInt(bar.text, 10));
  for (const ratio of perHour) assert.ok(Math.abs(ratio - perHour[0]) < 0.05, String(perHour));
});

test('chart values stay inside the chart on a phone', async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fileUrl(sitePath('pt')).href);
  const overflow = await page.$$eval('.chart .value', (items) => {
    const limit = document.querySelector('.chart').getBoundingClientRect().right;
    return items.map((item) => {
      const range = document.createRange();
      range.selectNodeContents(item);
      return Math.round(range.getBoundingClientRect().right - limit);
    });
  });
  await page.close();
  assert.ok(Math.max(...overflow) <= 0, `pixels past the edge: ${overflow}`);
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

test('every local link and image resolves from each page', () => {
  for (const lang of availableLangs()) {
    const base = fileUrl(sitePath(lang));
    const targets = [...html(lang).matchAll(/(?:href|src)="(?!https?:|mailto:|#)([^"]+)"/g)];
    for (const [, target] of targets) {
      const url = new URL(target.endsWith('/') ? `${target}index.html` : target, base);
      assert.ok(existsSync(url), `${sitePath(lang)} links to missing ${target}`);
    }
  }
});

test('each page links to its PDFs and to every language', () => {
  for (const lang of availableLangs()) {
    const page = html(lang);
    for (const focus of FOCUSES) assert.ok(page.includes(pdfPath(focus, lang)), `${lang} ${focus}`);
    const linked = [...page.matchAll(/<a [^>]*hreflang="(\w+)"/g)].map((match) => match[1]);
    assert.deepEqual(linked, availableLangs(), lang);
  }
});

test('pages have no forbidden wording', () => {
  for (const lang of availableLangs()) assert.doesNotMatch(html(lang), FORBIDDEN);
});

test('the top bar respects the page margin on phones', async () => {
  for (const width of [320, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 740 } });
    for (const lang of availableLangs()) {
      await page.goto(fileUrl(sitePath(lang)).href);
      const past = await page.evaluate(() => {
        const right = (selector) => document.querySelector(selector).getBoundingClientRect().right;
        return Math.round(right('.pdfs a:last-child') - right('.spec'));
      });
      assert.ok(past <= 0, `${lang} at ${width}px: ${past}px past the margin`);
    }
    await page.close();
  }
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
