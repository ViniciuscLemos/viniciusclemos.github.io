import { UI, startingLang } from './i18n.js';
import { FEATURED, MORE } from './projects.js';

// Someone types viniciusclemos.github.io/trail, or the name of the repo, because that's how
// the other projects on Pages work. When the address names a project, go to it
function projectAt(path) {
  const parts = path.toLowerCase().split('/').map((part) => part.replace(/\.html$/, '')).filter(Boolean);
  const named = (project) => [project.id, project.name, project.repo.split('/').pop()]
    .some((name) => name && parts.includes(name.toLowerCase()));
  const featured = FEATURED.find(named);
  if (featured) return `/${location.search}#${featured.id}`;
  return MORE.find(named)?.repo;
}

const found = projectAt(location.pathname);
if (found) {
  // replace, so the back button doesn't land here and get sent forward again
  location.replace(found);
} else {
  let saved = null;
  try {
    saved = localStorage.getItem('lang');
  } catch {
    // a private tab without storage
  }
  const lang = startingLang(location.search, saved);
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = `${UI[lang].lostTitle} · Vinicius Lemos`;
  document.getElementById('lost-title').textContent = UI[lang].lostTitle;
  document.getElementById('lost-text').textContent = UI[lang].lostText;
  document.getElementById('lost-home').textContent = UI[lang].seeProjects;
}
