// La page de réglages : elle remplace Elementor pour l’accueil, et l’admin WordPress pour le reste.
import { adresse, blocs, e, promo } from '../gabarits/accueil.mjs?v=d6a2e3d6';
import { MENU, MENU2 } from '../gabarits/menu.mjs?v=d6a2e3d6';
import { appliquer, photo as photoDe } from '../gabarits/boutique.mjs?v=d6a2e3d6';
import { frais } from './frais.js?v=d6a2e3d6';
import { creerCoquille } from '../admin/coquille.js?v=d6a2e3d6';
import { creerMedias } from '../admin/medias.js?v=d6a2e3d6';
import { ongletBoutique } from './reglages-boutique.js?v=d6a2e3d6';
import { ongletEquipe } from './reglages-equipe.js?v=d6a2e3d6';

const { base, service, style } = window.LUXURY;
const zone = document.querySelector('#reglages');
let jeton = sessionStorage.getItem('luxury_jeton') || '';
let catalogue = [];
let compte = null; // qui est connecté, et ses droits
const peut = (droit) => compte.droits.includes(droit);
async function api(methode, chemin, corps) {
  let r;
  try {
    const rep = await fetch(`${service}/api/admin/${chemin}`, {
      method: methode, body: corps ? JSON.stringify(corps) : undefined,
      headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
    });
    r = await rep.json();
  } catch { throw new Error('La connexion s’est coupée. Rien n’a été enregistré : réessayez dans un instant.'); }
  if (r.ok) return r;
  if (r.code === 'connexion') oublier();
  if (r.code === 'mot-de-passe' && compte) { compte.aChanger = true; motDePasse(); }
  throw Object.assign(new Error(r.message || 'Le service n’a pas répondu. Réessayez dans un instant.'), { code: r.code });
}
function oublier() { jeton = ''; sessionStorage.removeItem('luxury_jeton'); }
const coquille = creerCoquille({ zone, site: 'Luxury Auto', logo: `${base}/images/marque/logo-480.webp`, base, e, aller: (k) => ouvrir(k) });
const { dire, sale, propre } = coquille;
// Où une image sert, avant de l'effacer (propriétaire seulement). La question se pose rarement : on relit alors chaque page.
const USAGES = [['la page d’accueil ou le déstockage', 'accueil'], ['les produits', 'boutique'], ['le calendrier', 'calendrier']];
const medias = creerMedias({
  base, api, e, adresse, peutEffacer: () => compte.proprietaire,
  groupes: [['reglages', 'Envoyées depuis les réglages'], ['bibliotheque', 'Ancienne bibliothèque'], ['produits', 'Les produits'], ['pages', 'Les pages du site'], ['calendrier', 'Le calendrier'], ['marque', 'Le logo']],
  usages: async (c) => (await Promise.all(USAGES.map(async ([nom, route]) => (JSON.stringify(await api('GET', route)).includes(c) ? nom : '')))).filter(Boolean),
});
const { apercus, photo } = medias;
const retenir = (r) => { jeton = r.jeton; compte = r.compte; sessionStorage.setItem('luxury_jeton', jeton); };

const champ = (libelle, cle, valeur, o = {}) => `<label class="champ ${o.classe || ''}"><span>${libelle}</span>${
  o.type === 'long' ? `<textarea data-cle="${cle}" rows="${o.lignes || 4}">${e(valeur)}</textarea>`
    : `<input data-cle="${cle}" type="${o.type || 'text'}" value="${e(valeur ?? '')}" ${o.plus || ''}>`}${o.aide ? `<small>${o.aide}</small>` : ''}</label>`;
const coche = (libelle, cle, valeur) => `<label class="coche"><input type="checkbox" data-cle="${cle}" ${valeur ? 'checked' : ''}><span>${libelle}</span></label>`;
const ordre = (liste, i, n) => `<div class="ordre"><button type="button" data-agir="monter" data-liste="${liste}" data-i="${i}" ${i ? '' : 'disabled'}>Monter</button><button type="button" data-agir="descendre" data-liste="${liste}" data-i="${i}" ${i < n - 1 ? '' : 'disabled'}>Descendre</button><button type="button" data-agir="retirer" data-liste="${liste}" data-i="${i}">Retirer</button></div>`;

// « promo.vehicules.0.nom » mène à la bonne case de l'objet.
function poser(objet, cle, valeur) {
  const pas = cle.split('.');
  const dernier = pas.pop();
  pas.reduce((o, k) => o[k], objet)[dernier] = valeur;
}
const lireChamp = (el) => (el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value);

function connexion(texte = '') {
  compte = null;
  const form = coquille.entree(`<form class="connexion"><h1>Connexion aux réglages</h1>
    <label class="champ"><span>Votre nom</span><input name="nom" autocomplete="username" maxlength="40"><small>Si vous êtes le propriétaire du site, laissez cette case vide pour ouvrir vos réglages.</small></label>
    <label class="champ"><span>Mot de passe</span><input type="password" name="mdp" autocomplete="current-password" required></label>
    <button class="bouton" type="submit">Se connecter</button><p class="message" role="alert">${e(texte)}</p></form>`);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const bouton = form.querySelector('button');
    bouton.disabled = true;
    try {
      retenir(await api('POST', 'connexion', { nom: form.elements.nom.value.trim(), motDePasse: form.mdp.value }));
      entrer(form.mdp.value);
    } catch (err) { form.querySelector('.message').textContent = err.message; }
    bouton.disabled = false;
  });
}

