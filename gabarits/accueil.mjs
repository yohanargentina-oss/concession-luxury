// La promo du moment, les blocs de l'accueil et le déstockage.
// Ce fichier sert deux fois : pour construire la page, et pour l'aperçu de la page de réglages.
// L'aperçu montre donc exactement ce qui sera en ligne.

export const e = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const milliers = (n, sep) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
export const prix = (n) => (n > 0 ? `$${milliers(n, '\u00a0')}` : '');
// L'ancien site écrit les prix avec des points sur l'accueil et le déstockage.
export const prixPromo = (n) => (n > 0 ? `${milliers(n, '.')}$` : '');
export const prixDestockage = (n) => (n > 0 ? `$${milliers(n, '.')}` : '');

const externe = (lien) => /^https?:\/\//i.test(lien);

// Ce que la page de réglages enregistre se lit ici : le site n'a pas besoin d'être reconstruit pour le montrer.
export const DEPOT = 'https://raw.githubusercontent.com/yohanargentina-oss/concession-luxury/main';

// Un lien du site ou en https, rien d'autre : le contenu vient d'un formulaire.
export function adresse(lien, base) {
  const l = String(lien ?? '').trim();
  if (!l) return '';
  if (/^https:\/\//i.test(l)) return l;
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(l)) return '';
  const chemin = l.replace(/^\/+/, '');
  return `${chemin.startsWith('images/reglages/') ? DEPOT : base}/${chemin}`;
}

// « xxx-1280.webp » existe aussi en 480 px ; une image envoyée par les réglages n'a qu'une taille.
export function image(src, { base, alt = '', tailles = '100vw', classe = '', l, h, tot = false } = {}) {
  const source = String(src ?? '');
  if (!source) return '';
  const url = source.startsWith('blob:') || source.startsWith('data:image/') ? source : adresse(source, base);
  const jeu = tailles && /-1280\.webp$/.test(url)
    ? ` srcset="${e(url.replace('-1280.webp', '-480.webp'))} 480w, ${e(url)} 1280w" sizes="${e(tailles)}"` : '';
  const dims = l && h ? ` width="${l}" height="${h}"` : '';
  return `<img src="${e(url)}"${jeu}${dims} alt="${e(alt)}"${classe ? ` class="${classe}"` : ''}${tot ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

const paragraphes = (t) => String(t ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => `<p class="or">${e(p)}</p>`).join('');

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export function dateLongue(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${+m[3] === 1 ? '1er' : +m[3]} ${MOIS[+m[2] - 1]} ${m[1]}` : '';
}

const deuxPrix = (v, ecrire) => {
  const remise = v.ancienPrix > v.prix && v.prix > 0;
  return `<p class="promo-prix">${remise ? `<s><span class="vh">Ancien prix : </span>${ecrire(v.ancienPrix)}</s>` : ''}<strong>${ecrire(v.prix)}</strong></p>`;
};

export function promo(p, base) {
  const vehicules = (p?.vehicules || []).filter((v) => v.nom);
  if (!p?.actif || !vehicules.length) return '';
  const fin = dateLongue(p.jusquau);
  const cartes = vehicules.map((v, i) => {
    const lien = adresse(v.lien, base);
    const corps = `
        <div class="cadre-image">${image(v.image, { base, alt: v.nom, tailles: '', tot: i === 0 })}</div>
        <div class="cadre-texte"><h3 class="or">${e(v.nom)}</h3>${deuxPrix(v, prixPromo)}</div>`;
    return lien ? `<a class="cadre" href="${e(lien)}">${corps}</a>` : `<div class="cadre">${corps}</div>`;
  }).join('');
  return `
  <section class="promo" id="promo" ${/^\d{4}-\d{2}-\d{2}$/.test(p.jusquau || '') ? `data-fin="${p.jusquau}"` : ''}>
    <div class="boite">
      <h2 class="gros or">${e(p.titre || 'PROMO Du moment')}</h2>${fin ? `<p class="promo-fin or">Jusqu’au ${fin}</p>` : ''}
      ${cartes}
    </div>
  </section>`;
}

export function blocs(liste, base) {
  return (liste || []).filter((b) => b.actif && (b.titre || b.texte || b.image)).map((b) => {
    const lien = adresse(b.bouton?.lien, base);
    return `
  <section class="bloc"><div class="boite"><div class="cadre ${b.cote === 'droite' ? 'image-droite' : ''} ${b.image ? '' : 'sans-image'}">
      ${b.image ? `<div class="cadre-image">${image(b.image, { base, alt: b.imageAlt || b.titre, tailles: '' })}</div>` : ''}
      <div class="cadre-texte">
        ${b.titre ? `<h2 class="or">${e(b.titre)}</h2>` : ''}${paragraphes(b.texte)}
        ${lien && b.bouton.texte ? `<a class="bouton" href="${e(lien)}"${externe(lien) ? ' rel="noopener" target="_blank"' : ''}>${e(b.bouton.texte)}</a>` : ''}
      </div>
  </div></div></section>`;
  }).join('');
}

export function destockage(liste, base) {
  return (liste || []).filter((v) => v.nom || v.image).map((v, i) => {
    const vendu = v.vendu ? '<p class="vendu or">vendu</p>' : '';
    const titre = v.vendu && /^vendu$/i.test(String(v.nom).trim()) ? '' : `<h2 class="or">${e(v.nom)}</h2>`;
    return `
  <li class="cadre"><div class="cadre-image">${image(v.image, { base, alt: v.vendu ? 'Véhicule vendu' : v.nom, tailles: '(max-width: 767px) 100vw, 450px', tot: i === 0 })}</div>
    <div class="cadre-texte">${titre}${vendu || deuxPrix(v, prixDestockage)}</div></li>`;
  }).join('');
}
