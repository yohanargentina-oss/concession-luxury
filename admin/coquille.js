// Le cadre des réglages, rangé comme l'admin de WordPress : une barre en haut, le menu à gauche, la page à droite.
// Même fichier dans les deux sites (moto et auto) : outils/partager.mjs recopie le dossier admin/ de l'un à l'autre.
// Aucun nom de classe en « reg » : les bloqueurs de publicité cachent .reg, .reg-menu… et l'admin devient une page blanche.
import { ICONES } from './icones.js';

const retenir = (ev) => ev.preventDefault();
const PAS_ENREGISTRE = 'Vos changements ne sont pas encore enregistrés.';

export function creerCoquille({ zone, site, logo, base, e, aller }) {
  let observateur;
  const dire = (texte, erreur) => {
    const m = zone.querySelector('.enregistrer .message');
    if (m) { m.textContent = texte; m.classList.toggle('info', !erreur); }
  };
  const garde = (oui) => (oui ? addEventListener : removeEventListener)('beforeunload', retenir);
  const sale = () => { zone.dataset.sale = '1'; garde(true); dire(PAS_ENREGISTRE); };
  const propre = () => { delete zone.dataset.sale; garde(false); if (zone.querySelector('.enregistrer .message')?.textContent === PAS_ENREGISTRE) dire(''); };
  const peutQuitter = () => !zone.dataset.sale || confirm('Vos changements ne sont pas enregistrés. Voulez-vous quand même quitter cette page ?');
  const partir = (cle) => { if (peutQuitter()) aller(cle); };

  // Avant d'entrer : le logo et une carte au milieu, comme la connexion de WordPress.
  function entree(html) {
    propre();
    observateur?.disconnect();
    zone.innerHTML = `<div class="reg-entree"><img class="reg-logo" src="${e(logo)}" alt="${e(site)}">${html}<p class="reg-retour"><a href="${base}/">Aller sur le site ${e(site)}</a></p></div>`;
    return zone.querySelector('form');
  }

  // groupes : [[titre ou '', [[cle, libellé, icône], …]], …]
  function monter({ groupes, qui = '', gestes = [] }) {
    // Au téléphone, la barre du haut est trop étroite : la connexion passe en bas du menu.
    const compte = `<div class="reg-qui">${qui ? `<p>${qui}</p>` : ''}${gestes.map(([t, , k]) => `<button type="button" data-compte="${k}">${t}</button>`).join('')}</div>`;
    zone.innerHTML = `<div class="reg"><header class="reg-haut">
      <button type="button" class="reg-burger" aria-expanded="false" aria-controls="reg-menu">${ICONES.menu}<span>Menu</span></button>
      <a class="reg-site" href="${base}/" target="_blank" rel="noopener">${ICONES.site}<b>${e(site)}</b><span>Voir le site</span></a>
      ${compte}</header>
      <nav class="reg-menu" id="reg-menu" aria-label="Réglages">${groupes.map(([titre, liste]) => `${titre ? `<p>${titre}</p>` : ''}<ul>${liste.map(([k, t, icone]) => `<li><button type="button" data-onglet="${k}">${ICONES[icone || k] || ''}<span>${t}</span></button></li>`).join('')}</ul>`).join('')}${compte}</nav>
      <div class="reg-corps"></div></div>`;
    const cadre = zone.firstElementChild;
    const burger = cadre.querySelector('.reg-burger');
    const plier = (ouvert) => { if (ouvert) cadre.querySelector('.reg-menu').scrollTop = 0; cadre.classList.toggle('ouvert', ouvert); burger.setAttribute('aria-expanded', ouvert); };
    cadre.addEventListener('click', (ev) => {
      if (ev.target.closest('.reg-burger')) { plier(!cadre.classList.contains('ouvert')); return; }
      const b = ev.target.closest('[data-onglet],[data-aller]');
      if (b) { plier(false); partir(b.dataset.onglet || b.dataset.aller); return; }
      const geste = ev.target.closest('[data-compte]');
      if (geste) { if (peutQuitter()) gestes.find((g) => g[2] === geste.dataset.compte)[1](); return; }
      const vers = ev.target.closest('[data-section]');
      if (vers) cadre.querySelectorAll('.panneau section')[vers.dataset.section]?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      else if (cadre.classList.contains('ouvert') && !ev.target.closest('.reg-menu')) plier(false);
    });
  }

  // Une page longue montre ses parties en haut : on y va d'un clic au lieu de tout faire défiler.
  function sommaire(panneau, nav) {
    const titres = [...panneau.querySelectorAll('section')].map((s) => s.querySelector('h2')?.textContent.trim() || s.querySelector('summary')?.textContent.trim() || '');
    const html = titres.filter(Boolean).length < 3 ? '' : titres.map((t, i) => (t ? `<button type="button" data-section="${i}">${e(t)}</button>` : '')).join('');
    if (nav.dataset.fait !== html) { nav.innerHTML = html; nav.dataset.fait = html; nav.hidden = !html; }
  }

  function page(cle, { titre, voir = '', barre = true }) {
    propre();
    observateur?.disconnect();
    zone.querySelectorAll('.reg-menu [data-onglet]').forEach((b) => { if (b.dataset.onglet === cle) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const corps = zone.querySelector('.reg-corps');
    corps.innerHTML = `<div class="reg-tete"><div class="reg-titre"><h1>${titre}</h1>${voir ? `<a href="${base}/${voir === '/' ? '' : voir}" target="_blank" rel="noopener">Voir la page sur le site</a>` : ''}</div>
      <div class="enregistrer"><p class="message info" role="status"></p><button class="bouton" type="button" ${barre ? '' : 'hidden'}>Enregistrer</button></div>
      <nav class="sommaire" aria-label="Les parties de cette page" hidden></nav></div>
      <div class="panneau" data-page="${cle}"><p class="attente">Un instant…</p></div>`;
    document.title = `${corps.querySelector('h1').textContent} – ${site}`;
    scrollTo(0, 0);
    const panneau = corps.querySelector('.panneau');
    const nav = corps.querySelector('.sommaire');
    let prevu = 0;
    observateur = new MutationObserver(() => { cancelAnimationFrame(prevu); prevu = requestAnimationFrame(() => sommaire(panneau, nav)); });
    observateur.observe(panneau, { childList: true, subtree: true });
    return panneau;
  }

  // Le petit nombre rouge à côté d'une page du menu, comme les commentaires en attente de WordPress.
  function pastille(cle, n) {
    const b = zone.querySelector(`.reg-menu [data-onglet="${cle}"]`);
    if (!b) return;
    b.querySelector('.pastille')?.remove();
    if (n > 0) b.insertAdjacentHTML('beforeend', `<span class="pastille">${n}<span class="vh"> en attente</span></span>`);
  }

  // aFaire : [[phrase, page, texte du bouton]] ; raccourcis : [[page, libellé, ce qu'on y fait]] ; etats : [[nom, oui ou non]]
  function tableau(panneau, { aFaire, raccourcis, etats = [] }) {
    panneau.innerHTML = `<div class="formulaire large reg-bord">
      <section><h2>À faire</h2>${aFaire.length ? `<ul class="reg-liste">${aFaire.map(([t, k, b]) => `<li><p>${t}</p><button type="button" class="bouton calme" data-aller="${k}">${b}</button></li>`).join('')}</ul>` : '<p>Tout est à jour. Rien n’attend votre réponse.</p>'}</section>
      <section><h2>Que voulez-vous faire ?</h2><ul class="reg-tuiles">${raccourcis.map(([k, t, d, icone]) => `<li><button type="button" data-aller="${k}">${ICONES[icone || k] || ''}<b>${t}</b><span>${d}</span></button></li>`).join('')}</ul></section>
      ${etats.length ? `<section><h2>Ce qui est ouvert sur le site</h2><ul class="reg-etats">${etats.map(([t, oui]) => `<li class="${oui ? 'active' : ''}"><b>${t}</b><span>${oui ? 'Ouvert' : 'Fermé'}</span></li>`).join('')}</ul><button type="button" class="bouton calme" data-aller="modules">Ouvrir ou fermer une partie du site</button></section>` : ''}</div>`;
  }

  return { dire, sale, propre, peutQuitter, entree, monter, page, pastille, tableau };
}
