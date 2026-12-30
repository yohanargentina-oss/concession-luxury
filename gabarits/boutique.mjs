// Les cartes et les fiches de la boutique.
// Ce fichier sert deux fois : pour construire les pages, et dans le navigateur, quand les réglages ont changé
// un article depuis la dernière mise en ligne. Les deux montrent donc exactement la même chose.
import { adresse, e, image, prix } from './accueil.mjs?v=d6a2e3d6';

export const PAR_PAGE = 16;
export const ORDRE = ['Services', 'Compacts', 'Coupés', 'Gang', 'Off Road', 'Muscle', 'Sedans', 'Sports', 'Sports Classics', 'Super', 'SUVs', 'Vans', 'Véhicules limités', 'NEWS VÉHICULES', 'Remorques', 'Packs', 'Électriques', 'Véhicules Saisonniers', 'Drift'];
export const rang = (n) => (ORDRE.includes(n) ? ORDRE.indexOf(n) : ORDRE.length);
export const cle = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Une photo de l'ancien site est un nom sans fin, en deux tailles. Une photo envoyée par les réglages est un fichier complet.
const complete = (src) => /\.(webp|jpe?g|png)$/i.test(src);
export const grande = (src) => (complete(src) ? src : `${src}-1280.webp`);
export const petite = (src) => (complete(src) ? src : `${src}-480.webp`);
export const photo = (p, n = 0) => (p.images[n] ? grande(p.images[n].src) : 'images/marque/logo-1280.webp');

const u = (chemin, base) => adresse(chemin, base) || `${base}/`;

// Les changements des réglages posés sur la liste de base. Les articles nouveaux passent devant, les plus récents d'abord.
// `ajout` marque un article qui ne vient que des réglages : s'il n'y est plus, il n'est plus en vente.
export function appliquer(liste, changes) {
  const c = changes || {};
  const connus = new Set(liste.map((p) => p.id));
  const neufs = Object.values(c).filter((x) => x && !x.retire && !connus.has(x.id))
    .sort((a, b) => String(b.maj).localeCompare(String(a.maj))).map((x) => ({ ...x, ajout: true }));
  return [...neufs, ...liste.flatMap((p) => {
    if (Object.hasOwn(c, p.id)) return c[p.id].retire ? [] : [{ ...p, ...c[p.id] }];
    return p.ajout && changes ? [] : [p];
  })];
}

export const similaires = (p, liste) => liste.filter((x) => x.id !== p.id && x.categories.some((c) => p.categories.includes(c))).slice(0, 3);

export const carte = (p, i, { base, lien = `produit/${p.id}/` }) => `
<li class="vehicule"${p.ajout ? ' data-ajout' : ''} data-nom="${e(cle(p.nom).replace(/-/g, ' '))}" data-prix="${p.prix}" data-cat="${p.categories.map(cle).join(' ')}"${i < PAR_PAGE ? '' : ' hidden'}>
  <a href="${u(lien, base)}">
    ${image(photo(p), { base, alt: '', tailles: '(max-width: 767px) 50vw, 400px', l: p.images[0]?.l, h: p.images[0]?.h })}
    <span class="vehicule-nom">${e(p.nom)}</span><span class="vehicule-prix">${p.ancienPrix > p.prix ? `<s>${prix(p.ancienPrix)}</s> ` : ''}${prix(p.prix)}</span>
  </a>
</li>`;

export const fil = (base, ...l) => `<nav class="fil" aria-label="Fil d’Ariane"><a href="${u('', base)}">Accueil</a>${l.map(([t, c]) => ` / ${c ? `<a href="${u(c, base)}">${e(t)}</a>` : e(t)}`).join('')}</nav>`;

export function fiche(p, { base, loupe }) {
  const rayon = p.categories.at(-1);
  return `
<article class="fiche"${p.ajout ? ' data-ajout' : ''}>
  <div class="fiche-photos">
    <div class="fiche-grande">${image(photo(p), { base, alt: p.nom, tailles: '(max-width: 767px) 100vw, 1280px', l: p.images[0]?.l, h: p.images[0]?.h, tot: true })}<button type="button" class="agrandir" aria-label="Voir la photo en grand">${loupe}</button></div>
    ${p.images.length > 1 ? `<ul>${p.images.map((x, i) => `<li><button type="button" data-src="${u(grande(x.src), base)}" aria-label="Voir la photo ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${u(petite(x.src), base)}" alt="" loading="lazy"></button></li>`).join('')}</ul>` : ''}
  </div>
  <div class="fiche-texte">
    ${fil(base, ...(rayon ? [[rayon, `boutique/?rayon=${cle(rayon)}`]] : []), [p.nom])}
    <h1>${e(p.nom)}</h1>
    ${(p.description || '').split('\n').filter(Boolean).map((t) => `<p>${e(t)}</p>`).join('')}
    <p class="fiche-prix">${p.ancienPrix > p.prix ? `<s><span class="vh">Ancien prix : </span>${prix(p.ancienPrix)}</s> ` : ''}${prix(p.prix)}</p>
    ${p.enStock ? '' : '<p>Rupture de stock</p>'}
  </div>
</article>`;
}

export const voisins = (liste, options) => (liste.length ? `<section class="voisins"><h2>Produits similaires</h2><ul>${liste.map((x) => carte(x, 0, options(x))).join('')}</ul></section>` : '');
