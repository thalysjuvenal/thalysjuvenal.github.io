import { readFileSync } from 'node:fs';
import { FOCUSES } from './content.mjs';
import { esc, rich } from './html.mjs';
import { OG_SIZE, ogPath } from './og.mjs';

const CSS = readFileSync(new URL('./site.css', import.meta.url), 'utf8');
const FONTS =
  'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..112,400..600&family=IBM+Plex+Mono:wght@400;500&display=swap';
const HREFLANG = { pt: 'pt-BR', en: 'en', es: 'es' };
const ICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#1238e0" d="M0 0h64v64H0z"/><path fill="#fff" d="M13 14h38v10H37v27H27V24H13z"/></svg>')}`;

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
<meta name="theme-color" content="#EDF0F3">
${shareTags(content, langs)}
<link rel="icon" href="${ICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${esc(FONTS)}">
<style>
${CSS}</style>
</head>
<body>
${bar(content, langs, root)}
${hero(content, root)}
<main class="wrap">
${sections.map(([id, title, body]) => `<section id="${id}">\n<h2>${esc(title)}</h2>\n${body}\n</section>`).join('\n')}
</main>
<footer><div class="wrap">${esc(name)}, ${esc(role)}</div></footer>
</body>
</html>
`;
}

/** Canonical address, language alternatives, link preview and structured data. */
function shareTags({ lang, meta, name, role, tagline, siteUrl, contact, jobs }, langs) {
  const absolute = (path) => esc(new URL(path, siteUrl).href);
  const home = (target) => absolute(target === 'pt' ? '' : `${target}/`);
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: role,
    worksFor: { '@type': 'Organization', name: jobs[0].company },
    url: siteUrl,
    knowsAbout: tagline.split(' · '),
    sameAs: [contact.linkedin, contact.github, contact.portfolio],
  };
  return `<link rel="canonical" href="${home(lang)}">
