import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { availableLangs, FORBIDDEN, fill, formatPeriod, loadContent } from '../src/content.mjs';

const raw = (lang) =>
  JSON.parse(readFileSync(new URL(`../content/${lang}.json`, import.meta.url), 'utf8'));

/** Every text of a content file as [path, text], list indexes included. */
function entries(value, path = '') {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value).flatMap(([key, item]) => entries(item, `${path}/${key}`));
}

test('the three languages share the same structure', () => {
  assert.deepEqual(availableLangs(), ['pt', 'en', 'es']);
  const paths = (lang) => entries(raw(lang)).map(([path]) => path);
  for (const lang of ['en', 'es']) assert.deepEqual(paths(lang), paths('pt'), lang);
});

test('each text uses the same number tokens in every language', () => {
  const tokens = (lang) =>
    entries(raw(lang)).map(([path, text]) => [path, (text.match(/\{\{\w+\}\}/g) ?? []).sort()]);
  for (const lang of availableLangs()) assert.deepEqual(tokens(lang), tokens('pt'), lang);
});

test('formats periods, including the current job', () => {
  const { ui } = loadContent('pt');
  assert.equal(formatPeriod('2025-08', '2026-06', ui), 'ago/2025 – jun/2026');
  assert.equal(formatPeriod('2026-06', null, ui), 'jun/2026 – atual');
});

test('fill formats numbers by locale and rejects unknown tokens', () => {
  assert.equal(fill('{{n}}', { n: 1000 }, 'pt-BR'), '1.000');
  assert.equal(fill('{{n}}', { n: 1000 }, 'en-US'), '1,000');
  assert.throws(() => fill('{{typo}}', {}, 'pt-BR'), /typo/);
});

test('jobs are in order and the current one is open-ended', () => {
  const { jobs } = loadContent('pt');
  assert.deepEqual(
    jobs.map((job) => job.id),
    ['totvs-2026', 'tedesco', 'dna', 'totvs-2023', 'pj'],
  );
  assert.equal(jobs[0].period, 'jun/2026 – atual');
  assert.equal(jobs[4].period, 'nov/2020 – jan/2023');
  assert.equal(jobs[4].clients.length, 5);
});

test('every ordered id exists in every language', () => {
  for (const lang of availableLangs()) {
    const content = loadContent(lang);
    for (const job of content.jobs) {
      for (const ids of Object.values(content.order.jobs[job.id])) {
        for (const id of ids) assert.ok(job.bullets[id], `${lang} ${job.id}.${id}`);
      }
    }
    for (const group of ['projects', 'skills']) {
      const known = content[group].map((item) => item.id);
      for (const ids of Object.values(content.order[group])) {
        for (const id of ids) assert.ok(known.includes(id), `${lang} ${group}.${id}`);
      }
    }
  }
});

test('shared totals are never credited to a single system', () => {
  for (const lang of availableLangs()) {
    const { bullets } = loadContent(lang).jobs.find((job) => job.id === 'tedesco');
    const texts = Object.values(bullets);
    assert.ok(texts.some((text) => text.includes('650')));
    assert.ok(texts.some((text) => text.includes('120')));
    for (const text of texts) {
      if (text.includes('650')) assert.match(text, /CNAB[\s\S]*Aurum Web/);
      if (text.includes('120')) assert.match(text, /Aurum Web[\s\S]*Portal/i);
    }
  }
});

test('the summary credits the time saved to two work items, not to all work', () => {
  const scope = { pt: 'duas demandas', en: 'two work items', es: 'dos requerimientos' };
  for (const lang of availableLangs()) {
    const { text } = loadContent(lang).solve.find((item) => item.text.includes('85%'));
    assert.ok(text.includes(scope[lang]), `${lang}: ${text}`);
  }
});

test('no empty text and no forbidden wording', () => {
  for (const lang of availableLangs()) {
    const raw = JSON.stringify(loadContent(lang));
    assert.doesNotMatch(raw, /""|\{\{/);
    assert.doesNotMatch(raw, FORBIDDEN);
  }
});
