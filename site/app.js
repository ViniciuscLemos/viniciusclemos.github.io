import { UI, startingLang } from './i18n.js';
import { FEATURED, MORE, TAGS } from './projects.js';

document.documentElement.classList.add('js');

const el = (tag, props = {}, ...children) => {
  // dataset can't be assigned whole, only filled in
  const { dataset, ...rest } = props;
  const node = Object.assign(document.createElement(tag), rest);
  if (dataset) Object.assign(node.dataset, dataset);
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
};

// the visitor's choice is a nicety: a private tab without storage just doesn't remember it
const saved = (() => {
  try {
    return localStorage.getItem('lang');
  } catch {
    return null;
  }
})();
let lang = startingLang(location.search, saved);
const t = (key) => UI[lang][key];
// a project with its texts in the current language
const local = (project) => (lang === 'pt' ? { ...project, ...project.pt } : project);

// "Java 21 / Spring Boot 4 / PostgreSQL", the way it would be written in a notebook
const stackLine = (stack) => el('p', { className: 'stack' }, stack.join(' / '));

// on paper there's nothing to click, so each project carries its addresses written out.
// Only the print styles show them
const printedLinks = (p) =>
  el('p', { className: 'printed' }, ...[p.live, p.repo].filter(Boolean).map((url) => el('a', { href: url }, url.replace(/^https:\/\/|\/$/g, ''))));

function card(project, index) {
  const p = local(project);
  const status = p.status ? el('span', { className: 'status' }, `[${t(p.status)}]`) : null;
  const img = el('img', { src: p.image, alt: p.alt, loading: 'lazy', decoding: 'async', width: 1280, height: 720 });
  const item = el(
    'li',
    { className: 'reveal', dataset: { tags: p.tags.join(' '), id: p.id } },
    el(
      'article',
      { className: 'card' },
      el('div', { className: 'shot' }, img),
      el(
        'div',
        { className: 'body' },
        el('span', { className: 'number' }, String(index + 1).padStart(2, '0')),
        // a button, not a link: it opens the details here, the links to leave are inside
        el('h3', {}, el('button', { type: 'button', className: 'open', onclick: () => openProject(project) }, p.name), status),
        el('p', { className: 'tagline' }, p.tagline),
        stackLine(p.stack),
        printedLinks(p),
      ),
    ),
  );
  // cards in the same row come in one after the other instead of all at once
  item.style.setProperty('--delay', `${(index % 3) * 0.08}s`);
  return item;
}

function moreItem(project) {
  return el(
    'li',
    { className: 'reveal' },
    el(
      'a',
      { href: project.repo, target: '_blank', rel: 'noopener' },
      el('strong', {}, project.name),
      el('span', {}, lang === 'pt' ? project.whatPt : project.what),
      el('small', {}, project.stack),
    ),
  );
}

// the address that opens this project directly, to paste in a message. The words come back
// after a moment, and the status line says it for screen readers
function copyLink(project) {
  const button = el('button', { type: 'button', className: 'button ghost' }, t('copyLink'));
  const said = el('span', { className: 'sr-only', role: 'status' });
  copies(button, said, () => `${location.origin}${location.pathname}${lang === 'pt' ? '?lang=pt' : ''}#${project.id}`, 'copyLink', 'copied');
  return el('span', {}, button, said);
}

// puts the text on the clipboard and says so on the button for two seconds. Without a
// clipboard (an old browser, or not allowed) nothing happens: the link or the address is on screen
function copies(button, said, text, label, done) {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text());
      button.textContent = t(done);
      said.textContent = t(done);
      setTimeout(() => {
        button.textContent = t(label);
        said.textContent = '';
      }, 2000);
    } catch {
      // nothing to do
    }
  });
}

// the email link needs a mail app set up, and on a lot of work computers there's none: clicking
// it does nothing. Copying the address works anywhere
const email = document.getElementById('email');
copies(document.getElementById('copy-email'), document.getElementById('copy-email-status'), () => email.textContent.trim(), 'copyEmail', 'emailCopied');