const entrer = (provisoire) => (compte.aChanger ? motDePasse(provisoire) : monter());

// À la première connexion d'un sous-admin, cet écran passe avant tout le reste.
function motDePasse(provisoire = '') {
  const premier = compte.aChanger;
  const saisie = (libelle, nom, auto, valeur = '', aide = '') => `<label class="champ"><span>${libelle}</span><input type="password" name="${nom}" autocomplete="${auto}" value="${e(valeur)}" required>${aide ? `<small>${aide}</small>` : ''}</label>`;
  const form = coquille.entree(`<form class="connexion"><h1>${premier ? 'Choisissez votre mot de passe' : 'Changer mon mot de passe'}</h1>
    ${premier ? '<p>Le mot de passe que vous avez reçu ne sert qu’une fois. Choisissez-en un à vous, puis les réglages s’ouvriront.</p>' : ''}
    ${saisie(premier ? 'Le mot de passe que vous avez reçu' : 'Votre mot de passe actuel', 'ancien', 'current-password', provisoire)}
    ${saisie('Votre nouveau mot de passe', 'nouveau', 'new-password', '', 'Écrivez au moins 12 caractères.')}
    ${saisie('Le même nouveau mot de passe, une deuxième fois', 'encore', 'new-password')}
    <button class="bouton" type="submit">Enregistrer mon mot de passe</button><p class="message" role="alert"></p>
    <button class="bouton calme" type="button">${premier ? 'Se déconnecter' : 'Revenir aux réglages'}</button></form>`);
  const dit = form.querySelector('.message');
  form.querySelector('.calme').onclick = () => { if (premier) { oublier(); connexion('Vous êtes déconnecté.'); } else monter(); };
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const { ancien, nouveau, encore } = form.elements;
    if (nouveau.value.length < 12) { dit.textContent = 'Le nouveau mot de passe est trop court. Écrivez au moins 12 caractères.'; return; }
    if (nouveau.value !== encore.value) { dit.textContent = 'Les deux nouveaux mots de passe sont différents. Retapez-les tous les deux.'; return; }
    try {
      retenir(await api('POST', 'compte/mot-de-passe', { ancien: ancien.value, nouveau: nouveau.value }));
      monter();
    } catch (err) { if (jeton) dit.textContent = err.message; else connexion(err.message); }
  });
}

// clé : [nom dans le menu, page, droits qui l'ouvrent, ce qu'on y voit sur le site]. Les noms sont ceux de l'ancien admin WordPress.
const PHOTOS = ['accueil', 'destockage', 'boutique', 'calendrier'];
const ONGLETS = {
  tableau: ['Tableau de bord', ongletTableau, null, { barre: false }],
  accueil: ['Page d’accueil', ongletAccueil, ['accueil'], { voir: '/' }], boutique: ['Produits', (panneau) => ongletBoutique(panneau, outils), ['boutique'], { voir: 'boutique/', barre: false, icone: 'produits' }],
  destockage: ['Déstockage', ongletDestockage, ['destockage'], { voir: 'destockage/' }], medias: ['Médias', (panneau) => medias.galerie(panneau), PHOTOS, { barre: false }],
  menu: ['Menus', ongletMenu, ['menu'], { voir: '/', icone: 'menus' }],
  locations: ['Locations', ongletLocations, ['locations'], { voir: 'locations/' }], precommande: ['Précommande VIP', ongletPrecommande, ['precommande'], { voir: 'preorder-vip/' }],
  calendrier: ['Calendrier de l’Avent', ongletCalendrier, ['calendrier', 'bons'], { voir: 'calendrier/' }],
  equipe: ['Équipe', (panneau) => ongletEquipe(panneau, outils), ['equipe'], { barre: false }],
};
const GROUPES = [['', ['tableau']], ['Le site', ['accueil', 'boutique', 'destockage', 'medias', 'menu']], ['Les clients', ['locations', 'precommande', 'calendrier']], ['Les comptes', ['equipe']]];
const permis = (k) => !ONGLETS[k][2] || ONGLETS[k][2].some(peut);

function monter() {
  coquille.monter({
    groupes: GROUPES.map(([titre, cles]) => [titre, cles.filter(permis).map((k) => [k, ONGLETS[k][0], ONGLETS[k][3].icone])]).filter(([, liste]) => liste.length),
    qui: compte.proprietaire ? 'Vous êtes le propriétaire du site' : `Vous êtes ${e(compte.nom)}`,
    gestes: [...(compte.proprietaire ? [] : [['Changer mon mot de passe', () => motDePasse(), 'mdp']]), ['Se déconnecter', () => { oublier(); connexion('Vous êtes déconnecté.'); }, 'sortir']],
  });
  ouvrir(location.hash.slice(1), true);
}
async function ouvrir(demande, sansTrace) {
  const nom = Object.hasOwn(ONGLETS, demande) && permis(demande) ? demande : 'tableau';
  if (location.hash.slice(1) !== nom) history[sansTrace ? 'replaceState' : 'pushState'](null, '', `#${nom}`);
  const [titre, dessiner, , { voir, barre }] = ONGLETS[nom];
  const panneau = coquille.page(nom, { titre, voir, barre });
  try { await dessiner(panneau); } catch (err) { if (!jeton) connexion(err.message); else if (panneau.isConnected) panneau.innerHTML = `<p class="message">${e(err.message)}</p>`; }
}
// Le bouton « page précédente » du navigateur revient à la page de réglages d'avant.
addEventListener('popstate', () => {
  if (!jeton || !zone.querySelector('.reg')) return;
  if (coquille.peutQuitter()) ouvrir(location.hash.slice(1), true);
  else history.pushState(null, '', `#${zone.querySelector('.panneau').dataset.page}`);
});

