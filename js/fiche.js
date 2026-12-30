import { appliquer, carte, fiche, similaires, voisins } from '../gabarits/boutique.mjs?v=0e132616';
import { elements, frais, pareils } from './frais.js?v=0e132616';

const { base } = window.LUXURY;
const principal = document.querySelector('main');
const liseuse = document.querySelector('.liseuse');
liseuse.addEventListener('click', () => liseuse.close());

function brancher(article) {
  const grande = article.querySelector('.fiche-grande img');
  const boutons = [...article.querySelectorAll('.fiche-photos li button')];
  for (const b of boutons) b.addEventListener('click', () => {
    grande.removeAttribute('srcset');
    grande.src = b.dataset.src;
    boutons.forEach((x) => { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
  });
  article.querySelector('.agrandir').addEventListener('click', () => {
    const vue = liseuse.querySelector('img');
    vue.src = grande.currentSrc || grande.src;
    vue.alt = grande.alt;
    liseuse.showModal();
  });
}

const message = (titre, texte) => `<div class="boite perdu"><h1>${titre}</h1><p>${texte}</p><a class="bouton" href="${base}/boutique/">Aller à la boutique</a></div>`;
const retire = () => message('Cet article n’est plus en vente', 'Luxury Auto ne propose plus cet article. Ouvrez la boutique pour en choisir un autre.');
const idDe = (a) => {
  const url = new URL(a.href);
  return url.searchParams.get('v') || decodeURIComponent(url.pathname.replace(/\/+$/, '').split('/').pop());
};

// Un article ajouté depuis la dernière mise en ligne n'a pas sa propre page : on la remplit ici.
async function neuve(zone) {
  const id = new URLSearchParams(location.search).get('v');
  const [changes, liste] = await Promise.all([frais('boutique.json'),
    fetch(`${base}/contenu/produits-complets.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
  const produits = appliquer(liste || [], changes);
  const p = produits.find((x) => x.id === id);
  if (!p) {
    zone.innerHTML = changes || (liste && !id) ? retire()
      : message('La fiche ne s’est pas chargée', 'Vérifiez votre connexion, puis rechargez la page. Vous pouvez aussi chercher l’article dans la boutique.');
    return;
  }
  const construits = new Set((liste || []).map((x) => x.id));
  zone.innerHTML = fiche(p, { base, loupe: document.querySelector('#loupe').innerHTML })
    + voisins(similaires(p, produits), (x) => ({ base, lien: construits.has(x.id) ? `produit/${x.id}/` : `produit/?v=${encodeURIComponent(x.id)}` }));
  document.title = `${p.nom} – Luxury Auto`;
  brancher(zone.querySelector('.fiche'));
}

// La page d'un article déjà construit : on relit ce que les réglages ont changé depuis.
async function construite(article) {
  const origine = article.cloneNode(true); // la page telle qu'elle est arrivée, avant tout geste du visiteur
  brancher(article);
  const changes = await frais('boutique.json');
  if (!changes) return;
  const id = idDe({ href: location.href });
  const c = Object.hasOwn(changes, id) ? changes[id] : null;
  if (c?.retire || (!c && article.hasAttribute('data-ajout'))) { principal.innerHTML = retire(); return; }
  if (c) {
    const [neuf] = elements(fiche({ ...c, ajout: article.hasAttribute('data-ajout') }, { base, loupe: origine.querySelector('.agrandir').innerHTML }));
    if (!neuf.isEqualNode(origine)) {
      article.replaceWith(neuf);
      document.title = `${c.nom} – Luxury Auto`;
      brancher(neuf);
    }
  }
  // Les articles proches, sous la fiche : un prix changé ou un article retiré s'y voit aussi.
  for (const li of principal.querySelectorAll('.voisins li')) {
    const autre = idDe(li.querySelector('a'));
    const x = Object.hasOwn(changes, autre) ? changes[autre] : null;
    if (x?.retire || (!x && li.hasAttribute('data-ajout'))) li.remove();
    else if (x) {
      const lien = li.querySelector('a').getAttribute('href').slice(base.length + 1);
      const vu = [li];
      const nouveau = elements(carte({ ...x, images: x.images || [], ajout: li.hasAttribute('data-ajout') }, 0, { base, lien }));
      if (!pareils(vu, nouveau)) li.replaceWith(...nouveau);
    }
  }
  const proches = principal.querySelector('.voisins');
  if (proches && !proches.querySelector('li')) proches.remove();
}

const zone = document.querySelector('[data-neuve]');
if (zone) neuve(zone);
else construite(document.querySelector('.fiche'));
