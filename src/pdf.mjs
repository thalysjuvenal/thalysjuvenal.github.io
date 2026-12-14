import { readFileSync } from 'node:fs';
import { esc, rich } from './html.mjs';

const CSS = readFileSync(new URL('./pdf.css', import.meta.url), 'utf8');
const FONT_FAMILIES = ['Archivo', 'IBM Plex Mono'];

/**
 * Page options for printing. Google Fonts sends static files to unknown browsers;
 * variable fonts would be embedded as Type 3, which some PDF readers handle badly.
 */
export const PRINT_PAGE = { userAgent: 'Mozilla/5.0' };

const FONTS =
  'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100,400;100,600;112,600&family=IBM+Plex+Mono:wght@400&display=block';

/** Renders one focused resume; avatar is a data URI, or null for no photo. */
export function renderResume(content, focus, avatar) {
  const { contact, ui, order } = content;
  const jobs = content.jobs.map((job) => jobRow(job, order.jobs[job.id][focus]));
  const earlier = content.earlier.map((job) =>
    row(
      `<p class="when">${esc(job.period)}</p>`,
      `<p><b>${esc(job.company)}</b>, ${esc(job.role)}, ${esc(job.note)}</p>`,
      'tight',
    ),
  );
  const projects = pick(content.projects, order.projects[focus]).map(
    ({ name, url, description, stats }) =>
      row(
        `<h3><a href="${esc(url)}">${esc(name)}</a></h3>`,
        `<p>${esc(description)}${stats ? ` <b>${esc(stats)}.</b>` : ''}</p>`,
        'tight',
      ),
  );
  const skills = pick(content.skills, order.skills[focus]).map(({ title, tags }) =>
    row(`<h3>${esc(title)}</h3>`, `<p>${esc(tags.join(', '))}</p>`, 'tight'),
  );
  const credential = ({ title, detail, url }) => {
    const name = `<b>${esc(title)}</b>`;
    return `<li>${url ? `<a href="${esc(url)}">${name}</a>` : name}, ${esc(detail)}</li>`;
  };
  const list = (title, items) => row(`<h3>${esc(title)}</h3>`, `<ul>${items}</ul>`, 'tight');

  return `<!DOCTYPE html>
<html lang="${content.locale}">
<head>
<meta charset="UTF-8">
<title>${esc(content.name)}, ${esc(content.role)}</title>
<link rel="stylesheet" href="${esc(FONTS)}">
<style>
${CSS}</style>
</head>
<body>
<header>
<div>
<h1>${esc(content.name)}</h1>
<p class="role">${esc(content.role)}</p>
<p class="contact">${[contact.email, contact.linkedin, contact.github].map(contactLink).join(' · ')}<br>${esc(ui.location)} · ${contactLink(content.siteUrl)}</p>
</div>
${avatar ? `<img src="${avatar}" alt="">` : ''}
</header>
<p class="profile">${content.profile.map(rich).join(' ')}</p>
<ul class="metrics">${content.metrics.map(({ value, label }) => `<li><b>${esc(value)}</b> ${esc(label)}</li>`).join('')}</ul>
<h2>${esc(ui.sections.experience)}</h2>
${jobs.join('\n')}
<h2>${esc(ui.earlier)}</h2>
${earlier.join('\n')}
<h2>${esc(ui.sections.openSource)}</h2>
${projects.join('\n')}
<h2>${esc(ui.sections.skills)}</h2>
${skills.join('\n')}
<h2>${esc(ui.sections.education)}</h2>
${list(ui.educationTitle, content.education.map(credential).join(''))}
${list(ui.certificationsTitle, content.certifications.map(credential).join(''))}
${list(ui.languagesTitle, `<li>${content.languages.map(({ name, level }) => `<b>${esc(name)}</b> ${esc(level)}`).join(', ')}</li>`)}
</body>
</html>
`;
}

/** Prints HTML to a PDF buffer, refusing to fall back to other fonts. */
export async function printPdf(page, html) {
  await page.setContent(html, { waitUntil: 'load' });
  const missing = await page.evaluate(async (families) => {
    await document.fonts.ready;
    const loaded = [...document.fonts].filter((face) => face.status === 'loaded');
    return families.filter((family) => !loaded.some((face) => face.family.includes(family)));
  }, FONT_FAMILIES);
  if (missing.length > 0) throw new Error('Fonts not loaded: check your internet connection');
  return page.pdf({
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  });
}

function jobRow(job, bulletIds) {
  const clients = job.clients
    ? `<p class="clients">${job.clients.map((client) => `<b>${esc(client.company)}</b>, ${esc(client.role)}, <span class="nowrap">${esc(client.period)}</span>`).join('; ')}.</p>`
    : '';
  // Only the heading line has a left label: a full-height label column would be
  // read as a separate block, detaching every date from its job.
  return `<article>
<div class="heading"><p class="when">${esc(job.period)}</p><h3><span>${esc(job.company)}</span> ${esc(job.role)} <small>${esc(job.modality)}</small></h3></div>
<p class="summary">${esc(job.summary)}</p>
<ul class="bullets">${bulletIds.map((id) => `<li>${rich(job.bullets[id])}</li>`).join('')}</ul>${clients}
</article>`;
}

function row(label, body, modifier = '') {
  return `<div class="row ${modifier}">${label}<div>${body}</div></div>`;
}

function contactLink(target) {
  const isEmail = target.includes('@');
  const label = isEmail ? target : target.replace(/^https:\/\/(www\.)?|\/$/g, '');
  return `<a href="${esc(isEmail ? `mailto:${target}` : target)}">${esc(label)}</a>`;
}

function pick(items, ids) {
  return ids.map((id) => items.find((item) => item.id === id));
}