function brancher(panneau, etat, { dessiner, change = () => {}, enregistrer, agir = () => {} }) {
  panneau.oninput = (ev) => { const c = ev.target.dataset.cle; if (c) { poser(etat, c, lireChamp(ev.target)); sale(); change(c, ev.target); } };
  panneau.onclick = async (ev) => {
    const image = ev.target.closest('[data-choisir],[data-oter]');
    if (image) {
      const { choisir, oter } = image.dataset;
      const [x] = choisir ? await medias.choisir() : [{ c: '' }];
      if (x) { poser(etat, choisir || oter, x.c); sale(); dessiner(); }
      return;
    }
    const b = ev.target.closest('[data-agir]');
    if (!b) return;
    const { agir: geste, liste } = b.dataset;
    const i = Number(b.dataset.i);
    const l = liste && liste.split('.').reduce((o, k) => o[k], etat);
    if (geste === 'monter') l.splice(i - 1, 0, l.splice(i, 1)[0]);
    else if (geste === 'descendre') l.splice(i + 1, 0, l.splice(i, 1)[0]);
    else if (geste === 'retirer') l.splice(i, 1);
    else { agir(geste, b); return; }
    sale(); dessiner();
  };
  const bouton = zone.querySelector('.enregistrer button');
  bouton.onclick = async () => {
    bouton.disabled = true; dire('Enregistrement…');
    try { const t = await enregistrer(); propre(); dire(t); } catch (err) { if (jeton) dire(err.message, true); else dire(`${err.message} Gardez cette page ouverte et connectez-vous dans un autre onglet.`, true); }
    bouton.disabled = false;
  };
}

/* ---------- Le tableau de bord ---------- */
async function ongletTableau(panneau) {
  if (!compte.proprietaire && !compte.droits.length) { panneau.innerHTML = '<p>Votre compte n’ouvre encore aucune page. Demandez à la personne qui l’a créé de vous donner un droit, puis rechargez cette page.</p>'; return; }
  // Une partie qui ne répond pas ne doit pas empêcher de voir les autres.
  const lue = (droit, chemin) => (peut(droit) ? api('GET', chemin).catch((err) => { if (!jeton) throw err; return null; }) : null);
  const [bons, boutique] = await Promise.all([lue('bons', 'calendrier/gagnants'), lue('boutique', 'boutique')]);
  const aRemettre = bons?.gagnants.filter((g) => !g.remisLe).length || 0;
  const brouillons = boutique?.brouillons.length || 0;
  const plusieurs = (n, un, des) => (n > 1 ? des : un);
  coquille.tableau(panneau, {
    aFaire: [
      aRemettre && [`${aRemettre} ${plusieurs(aRemettre, 'cadeau', 'cadeaux')} du calendrier ${bons.annee} ${plusieurs(aRemettre, 'n’est pas encore marqué comme remis', 'ne sont pas encore marqués comme remis')}.`, 'calendrier', 'Voir les cadeaux'],
      brouillons && [`${brouillons} ${plusieurs(brouillons, 'produit est en brouillon : les visiteurs ne le voient pas', 'produits sont en brouillon : les visiteurs ne les voient pas')}.`, 'boutique', 'Voir les produits'],
    ].filter(Boolean),
    raccourcis: [
      ['accueil', 'Changer la promo', 'La promo de la semaine et les blocs de la page d’accueil'], ['boutique', 'Modifier un produit', 'Ajouter un véhicule, changer un prix ou une photo', 'produits'],
      ['destockage', 'Changer le déstockage', 'Les véhicules vendus moins cher en ce moment'], ['medias', 'Voir les images', 'Toute la bibliothèque, et l’envoi de nouvelles images'],
      ['locations', 'Régler les locations', 'Les tarifs et les demandes des clients'], ['precommande', 'Voir les précommandes', 'Les demandes VIP reçues, les codes et les choix proposés'],
      ['calendrier', 'Régler le calendrier', 'Les clients, les cadeaux et les bons à remettre'], ['equipe', 'Gérer l’équipe', 'Donner un accès à une personne, avec les droits que vous choisissez'],
    ].filter(([k]) => permis(k)),
  });
}