// the projects the grid shows now (the filter counts), in order, to walk through them
// without closing the details
const showing = () => FEATURED.filter((p) => (current === 'all' || p.tags.includes(current)) && matches(p, query));

// lower case and without accents, so "migracao" finds "migração"
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// the search looks in everything written about a project, in both languages, so "postgres",
// "QR code" or "agendamento" all work. Every word has to be there, in any order
export function matches(project, search) {
  const words = plain(search ?? '').split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const { pt = {} } = project;
  const text = plain([
    project.name, project.tagline, project.description, ...project.highlights, ...project.stack,
    pt.tagline, pt.description, ...(pt.highlights ?? []),
  ].filter(Boolean).join(' '));
  return words.every((word) => text.includes(word));
}

function step(project, by) {
  const list = showing();
  const at = list.findIndex((p) => p.id === project.id);
  return list.length > 1 && at !== -1 ? list[(at + by + list.length) % list.length] : null;
}

function neighbours(project) {
  const before = step(project, -1);
  const after = step(project, 1);
  if (!before || !after) return null;
  // the details are drawn again, so the focus goes to the same button in the new ones
  const go = (other, label, side) =>
    el('button', {
      type: 'button',
      className: `button ghost ${side}`,
      onclick: () => {
        openProject(other);
        dialog.querySelector(`.neighbours .${side}`)?.focus();
      },
    }, `${label}: ${local(other).name}`);
  return el('nav', { className: 'neighbours', ariaLabel: t('otherProjects') }, go(before, t('previous'), 'before'), go(after, t('next'), 'after'));
}

// the details of one project, in a <dialog>: the browser already handles Esc, keeps the
// focus inside and gives it back to the card when it closes
// "3 days ago" / "há 3 dias", from the last push GitHub has for the repository
export function ago(iso, now = Date.now(), language = 'en') {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  const words = new Intl.RelativeTimeFormat(language === 'pt' ? 'pt-BR' : 'en', { numeric: 'auto' });
  if (days < 30) return words.format(-days, 'day');
  if (days < 365) return words.format(-Math.floor(days / 30), 'month');
  return words.format(-Math.floor(days / 365), 'year');
}

