const PAR_PAGE = 16;
const liste = document.querySelector('.vehicules');
const cartes = [...liste.children];
const tri = document.querySelector('[name=tri]');
const compte = document.querySelector('.compte');
const rien = document.querySelector('.rien');
const pages = document.querySelector('.pages');
const recherche = document.querySelector('.chercher input');
const rayons = [...document.querySelectorAll('[data-rayon]')];
const simple = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const params = new URLSearchParams(location.search);
let rayon = rayons.some((a) => a.dataset.rayon === params.get('rayon')) ? params.get('rayon') : '';
let page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
recherche.value = params.get('q') || '';
if ([...tri.options].some((o) => o.value === params.get('tri'))) tri.value = params.get('tri');

const tris = { moins: (a, b) => a.dataset.prix - b.dataset.prix, plus: (a, b) => b.dataset.prix - a.dataset.prix, recent: (a, b) => a.dataset.recent - b.dataset.recent, nom: (a, b) => a.dataset.nom.localeCompare(b.dataset.nom, 'fr', { numeric: true }) };
function montrer() {
  const mots = simple(recherche.value).split(' ').filter(Boolean);
  // Un article sans prix vaut 0 : il passe à la fin, jamais en tête des moins chers.
  const sansPrix = (c) => /plus|moins/.test(tri.value) && c.dataset.prix === '0';
  const ordre = [...cartes].sort((a, b) => sansPrix(a) - sansPrix(b) || tris[tri.value](a, b));
  liste.append(...ordre);
  const gardes = ordre.filter((c) => (!rayon || c.dataset.cat.split(' ').includes(rayon)) && mots.every((m) => c.dataset.nom.includes(m)));
  const total = Math.ceil(gardes.length / PAR_PAGE);
  page = Math.min(page, total || 1);
  const debut = (page - 1) * PAR_PAGE;
  const vus = new Set(gardes.slice(debut, debut + PAR_PAGE));
  for (const c of cartes) c.hidden = !vus.has(c);
  compte.textContent = total > 1 ? `Affichage de ${debut + 1}–${debut + vus.size} sur ${gardes.length} résultats` : `${gardes.length} résultat${gardes.length > 1 ? 's' : ''}`;
  rien.hidden = gardes.length > 0;
  rayons.forEach((a) => { if (a.dataset.rayon === rayon) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const bouton = (n, t, nom) => `<button type="button" data-page="${n}" aria-label="${nom}"${n === page ? ' aria-current="page"' : ''}>${t}</button>`;
  // Comme l'ancien site : les trois premières pages, celles autour, les trois dernières.
  let numeros = '';
  for (let n = 1, avant = 0; n <= total; n++) if (n <= 3 || n > total - 3 || Math.abs(n - page) <= 3) { numeros += `${n - avant > 1 ? '<span>…</span>' : ''}${bouton(n, n, `Page ${n}`)}`; avant = n; }
  pages.innerHTML = total < 2 ? '' : `${page > 1 ? bouton(page - 1, '←', 'Page précédente') : ''}${numeros}${page < total ? bouton(page + 1, '→', 'Page suivante') : ''}`;
  const url = new URLSearchParams(Object.entries({ q: recherche.value, rayon, tri: tri.value === 'plus' ? '' : tri.value, page: page > 1 ? page : '' }).filter(([, v]) => v));
  history.replaceState(null, '', url.size ? `?${url}` : location.pathname);
}
const depuisLeDebut = () => { page = 1; montrer(); };
tri.addEventListener('change', depuisLeDebut);
recherche.addEventListener('input', () => { rayon = ''; depuisLeDebut(); });
recherche.form.addEventListener('submit', (ev) => ev.preventDefault());
for (const a of rayons) a.addEventListener('click', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  rayon = rayon === a.dataset.rayon ? '' : a.dataset.rayon;
  recherche.value = '';
  depuisLeDebut();
});
pages.addEventListener('click', (ev) => {
  const n = Number(ev.target.dataset.page);
  if (!n) return;
  page = n;
  montrer();
  document.querySelector('.etalage').scrollIntoView();
});
montrer();