/* ---------- L'accueil ---------- */
const PAGES = [['', 'Aucun lien'], ['boutique/', 'La boutique'], ['destockage/', 'Le déstockage'], ['locations/', 'Les locations'], ['calendrier/', 'Le calendrier'], ['preorder-vip/', 'La précommande VIP'], ['programme-v-i-p/', 'Le programme VIP'], ['evenements/', 'Les événements'], ['magazine/', 'Le magazine'], ['paint/', 'Les peintures'], ['ou-sommes-nous/', 'Où nous trouver']];
const lireCatalogue = async () => {
  const [liste, changes] = await Promise.all([fetch(`${base}/contenu/produits-complets.json`).then((r) => r.json()).catch(() => []), frais('boutique.json')]);
  const construits = new Set(liste.map((p) => p.id)); // un article ajouté depuis la mise en ligne n'a pas encore sa propre page
  catalogue = appliquer(liste, changes).map((p) => ({ id: p.id, nom: p.nom, prix: p.prix, image: photoDe(p), lien: construits.has(p.id) ? `produit/${p.id}/` : `produit/?v=${p.id}` }));
};
async function ongletAccueil(panneau) {
  const { accueil: etat } = await api('GET', 'accueil');
  await lireCatalogue();
  panneau.innerHTML = `<div class="atelier"><form class="formulaire" onsubmit="return false"></form>
    <aside class="apercu"><div class="tailles" role="group" aria-label="Taille de l’aperçu"><button type="button" data-large="390" aria-pressed="true">Téléphone</button><button type="button" data-large="1280" aria-pressed="false">Ordinateur</button></div><div class="ecran"><iframe title="Aperçu de l’accueil"></iframe></div></aside></div>`;
  const form = panneau.querySelector('.formulaire');
  const cadre = panneau.querySelector('iframe');
  cadre.srcdoc = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="${e(style)}"><body></body></html>`;
  const montrer = () => {
    const corps = cadre.contentDocument?.body;
    if (!corps) return;
    let html = promo(etat.promo, base) + blocs(etat.blocs, base);
    for (const [chemin, local] of apercus) html = html.replaceAll(e(adresse(chemin, base)), local);
    corps.innerHTML = html || '<p style="padding:24px">Rien à montrer : la promo et les blocs sont masqués.</p>';
    corps.querySelectorAll('a').forEach((a) => a.removeAttribute('href'));
  };
  let large = 390;
  const tailler = () => {
    const ecran = cadre.parentElement;
    const k = Math.min(1, ecran.clientWidth / large);
    Object.assign(cadre.style, { width: `${large}px`, height: `${ecran.clientHeight / k}px`, transform: `scale(${k})` });
  };
  cadre.onload = () => { montrer(); tailler(); };
  new ResizeObserver(tailler).observe(cadre.parentElement);
  panneau.querySelector('.tailles').onclick = (ev) => {
    if (!ev.target.dataset.large) return;
    large = Number(ev.target.dataset.large);
    panneau.querySelectorAll('.tailles button').forEach((b) => b.setAttribute('aria-pressed', b === ev.target));
    tailler();
  };

  const choixLien = (cle, lien) => {
    const connu = PAGES.some(([l]) => l === (lien || ''));
    return `<label class="champ"><span>Où mène le bouton</span><select data-cle="${cle}">${PAGES.map(([l, t]) => `<option value="${l}" ${l === (lien || '') ? 'selected' : ''}>${t}</option>`).join('')}<optgroup label="Un véhicule">${catalogue.map((p) => `<option value="${e(p.lien)}" ${p.lien === lien ? 'selected' : ''}>${e(p.nom)}</option>`).join('')}</optgroup>${connu || catalogue.some((p) => p.lien === lien) ? '' : `<option value="${e(lien)}" selected>${e(lien)}</option>`}</select></label>`;
  };
  function dessiner() {
    const { promo: p, blocs: b } = etat;
    form.innerHTML = `
    <section><h2>La promo de la semaine</h2>
      ${coche('Afficher la promo sur l’accueil', 'promo.actif', p.actif)}
      <div class="deux">${champ('Titre', 'promo.titre', p.titre, { plus: 'maxlength="120"' })}${champ('Dernier jour de la promo', 'promo.jusquau', p.jusquau, { type: 'date', aide: 'Le lendemain, la promo disparaît toute seule. Sans date, elle reste.' })}</div>
      ${p.vehicules.map((v, i) => `<fieldset><legend>${e(v.nom || 'Nouveau véhicule')}</legend>${photo(`promo.vehicules.${i}.image`, v.image)}
        <label class="champ"><span>Prendre un véhicule de la boutique</span><select data-prendre="${i}"><option value="">Choisir…</option>${catalogue.map((x) => `<option value="${e(x.id)}">${e(x.nom)}</option>`).join('')}</select><small>Son nom, sa photo et son prix se remplissent tout seuls.</small></label>
        ${champ('Nom', `promo.vehicules.${i}.nom`, v.nom, { plus: 'maxlength="80"' })}
        <div class="deux">${champ('Prix de la promo, en $', `promo.vehicules.${i}.prix`, v.prix, { type: 'number', plus: 'min="1" step="1"' })}${champ('Ancien prix, en $', `promo.vehicules.${i}.ancienPrix`, v.ancienPrix, { type: 'number', plus: 'min="1" step="1"', aide: 'Il sera barré. Laissez vide s’il n’y en a pas.' })}</div>
        ${ordre('promo.vehicules', i, p.vehicules.length)}</fieldset>`).join('')}
      <button class="bouton calme" type="button" data-agir="vehicule">Ajouter un véhicule en promo</button></section>
    <section><h2>Les blocs de l’accueil</h2><p>Un bloc montre une photo et un texte : l’événement de la semaine, une nouveauté, une annonce.</p>
      ${b.map((x, i) => `<fieldset><legend>${e(x.titre || 'Nouveau bloc')}</legend>${coche('Afficher ce bloc', `blocs.${i}.actif`, x.actif)}${photo(`blocs.${i}.image`, x.image)}
        ${champ('Titre', `blocs.${i}.titre`, x.titre, { plus: 'maxlength="120"' })}${champ('Texte', `blocs.${i}.texte`, x.texte, { type: 'long' })}
        ${champ('Ce qu’on voit sur la photo', `blocs.${i}.imageAlt`, x.imageAlt, { aide: 'Cette phrase est lue aux personnes qui ne voient pas l’image.' })}
        <div class="deux"><label class="champ"><span>Place de la photo</span><select data-cle="blocs.${i}.cote"><option value="gauche">À gauche</option><option value="droite" ${x.cote === 'droite' ? 'selected' : ''}>À droite</option></select></label>${champ('Texte du bouton', `blocs.${i}.bouton.texte`, x.bouton.texte, { plus: 'maxlength="60"' })}</div>
        ${choixLien(`blocs.${i}.bouton.lien`, x.bouton.lien)}${ordre('blocs', i, b.length)}</fieldset>`).join('')}
      <button class="bouton calme" type="button" data-agir="bloc">Ajouter un bloc</button></section>`;
    montrer();
  }
  form.addEventListener('change', (ev) => {
    const i = ev.target.dataset.prendre;
    const x = i && catalogue.find((c) => c.id === ev.target.value);
    if (!x) return;
    etat.promo.vehicules[i] = { nom: x.nom, image: x.image, prix: x.prix || null, ancienPrix: x.prix || null, lien: x.lien };
    sale(); dessiner();
  });
  dessiner();
  brancher(panneau, etat, {
    dessiner, change: montrer,
    agir(geste) {
      if (geste === 'vehicule') etat.promo.vehicules.push({ nom: '', image: '', prix: null, ancienPrix: null, lien: '' });
      else etat.blocs.push({ id: `b${Date.now().toString(36)}`, actif: true, titre: '', texte: '', image: '', imageAlt: '', cote: etat.blocs.length % 2 ? 'gauche' : 'droite', bouton: { texte: '', lien: '' } });
      sale(); dessiner();
    },
    async enregistrer() {
      const sansPrix = etat.promo.vehicules.find((v) => !v.nom.trim() || (!v.prix && !v.vendu));
      if (sansPrix) throw new Error(`Il manque le nom ou le prix ${sansPrix.nom ? `de « ${sansPrix.nom} »` : 'd’un véhicule en promo'}. Complétez-le ou retirez-le, puis enregistrez.`);
      await api('PUT', 'accueil', { promo: etat.promo, blocs: etat.blocs });
      return 'C’est enregistré. L’accueil change dans cinq minutes environ.';
    },
  });
}

/* ---------- Le menu ---------- */
async function ongletMenu(panneau) {
  const { menu } = await api('GET', 'menu');
  const pages = [...MENU, ...MENU2];
  const etat = { montre: pages.map(([c]) => !menu.caches.includes(c)) };
  const cases = (liste, debut) => liste.map(([, t], i) => coche(e(t[0].toUpperCase() + (t === t.toUpperCase() && t.length > 3 ? t.slice(1).toLowerCase() : t.slice(1))), `montre.${debut + i}`, etat.montre[debut + i])).join('');
  const dessiner = () => {
    panneau.innerHTML = `<div class="formulaire large"><section><h2>Le menu du site</h2>
      <p>Décochez une page pour l’enlever du menu, puis appuyez sur Enregistrer. La page reste ouverte : une personne qui a son adresse peut toujours y aller.</p>
      <fieldset><legend>En haut du site</legend>${cases(MENU, 0)}</fieldset>
      <fieldset><legend>En bas du site</legend>${cases(MENU2, MENU.length)}</fieldset></section></div>`;
  };
  dessiner();
  brancher(panneau, etat, {
    dessiner,
    async enregistrer() {
      await api('PUT', 'menu', { caches: pages.filter((_, i) => !etat.montre[i]).map(([c]) => c) });
      return 'C’est enregistré. Le menu change sur le site dans cinq minutes environ.';
    },
  });
}

/* ---------- Ce qui sert à plusieurs onglets ---------- */
const nouvelId = (lettre) => `${lettre}${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const webhookChamp = (valeur, aide) => champ('Adresse du webhook Discord', 'webhook', valeur, { type: 'password', plus: 'autocomplete="off"', aide });
const demandes = (liste, vide, resume, lignes) => liste.length
  ? liste.map((d) => `<details class="question"><summary>${e(resume(d))}</summary><dl>${lignes(d).map(([t, v]) => `<dt>${e(t)}</dt><dd>${e(v)}</dd>`).join('')}</dl></details>`).join('')
  : `<p>${vide}</p>`;

/* ---------- Le déstockage ---------- */
async function ongletDestockage(panneau) {
  const { accueil } = await api('GET', 'accueil');
  await lireCatalogue();
  const etat = { destockage: accueil.destockage ?? [] };
  function dessiner() {
    const l = etat.destockage;
    panneau.innerHTML = `<div class="formulaire large"><section><h2>Les véhicules en déstockage</h2>
      <p>Ajoutez ici les véhicules à écouler, puis appuyez sur Enregistrer. Ils changent sur le site cinq minutes après.</p>
      ${l.map((v, i) => `<fieldset><legend>${e(v.nom || 'Nouveau véhicule')}</legend>${photo(`destockage.${i}.image`, v.image)}
        <label class="champ"><span>Prendre un véhicule de la boutique</span><select data-prendre="${i}"><option value="">Choisir…</option>${catalogue.map((x) => `<option value="${e(x.id)}">${e(x.nom)}</option>`).join('')}</select><small>Son nom, sa photo et son prix se remplissent tout seuls.</small></label>
        ${champ('Nom', `destockage.${i}.nom`, v.nom, { plus: 'maxlength="80"' })}
        <div class="deux">${champ('Nouveau prix, en $', `destockage.${i}.prix`, v.prix, { type: 'number', plus: 'min="1" step="1"' })}${champ('Ancien prix, en $', `destockage.${i}.ancienPrix`, v.ancienPrix, { type: 'number', plus: 'min="1" step="1"', aide: 'Il sera barré sur le site. Laissez la case vide s’il n’y en a pas.' })}</div>
        ${coche('Vendu : le véhicule reste affiché avec la mention « Vendu »', `destockage.${i}.vendu`, v.vendu)}
        ${ordre('destockage', i, l.length)}</fieldset>`).join('') || '<p>Aucun véhicule n’est en déstockage pour le moment.</p>'}
      <button class="bouton calme" type="button" data-agir="ajouter">Ajouter un véhicule</button></section></div>`;
  }
  dessiner();
  panneau.addEventListener('change', (ev) => {
    const i = ev.target.dataset.prendre;
    const x = i !== undefined && catalogue.find((c) => c.id === ev.target.value);
    if (!x) return;
    etat.destockage[i] = { nom: x.nom, image: x.image, prix: x.prix || null, ancienPrix: x.prix || null, vendu: false };
    sale(); dessiner();
  });
  brancher(panneau, etat, {
    dessiner,
    agir() { etat.destockage.push({ nom: '', image: '', prix: null, ancienPrix: null, vendu: false }); sale(); dessiner(); },
    async enregistrer() {
      const manque = etat.destockage.find((v) => !v.nom.trim() || (!v.prix && !v.vendu));
      if (manque) throw new Error(`Il manque le nom ou le prix ${manque.nom ? `de « ${manque.nom} »` : 'd’un véhicule'}. Complétez-le ou retirez-le, puis enregistrez.`);
      // La promo et les blocs sont relus au dernier moment, pour ne pas écraser un changement fait ailleurs.
      // Sans le droit sur l'accueil, on n'envoie que le déstockage, et le service garde le reste.
      const autre = peut('accueil') ? (await api('GET', 'accueil')).accueil : null;
      await api('PUT', 'accueil', { ...(autre ? { promo: autre.promo, blocs: autre.blocs } : {}), destockage: etat.destockage });
      return 'C’est enregistré. Le déstockage change sur le site dans cinq minutes environ.';
    },
  });
}

/* ---------- Les locations ---------- */
async function ongletLocations(panneau) {
  const { reglages, demandes: recues } = await api('GET', 'locations');
  const etat = { ...reglages, gammes: reglages.gammes.map((g) => ({ ...g, liste: g.vehicules.join('\n'), tarifs: { ...g.tarifs } })) };
  const tarif = (i, g, cle, libelle) => champ(libelle, `gammes.${i}.tarifs.${cle}`, g.tarifs[cle], { type: 'number', plus: 'min="0" step="1"' });
  function dessiner() {
    panneau.innerHTML = `<div class="formulaire large">
    <section><h2>Les gammes de location</h2><p>Chaque gamme a ses véhicules et ses quatre tarifs. Le site calcule le prix d’une demande avec ces tarifs. Un tarif à 0 refuse les demandes pour cette durée.</p>
      ${etat.gammes.map((g, i) => `<fieldset><legend>${e(g.nom || 'Nouvelle gamme')}</legend>${champ('Nom de la gamme', `gammes.${i}.nom`, g.nom, { plus: 'maxlength="90"' })}
        ${champ('Les véhicules de la gamme, un par ligne', `gammes.${i}.liste`, g.liste, { type: 'long', aide: 'Si la case reste vide, le client écrit lui-même le modèle qu’il veut.' })}
        <div class="deux">${tarif(i, g, 'jours13', 'Prix par jour, de 1 à 3 jours, en $')}${tarif(i, g, 'jours47', 'Prix par jour, de 4 à 7 jours, en $')}${tarif(i, g, 'mois1', 'Prix par mois, pour 1 mois, en $')}${tarif(i, g, 'mois3', 'Prix par mois, pour 2 ou 3 mois, en $')}</div>
        ${ordre('gammes', i, etat.gammes.length)}</fieldset>`).join('')}
      <button class="bouton calme" type="button" data-agir="ajouter">Ajouter une gamme</button></section>
    ${compte.proprietaire ? `<section><h2>Le message Discord</h2>${webhookChamp(etat.webhook, 'Chaque demande de location est envoyée dans ce salon. Gardez cette adresse pour vous.')}
      ${champ('Qui prévenir à chaque demande', 'mentions', etat.mentions, { type: 'long', lignes: 2, aide: 'Écrivez @here, ou le code d’un rôle comme <@&123456>. Si la case reste vide, personne n’est prévenu.'.replace(/</g, '&lt;') })}</section>` : ''}
    <section><h2>Les dernières demandes</h2>${demandes(recues, 'Aucune demande de location n’est arrivée pour le moment.', (d) => `${d.date} : ${d.nom}, ${d.vehicule}, ${d.totalTexte}`, (d) => [
      ['Téléphone', d.telephone], ['Radio D', d.discord || 'Non renseigné'], ['Gamme', d.gamme], ['Type', d.type],
      ['Durée', `${d.duree} ${d.type === 'Courte durée' ? 'jour(s)' : 'mois'}`], ['Tarif', d.unitaireTexte], ['Total', d.totalTexte],
      ['Personnalisé+', d.personnalise ? 'Oui' : 'Non'], ['VIP', d.vip || 'Aucun'], ['Notes', d.notes || 'Aucune note'],
    ])}</section></div>`;
  }
  dessiner();
  brancher(panneau, etat, {
    dessiner,
    agir() { etat.gammes.push({ nom: '', liste: '', tarifs: { jours13: null, jours47: null, mois1: null, mois3: null } }); sale(); dessiner(); },
    async enregistrer() {
      const gammes = etat.gammes.map(({ nom, liste, tarifs }) => ({
        nom, vehicules: liste.split('\n').map((v) => v.trim()).filter(Boolean),
        tarifs: Object.fromEntries(Object.entries(tarifs).map(([k, v]) => [k, v ?? 0])),
      }));
      if (gammes.some((g) => !g.nom.trim())) throw new Error('Une gamme n’a pas de nom. Donnez-lui un nom ou retirez-la, puis enregistrez.');
      await api('PUT', 'locations', { gammes, ...(compte.proprietaire ? { webhook: etat.webhook, mentions: etat.mentions } : {}) });
      return 'C’est enregistré. Le formulaire de location change sur le site dans cinq minutes environ.';
    },
  });
}

/* ---------- La précommande VIP ---------- */
async function ongletPrecommande(panneau) {
  const { reglages: etat, demandes: recues } = await api('GET', 'precommande');
  const nouveauChoix = () => ({ id: nouvelId('o'), nom: '', description: '', badge: '', precision: false });
  function dessiner() {
    panneau.innerHTML = `<div class="formulaire large">
    <section><h2>Les codes VIP</h2>${champ('Un code par ligne', 'codes', etat.codes, { type: 'long', lignes: 6, aide: 'Un client entre avec l’un de ces codes. Le même code peut servir autant de fois que vous voulez. Retirez une ligne pour fermer ce code.' })}</section>
    <section><h2>Les choix proposés au client</h2><p>Le client doit prendre un choix dans chaque catégorie avant d’envoyer sa précommande.</p>
      ${etat.categories.map((c, i) => `<fieldset><legend>${e(c.titre || 'Nouvelle catégorie')}</legend>${champ('Titre de la catégorie', `categories.${i}.titre`, c.titre, { plus: 'maxlength="80"' })}
        <label class="champ"><span>Étape où elle apparaît</span><select data-cle="categories.${i}.etape"><option value="esthetique">Esthétique</option><option value="livraison" ${c.etape === 'livraison' ? 'selected' : ''}>Livraison</option></select></label>
        <div class="lots">${c.options.map((o, j) => `<div class="lot">${champ('Nom du choix', `categories.${i}.options.${j}.nom`, o.nom, { plus: 'maxlength="80"' })}
          ${champ('Description', `categories.${i}.options.${j}.description`, o.description, { type: 'long', lignes: 3 })}
          ${champ('Petite étiquette, par exemple « Rare »', `categories.${i}.options.${j}.badge`, o.badge, { plus: 'maxlength="30"' })}
          ${coche('Le client doit écrire une précision', `categories.${i}.options.${j}.precision`, o.precision)}
          ${ordre(`categories.${i}.options`, j, c.options.length)}</div>`).join('')}</div>
        <button class="bouton calme" type="button" data-agir="choix" data-i="${i}">Ajouter un choix dans cette catégorie</button>
        <p>Les boutons ci-dessous déplacent ou retirent toute la catégorie.</p>${ordre('categories', i, etat.categories.length)}</fieldset>`).join('')}
      <button class="bouton calme" type="button" data-agir="categorie">Ajouter une catégorie</button></section>
    ${compte.proprietaire ? `<section><h2>Le message Discord</h2>${webhookChamp(etat.webhook, 'Chaque précommande est envoyée dans ce salon. Gardez cette adresse pour vous.')}</section>` : ''}
    <section><h2>Les dernières précommandes</h2>${demandes(recues, 'Aucune précommande n’est arrivée pour le moment.', (d) => `${d.date} : ${d.nom}, ${d.numero}`, (d) => [
      ['Code VIP', d.code], ['Couleur souhaitée', d.couleur], ...d.choix.map((c) => [c.titre, c.valeur]), ['Lieu de livraison', d.lieu], ['Demande spéciale', d.demande],
    ])}</section></div>`;
  }
  dessiner();
  brancher(panneau, etat, {
    dessiner,
    agir(geste, b) {
      if (geste === 'choix') etat.categories[b.dataset.i].options.push(nouveauChoix());
      else etat.categories.push({ id: nouvelId('c'), titre: '', etape: 'esthetique', options: [nouveauChoix()] });
      sale(); dessiner();
    },
    async enregistrer() {
      await api('PUT', 'precommande', { codes: etat.codes, categories: etat.categories, ...(compte.proprietaire ? { webhook: etat.webhook } : {}) });
      return 'C’est enregistré. La page de précommande utilise dès maintenant ces codes et ces choix.';
    },
  });
}

/* ---------- Le calendrier ---------- */
async function ongletCalendrier(panneau) {
  const reglable = peut('calendrier');
  const [lu, bilan] = await Promise.all([reglable ? api('GET', 'calendrier') : null, peut('bons') ? api('GET', 'calendrier/gagnants') : null]);
  const etat = lu?.reglages ?? {};
  const motsChoisis = lu?.motsChoisis ?? [];
  zone.querySelector('.enregistrer button').hidden = !reglable;
  function dessiner() {
    panneau.innerHTML = `<div class="formulaire large">
    ${reglable ? `<section><h2>Les clients</h2>${champ('Un nom par ligne', 'clients', etat.clients, { type: 'long', lignes: 10, aide: 'Seules ces personnes peuvent ouvrir leur calendrier.' })}
      <details class="question"><summary>Un client a oublié son mot secret (${motsChoisis.length} ${motsChoisis.length > 1 ? 'mots choisis' : 'mot choisi'})</summary><ul class="mots">${motsChoisis.map((n) => `<li>${e(n)}<button type="button" data-agir="effacer" data-nom="${e(n)}">Effacer son mot secret</button></li>`).join('') || '<li>Personne n’a encore choisi de mot secret.</li>'}</ul></details></section>
    <section><h2>Les cadeaux</h2><p>Chaque jour a 4 cadeaux possibles, avec leurs chances en %.</p>${etat.jours.map((j, d) => `<details class="question"><summary>${d ? d + 1 : '1er'} décembre : ${e(j.map((c) => c.prix).filter(Boolean).join(', ') || 'aucun cadeau')}</summary><div class="lots">${j.map((c, s) => `<div class="lot">${champ(`Cadeau ${s + 1}`, `jours.${d}.${s}.prix`, c.prix)}${champ('Chances, en %', `jours.${d}.${s}.probabilite`, c.probabilite, { type: 'number', plus: 'min="0" max="100" step="any"' })}${photo(`jours.${d}.${s}.image`, c.image)}</div>`).join('')}</div></details>`).join('')}</section>` : ''}
    ${bilan ? `<section><h2>Les bons gagnés en ${bilan.annee}</h2><button class="bouton calme" type="button" data-agir="csv">Télécharger la liste</button><div class="tableau"><table><thead><tr><th>Jour</th><th>Client</th><th>Cadeau</th><th>Bon</th><th>Remis</th></tr></thead><tbody>${bilan.gagnants.map((g) => `<tr><td>${g.jour}</td><td>${e(g.client)}</td><td>${e(g.prix)}</td><td>${e(g.bon)}</td><td><button type="button" data-agir="remis" data-bon="${e(g.bon)}">${g.remisLe ? 'Remis, annuler' : 'Marquer comme remis'}</button></td></tr>`).join('') || '<tr><td colspan="5">Aucune case ouverte pour l’instant.</td></tr>'}</tbody></table></div></section>` : ''}
    ${reglable ? `<section><h2>Le message Discord</h2>${compte.proprietaire ? champ('Adresse du webhook', 'webhook', etat.webhook, { type: 'password', plus: 'autocomplete="off"' }) : ''}${champ('Message envoyé à chaque case ouverte', 'modeleDiscord', etat.modeleDiscord, { type: 'long', lignes: 6, aide: 'Les mots entre accolades sont remplacés : {client}, {day}, {prize}, {voucher}, {image}.' })}</section>
    <section><h2>Essayer le calendrier</h2>${coche('Mode test : tant que vous êtes connecté ici, vous ouvrez les cases sans prendre celles des clients', 'modeTest', etat.modeTest)}${champ('Faire comme si on était le (décembre)', 'jourTest', etat.jourTest, { type: 'number', plus: 'min="1" max="25"' })}</section>` : ''}</div>`;
  }
  dessiner();
  brancher(panneau, etat, {
    dessiner,
    async agir(geste, b) {
      try {
        if (geste === 'effacer') {
          const r = await api('POST', 'calendrier/effacer-secret', { nom: b.dataset.nom });
          motsChoisis.splice(motsChoisis.indexOf(b.dataset.nom), 1); b.parentElement.remove(); dire(r.message);
        } else if (geste === 'remis') {
          const g = bilan.gagnants.find((x) => x.bon === b.dataset.bon);
          const r = await api('POST', 'calendrier/remis', { bon: g.bon, remis: !g.remisLe });
          g.remisLe = g.remisLe ? null : 'maintenant'; b.textContent = g.remisLe ? 'Remis, annuler' : 'Marquer comme remis'; dire(r.message);
        } else {
          Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([bilan.csv], { type: 'text/csv' })), download: bilan.fichier }).click();
        }
      } catch (err) { dire(err.message, true); }
    },
    async enregistrer() {
      const envoi = { ...etat };
      if (!compte.proprietaire) { delete envoi.webhook; delete envoi.mentions; }
      await api('PUT', 'calendrier', envoi);
      return 'C’est enregistré. Le calendrier est à jour.';
    },
  });
}

// Ce que les pages Produits et Équipe empruntent à celle-ci.
const outils = { api, base, propre, sale, apercus, medias, compte: () => compte };

async function demarrer() {
  if (!service) { zone.innerHTML = '<h1>Réglages du site</h1><p>Le service des réglages n’est pas encore branché : cette page marchera dès qu’il sera en ligne.</p>'; return; }
  if (!jeton) { connexion(); return; }
  zone.innerHTML = '<p>Un instant…</p>';
  try {
    compte = (await api('GET', 'compte')).compte;
    entrer();
  } catch (err) {
    if (!jeton) { connexion(err.message); return; }
    zone.innerHTML = `<div class="connexion"><p class="message" role="alert">${e(err.message)}</p><button class="bouton" type="button">Réessayer</button></div>`;
    zone.querySelector('button').onclick = demarrer;
  }
}
demarrer();
