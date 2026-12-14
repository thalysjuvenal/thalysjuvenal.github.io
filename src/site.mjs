import { readFileSync } from 'node:fs';
import { FOCUSES } from './content.mjs';
import { esc, rich } from './html.mjs';

const CSS = readFileSync(new URL('./site.css', import.meta.url), 'utf8');
const FONTS =
  'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@400;500;700&display=swap';
const KEY_TAGS = new Set(['ADVPL', 'TLPP', 'Claude Code', 'PHP', 'Laravel', 'SQL Server']);

/** Path of a language's page, relative to the repository root. */
export function sitePath(lang) {
  return lang === 'pt' ? 'index.html' : `${lang}/index.html`;
}

/** Path of a resume PDF, relative to the repository root. */
export function pdfPath(focus, lang) {
  return `cv/thalys-augusto-${focus}-${lang}.pdf`;
}

/** Renders one language's full page; langs lists every published language. */
export function renderSite(content, langs) {
  const { lang, ui, meta, role, name } = content;
  const root = lang === 'pt' ? '' : '../';
  const sections = [
    ['perfil', ui.sections.profile, profile(content)],
    ['experiencia', ui.sections.experience, experience(content)],
    ['open-source', ui.sections.openSource, openSource(content)],
    ['solucoes', ui.sections.solve, solve(content)],
    ['competencias', ui.sections.skills, skills(content)],
    ['formacao', ui.sections.education, education(content)],
  ];

  return `<!DOCTYPE html>
<html lang="${content.locale}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<meta name="author" content="${esc(name)}">
<meta name="theme-color" content="#0E1116">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${esc(FONTS)}">
<style>
${CSS}</style>
</head>
<body>
${hero(content, langs, root)}
<main class="wrap">
${sections.map(section).join('\n')}
</main>
<footer>${esc(name)} · ${esc(role)}</footer>
</body>
</html>
`;
}

function hero(content, langs, root) {
  const { lang, ui, contact } = content;
  const words = content.name.split(' ');
  const last = words.pop();
  const handle = (url) => `/${url.replace(/\/$/, '').split('/').pop()}`;
  return `<header class="hero">
<div class="term-bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="term-title">thalys@protheus:~ — <b>career.sh</b></span>${langs.length > 1 ? langSwitch(lang, langs, root) : ''}</div>
<div class="wrap">
<div class="hero-top">
<div class="hero-main">
<p class="prompt" aria-hidden="true"><span>~</span> $ whoami<i></i></p>
<h1>${esc(words.join(' '))} <span>${esc(last)}</span></h1>
<p class="role">${esc(content.role)}</p>
<p class="tagline">${esc(content.tagline)}</p>
<p class="lede">${rich(content.lede)}</p>
<div class="actions">
${FOCUSES.map((focus) => `<a href="${root}${pdfPath(focus, lang)}">↓ ${esc(ui.pdf[focus])}</a>`).join('\n')}
</div>
<div class="contact">
<a href="mailto:${esc(contact.email)}"><b>@</b> ${esc(contact.email)}</a>
<a href="${esc(contact.linkedin)}"><b>in</b> ${esc(handle(contact.linkedin))}</a>
<a href="${esc(contact.github)}"><b>gh</b> ${esc(handle(contact.github))}</a>
<a href="${esc(contact.portfolio)}"><b>www</b> ${esc(ui.portfolio)}</a>
<span><b>loc</b> ${esc(ui.location)}</span>
</div>
</div>
<img class="avatar" src="${root}assets/avatar.jpg" alt="${esc(content.name)}" width="132" height="132">
</div>
<ul class="metrics">
${content.metrics.map(({ value, label }) => `<li><strong>${esc(value)}</strong><span>${esc(label)}</span></li>`).join('\n')}
</ul>
</div>
</header>`;
}

function langSwitch(current, langs, root) {
  const href = (lang) => `${root || './'}${lang === 'pt' ? '' : `${lang}/`}`;
  const link = (lang) =>
    `<a href="${href(lang)}" hreflang="${lang}"${lang === current ? ' aria-current="page"' : ''}>${lang.toUpperCase()}</a>`;
  return `<nav class="langs" aria-label="PT EN ES">${langs.map(link).join('')}</nav>`;
}

