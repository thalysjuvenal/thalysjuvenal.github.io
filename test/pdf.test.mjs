import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { availableLangs, FOCUSES, FORBIDDEN, loadContent } from '../src/content.mjs';
import { printPdf, renderResume } from '../src/pdf.mjs';
import { pdfPath } from '../src/site.mjs';
import { fingerprints, renderSources } from '../src/sources.mjs';

const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const squash = (text) => text.replace(/\*\*|\s+/g, '');
const resumes = availableLangs().flatMap((lang) =>
  FOCUSES.map((focus) => ({ lang, focus, path: pdfPath(focus, lang), content: loadContent(lang) })),
);

function poppler(command, args) {
  try {
    return execFileSync(command, args, { encoding: 'utf8' });
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('install poppler: brew install poppler');
    throw error;
  }
}
const text = (path, ...options) => poppler('pdftotext', [...options, file(path), '-']);

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(() => browser.close());

for (const { lang, focus, path, content } of resumes) {
  const bulletsOf = (job) => content.order.jobs[job.id][focus].map((id) => job.bullets[id]);

  test(`${path} is tagged and has at most 2 pages`, () => {
    const info = poppler('pdfinfo', [file(path)]);
    assert.ok(Number(info.match(/Pages:\s+(\d+)/)[1]) <= 2, info);
    assert.match(info, /Tagged:\s+yes/);
  });

  test(`${path} embeds standard fonts`, () => {
    assert.doesNotMatch(poppler('pdffonts', [file(path)]), /Type 3/);
  });

  test(`${path} ${lang === 'en' ? 'has no photo' : 'has the photo'}`, () => {
    const images = poppler('pdfimages', ['-list', file(path)])
      .trim()
      .split('\n')
      .slice(2);
    assert.equal(images.length > 0, lang !== 'en');
  });

  test(`${path} starts the experience on page 1`, () => {
    const page = text(path, '-l', '1');
    assert.ok(page.includes(content.ui.sections.experience));
    assert.ok(squash(page).includes(squash(bulletsOf(content.jobs[0])[0])));
  });

  test(`${path} has the current contact and no forbidden wording`, () => {
    assert.ok(text(path).includes(content.contact.email));
    assert.doesNotMatch(text(path), FORBIDDEN);
  });

  // Applicant tracking systems read either the layout order or the raw order.
  for (const mode of [[], ['-raw']]) {
    test(`${path} reads in order ${mode.join('') || '(layout)'}`, () => {
      const squashed = squash(text(path, ...mode));
      let position = 0;
      for (const job of content.jobs) {
        for (const part of [job.period, job.company, job.role, ...bulletsOf(job)]) {
          const found = squashed.indexOf(squash(part), position);
          assert.notEqual(found, -1, `missing or out of order: ${part}`);
          position = found;
        }
      }
      for (const id of content.order.skills[focus]) {
        const { title, tags } = content.skills.find((group) => group.id === id);
        assert.ok(squashed.includes(squash(title + tags.join(','))), `skills split from: ${title}`);
      }
    });
  }

  test(`${path} lists only the projects of its focus`, () => {
    const squashed = squash(text(path));
    for (const project of content.projects) {
      const expected = content.order.projects[focus].includes(project.id);
      assert.equal(squashed.includes(squash(project.description)), expected, project.name);
    }
  });
}

test('PDFs and share images were built from the current sources', () => {
  const built = JSON.parse(readFileSync(file('src/fingerprints.json'), 'utf8'));
  const current = fingerprints(renderSources());
  assert.deepEqual(Object.keys(built), Object.keys(current), 'run npm run build');
  const outdated = Object.keys(current).filter((path) => built[path] !== current[path]);
  assert.deepEqual(outdated, [], `${outdated.join(', ')} outdated: run npm run build`);
});

test('the old PDF link serves the current Protheus resume', () => {
  assert.ok(
    readFileSync(file('thalys-augusto-cv.pdf')).equals(
      readFileSync(file(pdfPath('protheus', 'pt'))),
    ),
  );
});

test('refuses to print when the fonts did not load', async () => {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const html = renderResume(loadContent('pt'), 'protheus', null);
  await assert.rejects(printPdf(page, html), /Fonts not loaded: check your internet connection/);
  await page.close();
});