${langs.map((target) => `<link rel="alternate" hreflang="${HREFLANG[target]}" href="${home(target)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${home('pt')}">
<meta property="og:type" content="website">
<meta property="og:url" content="${home(lang)}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:image" content="${absolute(ogPath(lang))}">
<meta property="og:image:width" content="${OG_SIZE.width}">
<meta property="og:image:height" content="${OG_SIZE.height}">
<meta property="og:image:alt" content="${esc(`${name}, ${role}`)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(person).replaceAll('<', '\\u003c')}</script>`;
}

function bar({ lang, ui }, langs, root) {
  const anchors = [
    ['experiencia', ui.sections.experience],
    ['open-source', ui.sections.openSource],
    ['competencias', ui.sections.skills],
  ];
  const href = (target) => `${root || './'}${target === 'pt' ? '' : `${target}/`}`;
  const switcher = langs.map(
    (target) =>
      `<a href="${href(target)}" hreflang="${target}"${target === lang ? ' aria-current="page"' : ''}>${target.toUpperCase()}</a>`,
  );
  return `<nav class="bar"><div class="wrap">
${anchors.map(([id, title]) => `<a class="sections" href="#${id}">${esc(title)}</a>`).join('\n')}
${langs.length > 1 ? `<div class="langs">${switcher.join('')}</div>\n` : ''}<div class="pdfs">${FOCUSES.map((focus) => `<a href="${root}${pdfPath(focus, lang)}">${esc(ui.pdf[focus])}</a>`).join('')}</div>
</div></nav>`;
}

function hero(content, root) {
  const { ui, contact, jobs } = content;
  const lines = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
  const link = (url, text) => `<a href="${esc(url)}">${esc(text)}</a>`;
  const cell = (title, body) => `<div><dt>${esc(title)}</dt><dd>${body}</dd></div>`;
  return `<header class="hero"><div class="wrap">
<dl class="spec">
${cell(ui.spec.profile, `<div class="who"><img src="${root}assets/avatar.jpg" alt="" width="84" height="104"><div><h1>${esc(content.name)}</h1>${esc(ui.location)}</div></div>`)}
${cell(ui.spec.role, `<p class="role">${esc(content.role)}</p>${esc(jobs[0].company)}, ${esc(jobs[0].period)}`)}
${cell(ui.spec.proof, lines(content.metrics.map(({ value, label }) => esc(`${value} ${label}`))))}
${cell(ui.spec.stack, lines(content.tagline.split(' · ').map(esc)))}
${cell(
  ui.spec.contact,
  lines([
    // Lets a narrow column break the address after the @ instead of mid-word.
    link(`mailto:${contact.email}`, contact.email).replace('@gmail.com</a>', '@<wbr>gmail.com</a>'),
    link(contact.linkedin, 'LinkedIn'),
    link(contact.github, 'GitHub'),
    link(contact.portfolio, ui.portfolio),
  ]),
)}
</dl>
<div class="say">
<p class="headline">${rich(content.headline)}</p>
<p class="lede">${rich(content.lede)}</p>
</div>
${chart(content.chart)}
</div></header>`;
}

function chart({ title, demand, estimated, delivered, items }) {
  const max = Math.max(...items.map((item) => item.estimated));
  const barRow = (label, hours, kind) =>
    `<span class="series">${esc(label)}</span><span class="value ${kind}"><i style="--share:${(hours / max).toFixed(4)}"></i>${hours} h</span>`;
  return `<figure class="chart">
<figcaption>${esc(title)}</figcaption>
<ul>
${items.map((item, index) => `<li><span class="demand">${esc(demand)} ${index + 1}</span>${barRow(estimated, item.estimated, 'estimated')}${barRow(delivered, item.delivered, 'delivered')}</li>`).join('\n')}
</ul>
</figure>`;
}

function profile({ profile: paragraphs }) {
  return `<div class="profile">${paragraphs.map((text) => `<p>${rich(text)}</p>`).join('')}</div>`;
}

function experience({ jobs, earlier, order, ui }) {
  return `${jobs.map((job) => jobRow(job, order.jobs[job.id].site, ui)).join('\n')}
<h3 class="group-title">${esc(ui.earlier)}</h3>
<ul class="earlier">
${earlier.map((job) => `<li class="row"><span class="when">${esc(job.period)}</span><b>${esc(job.company)}</b><span>${esc(job.role)}, ${esc(job.note)}</span></li>`).join('\n')}
</ul>`;
}

function jobRow(job, bulletIds, ui) {
  const clients = job.clients
    ? `\n<ul class="clients" aria-label="${esc(ui.clients)}">\n${job.clients.map((client) => `<li><span><strong>${esc(client.company)}</strong>, ${esc(client.role)}</span><span class="when">${esc(client.period)}</span></li>`).join('\n')}\n</ul>`
    : '';
  return `<article class="row">
<p class="when">${esc(job.period)} <span>${esc(job.modality)}</span></p>
<h3><span class="company">${esc(job.company)}</span> <span class="job-role">${esc(job.role)}</span></h3>
<div class="details">
<p class="summary">${esc(job.summary)}</p>
<ul class="bullets">
${bulletIds.map((id) => `<li>${rich(job.bullets[id])}</li>`).join('\n')}
</ul>${clients}
</div>
</article>`;
}

function openSource({ projects, order }) {
  return pick(projects, order.projects.site)
    .map(({ name, url, description, stats }) => {
      const extra = stats ? `<p class="stats">${esc(stats)}</p>` : '';
      return `<div class="row pair${stats ? ' main' : ''}"><h3><a href="${esc(url)}">${esc(name)}</a></h3><div class="details"><p>${esc(description)}</p>${extra}</div></div>`;
    })
    .join('\n');
}

function solve({ solve: items }) {
  return `<ul class="solve">
${items.map(({ title, text }) => `<li><h3>${esc(title)}</h3><p>${esc(text)}</p></li>`).join('\n')}
</ul>`;
}

function skills({ skills: groups, order }) {
  return pick(groups, order.skills.site)
    .map(
      ({ title, tags }) =>
        `<div class="row pair"><h3>${esc(title)}</h3><p class="details">${esc(tags.join(', '))}</p></div>`,
    )
    .join('\n');
}

function education({ education: courses, certifications, languages, ui }) {
  const item = ({ title, detail, url }) =>
    `<li><b>${esc(title)}</b>${esc(detail)}${url ? `, <a href="${esc(url)}">${esc(ui.verify)}</a>` : ''}</li>`;
  return `<div class="three">
<div><h3 class="group-title">${esc(ui.educationTitle)}</h3><ul>${courses.map(item).join('')}</ul></div>
<div><h3 class="group-title">${esc(ui.certificationsTitle)}</h3><ul>${certifications.map(item).join('')}</ul></div>
<div><h3 class="group-title">${esc(ui.languagesTitle)}</h3><ul class="levels">${languages.map(({ name, level }) => `<li><b>${esc(name)}</b><span>${esc(level)}</span></li>`).join('')}</ul></div>
</div>`;
}

function pick(items, ids) {
  return ids.map((id) => items.find((item) => item.id === id));
}
