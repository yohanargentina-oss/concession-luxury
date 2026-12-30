// L'onglet « Boutique » des réglages : ajouter, modifier et retirer des articles.
import { adresse, e, prix } from '../gabarits/accueil.mjs?v=95ff1b1f';
import { ORDRE, appliquer, petite, rang } from '../gabarits/boutique.mjs?v=95ff1b1f';

const LIMITE = 40;
const PHOTOS_MAX = 6;
const simple = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function ongletBoutique(panneau, o) {
  const [liste, lu] = await Promise.all([
    fetch(`${o.base}/contenu/produits-complets.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject()))
      .catch(() => { throw new Error('La liste des articles ne s’est pas chargée. Vérifiez votre connexion, puis rechargez la page.'); }),
    o.api('GET', 'boutique'),
  ]);
  let changes = lu.changes || {};
  let brouillons = lu.brouillons || [];
  let cherche = '';
  let filtre = 'tous';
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
    panneau.innerHTML = `<div class="formulaire large"><section><h2>La boutique</h2>
      <p>Ouvrez un article pour le changer, ou ajoutez-en un nouveau. La boutique change sur le site cinq minutes environ après votre enregistrement.</p>
      <p class="message info" role="status">${e(annonce)}</p>
      <button class="bouton calme" type="button" data-boutique="ajouter">Ajouter un article</button>
      <div class="deux"><label class="champ"><span>Chercher un article par son nom</span><input type="search" data-boutique="chercher" value="${e(cherche)}" autocomplete="off"></label>
      <label class="champ"><span>Articles à montrer</span><select data-boutique="filtre">${[['tous', 'Tous les articles'], ['ligne', 'Ceux qui sont en ligne'], ['brouillon', 'Les brouillons']].map(([v, t]) => `<option value="${v}" ${v === filtre ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
      <p data-dit="nombre" class="message info" aria-live="polite"></p><ul class="art-liste"></ul></section></div>`;
    remplirListe();
  }
  function remplirListe() {
    const mots = simple(cherche).split(' ').filter(Boolean);
    const trouves = articles().filter((a) => (filtre === 'tous' || a.etat === filtre) && mots.every((m) => simple(a.p.nom).includes(m)));
    dire('nombre', !trouves.length ? 'Aucun article ne correspond. Essayez un autre nom.'
      : trouves.length > LIMITE ? `Voici ${LIMITE} articles sur ${trouves.length}. Écrivez un nom pour trouver les autres.` : `${trouves.length} article${trouves.length > 1 ? 's' : ''}.`, true);
    panneau.querySelector('.art-liste').innerHTML = trouves.slice(0, LIMITE).map(({ p, etat: ou }) => `<li>
      ${p.images[0] ? `<img src="${vignette(p.images[0].src)}" alt="" loading="lazy">` : '<span class="art-vide">Sans photo</span>'}
      <p><strong>${e(p.nom)}</strong><span>${[prix(p.prix) || 'Sans prix', ou === 'brouillon' ? 'Brouillon' : 'En ligne'].join(', ')}</span></p>
      <button type="button" class="bouton calme" data-boutique="ouvrir" data-id="${e(p.id)}" aria-label="Modifier ${e(p.nom)}">Modifier</button></li>`).join('');
  }

  function montrerFiche() {
    panneau.innerHTML = `<div class="formulaire large"><section>
      <button class="bouton calme" type="button" data-boutique="retour">Revenir à la liste</button>
      <h2>${e(etat ? fiche.nom : 'Nouvel article')}</h2>
      <p>${etat === 'ligne' ? 'Cet article est en ligne : les visiteurs le voient.' : etat === 'brouillon' ? 'Cet article est un brouillon : les visiteurs ne le voient pas.' : 'Remplissez l’article, puis mettez-le en ligne ou gardez-le en brouillon.'}</p>
      <label class="champ"><span>Nom</span><input name="produit-nom" maxlength="80" value="${e(fiche.nom)}"></label>
      <div class="deux"><label class="champ"><span>Prix, en $</span><input name="produit-prix" type="number" min="0" step="1" value="${fiche.prix || ''}"><small>Si la case reste vide, aucun prix n’est affiché.</small></label>
      <label class="champ"><span>Ancien prix, en $</span><input name="produit-ancien" type="number" min="0" step="1" value="${fiche.ancienPrix || ''}"><small>Il sera barré sur le site. Laissez la case vide s’il n’y en a pas.</small></label></div>
      <fieldset><legend>Catégories</legend><div class="choix-cases">${categories().map((c) => `<label class="coche"><input type="checkbox" name="produit-categorie" value="${e(c)}" ${fiche.categories.includes(c) ? 'checked' : ''}><span>${e(c)}</span></label>`).join('')}</div></fieldset>
      <label class="champ"><span>Description</span><textarea name="produit-description" rows="6" maxlength="3000">${e(fiche.description)}</textarea></label>
      <label class="coche"><input type="checkbox" name="produit-stock" ${fiche.enStock ? 'checked' : ''}><span>En stock. Si vous décochez cette case, la fiche affiche « Rupture de stock ».</span></label>
      <fieldset><legend>Photos</legend><p>Vous pouvez mettre ${PHOTOS_MAX} photos au plus. La première est celle que l’on voit dans la boutique.</p><div class="art-photos"></div>
        <label class="bouton calme">Ajouter des photos<input class="vh" type="file" accept="image/*" multiple data-boutique="photos"></label><p class="message" role="alert" data-dit="photos"></p></fieldset>
      <p>« Mettre en ligne » montre l’article à tous les visiteurs. « Garder en brouillon » l’enregistre sans le montrer.</p>
      <div class="ordre"><button type="button" class="bouton" data-boutique="ligne">Mettre en ligne</button><button type="button" class="bouton calme" data-boutique="brouillon">Garder en brouillon</button>${etat ? '<button type="button" class="bouton calme danger" data-boutique="retirer">Retirer de la boutique</button>' : ''}</div>
      <p class="message" role="status" data-dit="fiche"></p></section></div>`;
    montrerPhotos();
  }
  function montrerPhotos() {
    const n = fiche.images.length;
    panneau.querySelector('.art-photos').innerHTML = fiche.images.map((x, i) => `<div class="art-photo"><img src="${vignette(x.src)}" alt="Photo ${i + 1}">
      <div class="ordre"><button type="button" data-boutique="monter" data-i="${i}" aria-label="Monter la photo ${i + 1}" ${i ? '' : 'disabled'}>Monter</button><button type="button" data-boutique="descendre" data-i="${i}" aria-label="Descendre la photo ${i + 1}" ${i < n - 1 ? '' : 'disabled'}>Descendre</button><button type="button" data-boutique="oter" data-i="${i}" aria-label="Retirer la photo ${i + 1}">Retirer</button></div></div>`).join('') || '<p>Cet article n’a pas encore de photo.</p>';
  }

  const ouvrirFiche = (p, ou) => {
    fiche = { id: p.id, nom: p.nom, prix: p.prix, ancienPrix: p.ancienPrix, categories: [...p.categories], description: p.description || '', enStock: p.enStock, images: p.images.map((x) => ({ ...x })) };
    etat = ou;
    o.propre();
    montrerFiche();
    panneau.scrollIntoView();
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
    if (!fiche.nom.trim()) { dire('fiche', 'Il manque le nom de l’article. Écrivez-le, puis réessayez.'); return; }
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
    dire('fiche', r.etat === 'ligne' ? 'C’est en ligne. La boutique change dans cinq minutes environ.' : 'C’est gardé en brouillon. Les visiteurs ne voient pas cet article.', true);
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

  async function ajouterPhotos(entree) {
    const fichiers = [...entree.files];
    const place = PHOTOS_MAX - fiche.images.length;
    const ouverte = fiche;
    entree.value = '';
    try {
      for (const [i, f] of fichiers.slice(0, place).entries()) {
        dire('photos', `Envoi de la photo ${i + 1}…`, true);
        const src = await o.envoyerPhoto(f, 'article'); // un nom neutre : un brouillon ne doit rien laisser deviner
        if (fiche !== ouverte) return;
        fiche.images.push({ src, ...o.tailles.get(src) });
        montrerPhotos();
        modifiee();
      }
      dire('photos', fichiers.length > place ? `Un article garde ${PHOTOS_MAX} photos au plus. Les photos en trop n’ont pas été ajoutées.` : '');
    } catch (err) { dire('photos', err.message); }
  }

  panneau.oninput = (ev) => {
    const geste = ev.target.dataset.boutique;
    if (geste === 'chercher') { cherche = ev.target.value; remplirListe(); } else if (fiche && ev.target.name) { lire(); modifiee(); }
  };
  panneau.onchange = (ev) => {
    const geste = ev.target.dataset.boutique;
    if (geste === 'filtre') { filtre = ev.target.value; remplirListe(); } else if (geste === 'photos') ajouterPhotos(ev.target);
  };
  panneau.onclick = async (ev) => {
    const b = ev.target.closest('button[data-boutique]');
    if (!b) return;
    const geste = b.dataset.boutique;
    const i = Number(b.dataset.i);
    if (geste === 'ajouter') ouvrirFiche({ nom: '', prix: 0, ancienPrix: null, categories: [], description: '', enStock: true, images: [] }, null);
    else if (geste === 'ouvrir') { const a = articles().find((x) => x.p.id === b.dataset.id); ouvrirFiche(a.p, a.etat); }
    else if (geste === 'retour') { if (!document.querySelector('#reglages').dataset.sale || confirm('Vos changements ne sont pas enregistrés. Voulez-vous quand même revenir à la liste ?')) montrerListe(); }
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