// asked once per repository per visit; the public API allows 60 an hour, plenty for one person
const pushed = new Map();
function lastPush(repo) {
  const path = new URL(repo).pathname;
  if (!pushed.has(path)) {
    pushed.set(path, fetch(`https://api.github.com/repos${path}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => r?.pushed_at ?? null)
      .catch(() => null));
  }
  return pushed.get(path);
}

// "TypeScript 81% · CSS 12% · HTML 7%" from GitHub's bytes per language: the three biggest,
// leaving out what doesn't reach 1%, so a stray shell script doesn't look like part of the stack
export function languageShare(bytes) {
  const entries = Object.entries(bytes ?? {}).filter(([, n]) => Number.isFinite(n) && n > 0);
  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  return entries
    .map(([name, n]) => [name, Math.round((n / total) * 100)])
    .filter(([, percent]) => percent >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, percent]) => `${name} ${percent}%`)
    .join(' · ');
}

const languages = new Map();
function repoLanguages(repo) {
  const path = new URL(repo).pathname;
  if (!languages.has(path)) {
    languages.set(path, fetch(`https://api.github.com/repos${path}/languages`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => (r && typeof r === 'object' ? languageShare(r) : ''))
      .catch(() => ''));
  }
  return languages.get(path);
}

const dialog = document.getElementById('project-dialog');
let shown = null;

// the arrow keys do the same, unless the focus is somewhere they mean something else
document.addEventListener('keydown', (event) => {
  if (!dialog.open || !shown || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  if (event.target.closest?.('input, textarea')) return;
  const other = step(shown, event.key === 'ArrowLeft' ? -1 : 1);
  if (other) openProject(other);
});

function openProject(project, { push = true } = {}) {
  shown = project;
  const p = local(project);
  const links = el(
    'div',
    { className: 'actions' },
    p.live ? el('a', { className: 'button', href: p.live, target: '_blank', rel: 'noopener' }, t('live')) : null,
    el('a', { className: 'button ghost', href: p.repo, target: '_blank', rel: 'noopener' }, t('code')),
    copyLink(project),
  );
  dialog.querySelector('.dialog-body').replaceChildren(
    el('img', { src: p.image, alt: p.alt, width: 1280, height: 720 }),
    el(
      'div',
      { className: 'dialog-text' },
      el('h2', { id: 'dialog-title' }, p.name, p.status ? el('span', { className: 'status' }, `[${t(p.status)}]`) : null),
      el('p', { className: 'tagline' }, p.tagline),
      el('p', {}, p.description),
      el('h3', {}, t('interesting')),
      el('ul', { className: 'highlights' }, ...p.highlights.map((h) => el('li', {}, h))),
      stackLine(p.stack),
      languagesLine(project),
      updatedLine(project),
      // only the ones on Render's free plan sleep; GitHub Pages answers right away
      p.live?.includes('onrender.com') ? el('p', { className: 'note' }, t('wakeUp')) : null,
      links,
      neighbours(project),
    ),
  );
  // #trail in the address opens trail directly, so a project can be shared
  if (push && location.hash !== `#${project.id}`) history.pushState(null, '', `${location.search}#${project.id}`);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

// empty until GitHub answers, and stays empty if it doesn't: the rest of the dialog doesn't wait
function updatedLine(project) {
  const line = el('p', { className: 'updated' });
  lastPush(project.repo).then((iso) => {
    if (iso && shown === project) line.textContent = t('updated')(ago(iso, Date.now(), lang));
  });
  return line;
}

// same idea: filled in when GitHub answers, and the stack line above is enough if it doesn't
function languagesLine(project) {
  const line = el('p', { className: 'languages' });
  repoLanguages(project.repo).then((share) => {
    if (share && shown === project) line.textContent = t('languages')(share);
  });
  return line;
}

dialog.addEventListener('close', () => {
  shown = null;
  if (FEATURED.some((p) => `#${p.id}` === location.hash)) history.pushState(null, '', location.pathname + location.search);
});
// a click on the dark area around the box closes it
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

function fromAddress() {
  const project = FEATURED.find((p) => `#${p.id}` === location.hash);
  if (project) openProject(project, { push: false });
  else if (dialog.open) dialog.close();
}
addEventListener('popstate', fromAddress);

// filter by what it's made with. Hidden cards leave the grid, and the ones that stay slide
// into their new place (the FLIP trick: measure, change, then animate from the old spot)
const grid = document.getElementById('project-grid');
const count = document.getElementById('filter-count');
// the filter lives in the address too (?tag=java), so "just the Java ones" can be sent as a link
const fromLink = new URLSearchParams(location.search).get('tag');
let current = TAGS.some(([tag]) => tag === fromLink) ? fromLink : 'all';
// a word to look for in the projects, kept in the address as ?q= like the tag
const search = document.getElementById('project-search');
let query = (new URLSearchParams(location.search).get('q') ?? '').slice(0, 60);
search.value = query;
search.addEventListener('input', () => {
  query = search.value;
  filter(current);
});
const buttons = TAGS.map(([tag]) => el('button', { type: 'button', dataset: { tag }, onclick: () => filter(tag) }));

// changes one ?key= in the address and keeps the rest (the other key and an open #project)
function setQuery(key, value) {
  const params = new URLSearchParams(location.search);
  if (value) params.set(key, value);
  else params.delete(key);
  const query = params.toString();
  history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
}

function filter(tag, { animate = true } = {}) {
  current = tag;
  setQuery('tag', tag === 'all' ? null : tag);
  setQuery('q', query.trim() || null);
  const items = [...grid.children];
  const before = new Map(items.map((li) => [li, li.getBoundingClientRect()]));
  let visible = 0;
  for (const li of items) {
    const project = FEATURED.find((p) => p.id === li.dataset.id);
    const match = (tag === 'all' || li.dataset.tags.split(' ').includes(tag)) && matches(project, query);
    li.hidden = !match;
    if (match) visible++;
  }
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tag === tag)));
  const narrowed = tag !== 'all' || query.trim();
  count.textContent = !narrowed ? '' : visible ? t('shownOf')(visible, items.length) : t('noMatch');
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const li of items) {
    if (li.hidden) continue;
    const old = before.get(li);
    const now = li.getBoundingClientRect();
    const was = old.width ? old : null;
    li.animate(
      was
        ? [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }]
        : [{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }],
      { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
    // a card that comes back after the scroll animation already ran shouldn't stay invisible
    li.classList.add('in');
  }
}

