// La page « Produits » des réglages : la liste, puis la fiche d'un produit, disposées comme dans WooCommerce.
// Même fichier dans les deux sites (outils/partager.mjs).
import { adresse, e, prix } from '../gabarits/accueil.mjs?v=d6a2e3d6';
import { ORDRE, appliquer, petite, rang } from '../gabarits/boutique.mjs?v=d6a2e3d6';

const PAR_VUE = 40;
const PHOTOS_MAX = 6;
const simple = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function ongletBoutique(panneau, o) {
  const [liste, lu] = await Promise.all([
    fetch(`${o.base}/contenu/produits-complets.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject()))
      .catch(() => { throw new Error('La liste des produits ne s’est pas chargée. Vérifiez votre connexion, puis rechargez la page.'); }),
    o.api('GET', 'boutique'),
  ]);
  let changes = lu.changes || {};
  let brouillons = lu.brouillons || [];
  let cherche = '';
  let filtre = 'tous';
  let categorie = '';
  let vus = PAR_VUE;
  let fiche = null; // l'article ouvert : une copie qu'on modifie
  let etat = null; // « ligne », « brouillon », ou rien pour un article pas encore enregistré

  const articles = () => {
    const caches = new Set(brouillons.map((p) => p.id));
    return [...brouillons.map((p) => ({ p, etat: 'brouillon' })), ...appliquer(liste, changes).filter((p) => !caches.has(p.id)).map((p) => ({ p, etat: 'ligne' }))];
  };
  const categories = () => [...new Set([...ORDRE, ...liste.flatMap((p) => p.categories), ...articles().flatMap((a) => a.p.categories)])].sort((a, b) => rang(a) - rang(b));
  const vignette = (src) => e(o.apercus.get(src) || adresse(petite(src), o.base));
  const dire = (quoi, texte, bien) => {
    const m = panneau.querySelector(`[data-dit="${quoi}"]`);
    if (m) { m.textContent = texte; m.classList.toggle('info', Boolean(bien)); }
  };

  function montrerListe(annonce = '') {
    fiche = null;
    o.propre();
    const choix = (liste, valeur) => liste.map(([v, n]) => `<option value="${e(v)}" ${v === valeur ? 'selected' : ''}>${e(n)}</option>`).join('');
    panneau.innerHTML = `<div class="formulaire large"><section>
      <div class="art-barre"><button class="bouton" type="button" data-boutique="ajouter">Ajouter un produit</button>
        <label class="champ"><span class="vh">Chercher un produit par son nom</span><input type="search" data-boutique="chercher" value="${e(cherche)}" placeholder="Chercher un produit par son nom" autocomplete="off"></label>
        <label class="champ"><span class="vh">Catégorie à montrer</span><select data-boutique="categorie">${choix([['', 'Toutes les catégories'], ...categories().map((c) => [c, c])], categorie)}</select></label>
        <label class="champ"><span class="vh">Produits à montrer</span><select data-boutique="filtre">${choix([['tous', 'En ligne et brouillons'], ['ligne', 'Ceux qui sont en ligne'], ['brouillon', 'Les brouillons']], filtre)}</select></label></div>
      <p class="message info" role="status">${e(annonce)}</p>
      <p data-dit="nombre" class="message info" aria-live="polite"></p>
      <div class="art-entete" aria-hidden="true"><span>Image</span><span>Nom</span><span>Prix</span><span>Catégories</span><span>État</span></div><ul class="art-liste"></ul>
      <button type="button" class="bouton calme" data-boutique="plus">Montrer plus de produits</button></section></div>`;
    remplirListe();
  }
  function remplirListe() {
    const mots = simple(cherche).split(' ').filter(Boolean);
    const trouves = articles().filter((a) => (filtre === 'tous' || a.etat === filtre) && (!categorie || a.p.categories.includes(categorie)) && mots.every((m) => simple(a.p.nom).includes(m)));
    dire('nombre', !trouves.length ? 'Aucun produit ne correspond. Essayez un autre nom ou une autre catégorie.' : `${trouves.length} produit${trouves.length > 1 ? 's' : ''}`, true);
    panneau.querySelector('.art-entete').hidden = !trouves.length;
    panneau.querySelector('[data-boutique=plus]').hidden = trouves.length <= vus;
    panneau.querySelector('.art-liste').innerHTML = trouves.slice(0, vus).map(({ p, etat: ou }) => `<li>
      ${p.images[0] ? `<img src="${vignette(p.images[0].src)}" alt="" loading="lazy">` : '<span class="art-vide">Sans image</span>'}
      <button type="button" class="lien" data-boutique="ouvrir" data-id="${e(p.id)}" aria-label="Modifier ${e(p.nom)}">${e(p.nom)}</button>
      <span>${p.ancienPrix > p.prix ? `<s>${prix(p.ancienPrix)}</s> ` : ''}${prix(p.prix) || 'Sans prix'}</span><span class="art-cats">${e(p.categories.join(', '))}</span>
      <span class="art-etat ${ou}">${ou === 'brouillon' ? 'Brouillon' : p.enStock ? 'En ligne' : 'En ligne, rupture de stock'}</span></li>`).join('');
  }

  function montrerFiche() {
    panneau.innerHTML = `<div class="formulaire large">
      <button class="lien" type="button" data-boutique="retour">← Revenir à tous les produits</button>
      <div class="art-fiche"><div class="art-principal">
      <section><h2>${e(etat ? 'Modifier le produit' : 'Nouveau produit')}</h2>
      <label class="champ"><span>Nom</span><input name="produit-nom" class="art-nom" maxlength="80" value="${e(fiche.nom)}"></label>
      <label class="champ"><span>Description</span><textarea name="produit-description" rows="8" maxlength="3000">${e(fiche.description)}</textarea></label></section>
      <section><h2>Images</h2><p>Vous pouvez mettre ${PHOTOS_MAX} images au plus. La première est celle que l’on voit dans la boutique.</p><div class="art-photos"></div>
        <button type="button" class="bouton calme" data-boutique="photos">Ajouter des images</button><p class="message" role="alert" data-dit="photos"></p></section>
      <section><h2>Prix et stock</h2><div class="deux"><label class="champ"><span>Prix, en $</span><input name="produit-prix" type="number" min="0" step="1" value="${fiche.prix || ''}"><small>Si la case reste vide, aucun prix n’est affiché.</small></label>
      <label class="champ"><span>Ancien prix, en $</span><input name="produit-ancien" type="number" min="0" step="1" value="${fiche.ancienPrix || ''}"><small>Il sera barré sur le site. Laissez la case vide s’il n’y en a pas.</small></label></div>
      <label class="coche"><input type="checkbox" name="produit-stock" ${fiche.enStock ? 'checked' : ''}><span>En stock. Si vous décochez cette case, la fiche affiche « Rupture de stock ».</span></label></section></div>
      <div class="art-cote"><section class="art-publier"><h2>Publier</h2>
      <p>${etat === 'ligne' ? 'Ce produit est <b>en ligne</b> : les visiteurs le voient.' : etat === 'brouillon' ? 'Ce produit est un <b>brouillon</b> : les visiteurs ne le voient pas.' : 'Mettez le produit en ligne pour le montrer à tous, ou gardez-le en brouillon pour le finir plus tard.'}</p>
      <button type="button" class="bouton" data-boutique="ligne">${etat === 'ligne' ? 'Enregistrer' : 'Mettre en ligne'}</button><button type="button" class="bouton calme" data-boutique="brouillon">${etat === 'ligne' ? 'Repasser en brouillon' : 'Garder en brouillon'}</button>
      <p class="message" role="status" data-dit="fiche"></p>${etat ? `<button type="button" class="lien danger" data-boutique="retirer">${etat === 'brouillon' ? 'Effacer le brouillon' : 'Retirer de la boutique'}</button>` : ''}</section>
      <section><h2>Catégories</h2><div class="choix-cases">${categories().map((c) => `<label class="coche"><input type="checkbox" name="produit-categorie" value="${e(c)}" ${fiche.categories.includes(c) ? 'checked' : ''}><span>${e(c)}</span></label>`).join('')}</div></section></div></div></div>`;
    montrerPhotos();
  }
  function montrerPhotos() {
    const n = fiche.images.length;
    panneau.querySelector('[data-boutique=photos]').hidden = n >= PHOTOS_MAX;
    panneau.querySelector('.art-photos').innerHTML = fiche.images.map((x, i) => `<div class="art-photo"><img src="${vignette(x.src)}" alt="Image ${i + 1}">
      <div class="ordre"><button type="button" data-boutique="monter" data-i="${i}" aria-label="Avancer l’image ${i + 1}" title="Avancer" ${i ? '' : 'disabled'}>←</button><button type="button" data-boutique="descendre" data-i="${i}" aria-label="Reculer l’image ${i + 1}" title="Reculer" ${i < n - 1 ? '' : 'disabled'}>→</button><button type="button" data-boutique="oter" data-i="${i}" aria-label="Enlever l’image ${i + 1}">Enlever</button></div></div>`).join('') || '<p>Ce produit n’a pas encore d’image.</p>';
  }

  const ouvrirFiche = (p, ou) => {
    fiche = { id: p.id, nom: p.nom, prix: p.prix, ancienPrix: p.ancienPrix, categories: [...p.categories], description: p.description || '', enStock: p.enStock, images: p.images.map((x) => ({ ...x })) };
    etat = ou;
    o.propre();
    montrerFiche();
    scrollTo(0, 0);
  };
  const modifiee = () => { o.sale(); dire('fiche', 'Vos changements ne sont pas encore enregistrés.'); };

  function lire() {
    const champ = (nom) => panneau.querySelector(`[name=${nom}]`);
    fiche.nom = champ('produit-nom').value;
    fiche.prix = Number(champ('produit-prix').value) || 0;
    fiche.ancienPrix = Number(champ('produit-ancien').value) || null;
    fiche.description = champ('produit-description').value;
    fiche.enStock = champ('produit-stock').checked;
    fiche.categories = [...panneau.querySelectorAll('[name=produit-categorie]:checked')].map((c) => c.value);
  }

  async function enregistrer(ou) {
    lire();
    if (!fiche.nom.trim()) { dire('fiche', 'Il manque le nom du produit. Écrivez-le, puis réessayez.'); return; }
    const { id, ...reste } = fiche;
    const idsPris = [...new Set([...liste.map((p) => p.id), ...Object.keys(changes), ...brouillons.map((p) => p.id)])];
    dire('fiche', 'Enregistrement…', true);
    const r = await o.api('PUT', 'boutique', { produit: id ? { id, ...reste } : reste, etat: ou, idsPris });
    const p = r.produit;
    brouillons = brouillons.filter((x) => x.id !== p.id);
    if (r.etat === 'ligne') changes[p.id] = p;
    else {
      brouillons.unshift(p);
      if (liste.some((x) => x.id === p.id && !x.ajout)) changes[p.id] = { retire: true }; else delete changes[p.id];
    }
    ouvrirFiche(p, r.etat);
    dire('fiche', r.etat === 'ligne' ? 'C’est enregistré et en ligne. La boutique change dans cinq minutes environ.' : 'C’est gardé en brouillon. Les visiteurs ne voient pas ce produit.', true);
    panneau.querySelector('[data-dit=fiche]').scrollIntoView({ block: 'nearest' });
  }

  async function retirer() {
    const brouillon = etat === 'brouillon';
    const nom = fiche.nom;
    if (!confirm(brouillon ? `Voulez-vous effacer le brouillon « ${nom} » ? Il sera perdu.` : `Voulez-vous retirer « ${nom} » de la boutique ? Les visiteurs ne le verront plus.`)) return;
    const r = await o.api('POST', 'boutique/retirer', { id: fiche.id });
    if (brouillon) brouillons = brouillons.filter((x) => x.id !== fiche.id);
    else changes[fiche.id] = { retire: true };
    montrerListe(r.message);
  }

  async function ajouterPhotos() {
    const ouverte = fiche;
    // Un nom neutre pour les images envoyées d'ici : un brouillon ne doit rien laisser deviner.
    const choisies = await o.medias.choisir({ max: PHOTOS_MAX - fiche.images.length, nom: 'article' });
    if (!choisies.length || fiche !== ouverte) return;
    // Une image en deux tailles se note sans sa fin ; le site choisit la bonne.
    fiche.images.push(...choisies.map(({ c, p, l, h }) => ({ src: p ? c.replace(/-1280\.webp$/, '') : c, l, h })));
    montrerPhotos();
    modifiee();
  }

  panneau.oninput = (ev) => {
    const geste = ev.target.dataset.boutique;
    if (geste === 'chercher') { cherche = ev.target.value; vus = PAR_VUE; remplirListe(); } else if (fiche && ev.target.name) { lire(); modifiee(); }
  };
  panneau.onchange = (ev) => {
    const geste = ev.target.dataset.boutique;
    if (geste === 'filtre' || geste === 'categorie') { if (geste === 'filtre') filtre = ev.target.value; else categorie = ev.target.value; vus = PAR_VUE; remplirListe(); }
  };
  panneau.onclick = async (ev) => {
    const b = ev.target.closest('button[data-boutique]');
    if (!b) return;
    const geste = b.dataset.boutique;
    const i = Number(b.dataset.i);
    if (geste === 'ajouter') ouvrirFiche({ nom: '', prix: 0, ancienPrix: null, categories: [], description: '', enStock: true, images: [] }, null);
    else if (geste === 'ouvrir') { const a = articles().find((x) => x.p.id === b.dataset.id); ouvrirFiche(a.p, a.etat); }
    else if (geste === 'retour') { if (!document.querySelector('#reglages').dataset.sale || confirm('Vos changements ne sont pas enregistrés. Voulez-vous quand même revenir à la liste ?')) montrerListe(); }
    else if (geste === 'plus') { vus += PAR_VUE; remplirListe(); }
    else if (geste === 'photos') ajouterPhotos();
    else if (['monter', 'descendre', 'oter'].includes(geste)) {
      const l = fiche.images;
      if (geste === 'monter') l.splice(i - 1, 0, l.splice(i, 1)[0]);
      else if (geste === 'descendre') l.splice(i + 1, 0, l.splice(i, 1)[0]);
      else l.splice(i, 1);
      montrerPhotos(); modifiee();
    } else {
      b.disabled = true;
      try { if (geste === 'retirer') await retirer(); else await enregistrer(geste); } catch (err) { dire('fiche', err.message); }
      b.disabled = false;
    }
  };
  montrerListe();
}
