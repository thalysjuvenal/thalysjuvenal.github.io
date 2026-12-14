import { existsSync, readFileSync } from 'node:fs';

const CONTENT_DIR = new URL('../content/', import.meta.url);
const LANGS = ['pt', 'en', 'es'];

export const FOCUSES = ['protheus', 'web-ia'];

/** Wording the tests reject: one pattern per line, kept in a local file. */
export const FORBIDDEN = readBlocklist();

function readBlocklist() {
  const file = new URL('blocklist.local.txt', CONTENT_DIR);
  if (!existsSync(file)) {
    console.warn('content/blocklist.local.txt not found: the wording check is off');
    return /(?!)/;
  }
  return new RegExp(readFileSync(file, 'utf8').trim().split('\n').join('|'), 'i');
}

/** Languages that have a content file, in display order. */
export function availableLangs() {
  return LANGS.filter((lang) => existsSync(new URL(`${lang}.json`, CONTENT_DIR)));
}

/** Formats "YYYY-MM" bounds; a null end means the current job. */
export function formatPeriod(start, end, ui) {
  const format = (date) => {
    if (date === null) return ui.present;
    const [year, month] = date.split('-');
    return ui.periodTemplate
      .replace('{month}', ui.months[Number(month) - 1])
      .replace('{year}', year);
  };
  return `${format(start)} – ${format(end)}`;
}

/** Replaces {{token}} with shared numbers, formatted for the locale. */
export function fill(text, numbers, locale) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, token) => {
    if (!Object.hasOwn(numbers, token)) throw new Error(`Unknown token {{${token}}} in "${text}"`);
    const value = numbers[token];
    return typeof value === 'number'
      ? new Intl.NumberFormat(locale, { useGrouping: 'always' }).format(value)
      : value;
  });
}

/** Merges shared facts with one language's texts. */
export function loadContent(lang) {
  const shared = readJson('shared');
  const raw = readJson(lang);
  const texts = mapStrings(raw, (text) => fill(text, shared.numbers, raw.locale));
  const { ui } = texts;
  const period = ({ start, end }) => formatPeriod(start, end, ui);
  const { demandAEstimate, demandAHours, demandBEstimate, demandBHours } = shared.numbers;

  return {
    ...texts,
    lang,
    name: shared.name,
    siteUrl: shared.siteUrl,
    contact: shared.contact,
    certifications: shared.certifications,
    order: shared.order,
    chart: {
      ...texts.chart,
      items: [
        { estimated: demandAEstimate, delivered: demandAHours },
        { estimated: demandBEstimate, delivered: demandBHours },
      ],
    },
    jobs: shared.jobs.map((job) => {
      const { clients: clientRoles, ...jobTexts } = texts.jobs[job.id];
      return {
        id: job.id,
        company: job.company,
        ...jobTexts,
        period: period(job),
        modality: ui.remote,
        ...(job.clients && {
          clients: job.clients.map((client) => ({
            role: clientRoles[client.id],
            company: client.company,
            period: period(client),
          })),
        }),
      };
    }),
    earlier: shared.earlier.map((job) => ({
      company: job.company,
      ...texts.earlier[job.id],
      period: period(job),
    })),
    projects: shared.projects.map((project) => ({ ...project, ...texts.projects[project.id] })),
    skills: Object.entries(texts.skills).map(([id, group]) => ({ id, ...group })),
  };
}

function readJson(name) {
  return JSON.parse(readFileSync(new URL(`${name}.json`, CONTENT_DIR), 'utf8'));
}

function mapStrings(value, fn) {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, fn));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, mapStrings(v, fn)]));
  }
  return value;
}