function section([id, title, body], index) {
  return `<section id="${id}">
<div class="sec-head"><span aria-hidden="true">0${index + 1}</span><h2>${esc(title)}</h2></div>
${body}
</section>`;
}

function profile({ profile: paragraphs }) {
  return `<div class="profile">${paragraphs.map((text) => `<p>${rich(text)}</p>`).join('')}</div>`;
}

function experience({ jobs, earlier, order, ui }) {
  return `<div class="timeline">
${jobs.map((job) => jobEntry(job, order.jobs[job.id].site, ui)).join('\n')}
</div>
<p class="mini-title">${esc(ui.earlier)}</p>
<ul class="rows">
${earlier.map((job) => row(job, `${job.period} · ${job.note}`)).join('\n')}
</ul>`;
}

function jobEntry(job, bulletIds, ui) {
  const clients = job.clients
    ? `\n<ul class="rows clients" aria-label="${esc(ui.clients)}">\n${job.clients.map((client) => row(client, client.period)).join('\n')}\n</ul>`
    : '';
  return `<article class="job">
<div class="job-head"><h3>${esc(job.role)} · <span>${esc(job.company)}</span></h3><p>${esc(job.period)} · ${esc(job.modality)}</p></div>
<p class="job-sub">${esc(job.summary)}</p>
<ul class="bullets">
${bulletIds.map((id) => `<li>${rich(job.bullets[id])}</li>`).join('\n')}
</ul>${clients}
</article>`;
}

function row({ role, company }, detail) {
  return `<li><b>${esc(role)} · ${esc(company)}</b><span>${esc(detail)}</span></li>`;
}

function openSource({ projects, order }) {
  const [main, ...others] = pick(projects, order.projects.site);
  return `<div class="spotlight">
<h3>${esc(main.name)}</h3>
<p>${esc(main.description)}</p>
<p class="stats">${esc(main.stats)}</p>
<a href="${esc(main.url)}">${esc(main.url.replace('https://', ''))}</a>
</div>
<ul class="grid projects">
${others.map((project) => `<li><h3><a href="${esc(project.url)}">${esc(project.name)}</a></h3><p>${esc(project.description)}</p></li>`).join('\n')}
</ul>`;
}

function solve({ solve: items }) {
  return `<ul class="grid">
${items.map(({ title, text }) => `<li><h3>${esc(title)}</h3><p>${esc(text)}</p></li>`).join('\n')}
</ul>`;
}

function skills({ skills: groups, order }) {
  const tag = (text) => `<li${KEY_TAGS.has(text) ? ' class="key"' : ''}>${esc(text)}</li>`;
  return `<div class="skills">
${pick(groups, order.skills.site)
  .map(
    ({ title, tags }) =>
      `<div><h3 class="mini-title">${esc(title)}</h3><ul class="tags">${tags.map(tag).join('')}</ul></div>`,
  )
  .join('\n')}
</div>`;
}

function education({ education: courses, certifications, languages, ui }) {
  const item = ({ title, detail, url }) =>
    `<li><b>${esc(title)}</b>${esc(detail)}${url ? ` · <a href="${esc(url)}">${esc(ui.verify)}</a>` : ''}</li>`;
  return `<div class="two">
<div>
<h3 class="mini-title">${esc(ui.educationTitle)}</h3>
<ul class="plain">${courses.map(item).join('')}</ul>
<h3 class="mini-title">${esc(ui.certificationsTitle)}</h3>
<ul class="plain">${certifications.map(item).join('')}</ul>
</div>
<div>
<h3 class="mini-title">${esc(ui.languagesTitle)}</h3>
<ul class="plain levels">${languages.map(({ name, level }) => `<li><b>${esc(name)}</b><span>${esc(level)}</span></li>`).join('')}</ul>
</div>
</div>`;
}

function pick(items, ids) {
  return ids.map((id) => items.find((item) => item.id === id));
}