// reveal on scroll: each element animates once, the first time it shows up
const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      reveal.unobserve(entry.target);
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);

// everything that has words: the fixed text marked with data-i18n, the cards, the list, the
// filter and an open project. Switching language redraws it in place, without animating again
function render({ first = false } = {}) {
  const words = UI[lang];
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = words.title;
  document.querySelector('meta[name=description]').content = words.description;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = words[node.dataset.i18n];
  });
  document.querySelectorAll('[data-i18n-label]').forEach((node) => {
    node.setAttribute('aria-label', words[node.dataset.i18nLabel]);
  });
  search.placeholder = words.searchHint;
  const toggle = document.getElementById('lang');
  toggle.textContent = words.langButton;
  toggle.setAttribute('aria-label', words.langLabel);
  toggle.lang = lang === 'pt' ? 'en' : 'pt';

  TAGS.forEach(([, en, pt], i) => {
    buttons[i].textContent = lang === 'pt' ? pt : en;
  });
  // the cards that already slid in stay put; the ones still below wait for the scroll
  const moreList = document.getElementById('more-list');
  const seen = (list) => !first && list.firstElementChild?.classList.contains('in');
  const [cardsSeen, moreSeen] = [seen(grid), seen(moreList)];
  const cards = FEATURED.map(card);
  const more = MORE.map(moreItem);
  grid.replaceChildren(...cards);
  moreList.replaceChildren(...more);
  cards.forEach((node) => (cardsSeen ? node.classList.add('in') : reveal.observe(node)));
  more.forEach((node) => (moreSeen ? node.classList.add('in') : reveal.observe(node)));
  filter(current, { animate: false });
  if (shown) openProject(shown, { push: false });
}

document.getElementById('filters').append(...buttons);
document.getElementById('lang').addEventListener('click', () => {
  lang = lang === 'pt' ? 'en' : 'pt';
  try {
    localStorage.setItem('lang', lang);
  } catch {
    // nothing to do, it just won't be remembered
  }
  // a ?lang= in the address would win on the next visit, so it follows the switch
  if (new URLSearchParams(location.search).has('lang')) {
    setQuery('lang', lang);
  }
  render();
});

render({ first: true });
fromAddress();
document.querySelectorAll('.reveal').forEach((node) => reveal.observe(node));

// the progress line and the header border both read the scroll, so one listener updates
// them once per frame
const root = document.documentElement;
const header = document.querySelector('.top');
let queued = false;
function onScroll() {
  queued = false;
  const max = root.scrollHeight - innerHeight;
  root.style.setProperty('--progress', max > 0 ? (scrollY / max).toFixed(4) : '0');
  header.classList.toggle('scrolled', scrollY > 8);
}
addEventListener('scroll', () => {
  if (!queued) {
    queued = true;
    requestAnimationFrame(onScroll);
  }
}, { passive: true });
onScroll();

// the menu link of the section on screen gets underlined
const links = new Map([...document.querySelectorAll('nav a')].map((a) => [a.getAttribute('href').slice(1), a]));
const spy = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      links.forEach((a) => a.classList.remove('active'));
      links.get(entry.target.id)?.classList.add('active');
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));
