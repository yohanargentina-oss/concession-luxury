// Construit le site : contenu/*.json + images/ + site/ -> dist/ (mise en ligne : outils/mettre-en-ligne.mjs)
// node outils/construire.mjs                      (adresse réglée dans contenu/site.json)
// BASE= SITE=https://auto.exemple.fr node outils/construire.mjs   (adresse à la racine)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adresse, blocs, destockage, e, image, prix, promo } from '../site/gabarits/accueil.mjs';
import { MENU, MENU2 } from '../site/gabarits/menu.mjs';
import { PAR_PAGE, appliquer, carte, cle, fiche, fil, photo, rang, similaires, voisins } from '../site/gabarits/boutique.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.env.SORTIE || join(RACINE, 'dist');
const lire = (f) => JSON.parse(readFileSync(join(RACINE, 'contenu', f), 'utf8'));

const reglages = lire('site.json');
const BASE = (process.env.BASE ?? reglages.base ?? '').replace(/\/+$/, '');
const SERVICE = (process.env.SERVICE ?? reglages.service ?? '').replace(/\/+$/, '');
const SITE = (process.env.SITE ?? reglages.adresse ?? '').replace(/\/+$/, '');
// Ce que les réglages ont changé dans la boutique depuis (contenu/boutique.json) passe par-dessus le catalogue.
const changes = existsSync(join(RACINE, 'contenu/boutique.json')) ? lire('boutique.json') : {};
const produits = appliquer(lire('produits.json'), changes);
const accueil = lire('accueil.json');
const textes = lire('textes.json');
const { gammes } = lire('locations.json');
const slugs = lire('categories.json');
const icones = JSON.parse(readFileSync(join(RACINE, 'site/icones.json'), 'utf8'));

const NOM = 'Luxury Auto';
const u = (chemin = '') => adresse(chemin, BASE) || `${BASE}/`;
const img = (src, o = {}) => image(src, { base: BASE, ...o });

// Une empreinte dans l'adresse : après une mise à jour, personne ne garde l'ancienne feuille de style.
const empreinte = (f) => createHash('sha1').update(readFileSync(join(RACINE, 'site', f))).digest('hex').slice(0, 8);
const actif = (f) => `${BASE}/${f}?v=${empreinte(f)}`;

const { caches } = existsSync(join(RACINE, 'contenu/menu.json')) ? lire('menu.json') : { caches: [] }; // enlevées du menu dans les réglages
// Les textes gardent leur gras et leurs listes ; toute autre balise est affichée telle quelle.
const riche = (t) => e(t).replace(/&lt;(\/?(?:strong|em|ul|li)|br)&gt;/g, '<$1>').replace(/&amp;amp;/g, '&amp;');
const donnees = (id, v) => `<script type="application/json" id="${id}">${JSON.stringify(v).replace(/</g, '\\u003c')}</script>`;

function page(chemin, { titre, description, corps, partage = 'images/pages/accueil/zentorno-1280.webp', script = '', styles = [], classe = '', cache = false }) {
  const liens = (liste) => liste.map(([c, t]) => `<a href="${u(c)}" data-menu="${c}"${caches.includes(c) ? ' data-menu-cache' : ''}${c === chemin ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(titre)}</title>
<meta name="description" content="${e(description)}">
${cache ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(SITE)}/${chemin}">
<meta property="og:title" content="${e(titre)}"><meta property="og:description" content="${e(description)}">
<meta property="og:image" content="${e(SITE)}/${partage}"><meta property="og:type" content="website"><meta property="og:locale" content="fr_FR">`}
<meta name="theme-color" content="#000000">
<link rel="icon" href="${u('images/marque/icone.png')}">
<link rel="preload" href="${u('polices/BebasNeue-400.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${actif('style.css')}">${styles.map((s) => `<link rel="stylesheet" href="${actif(s)}">`).join('')}
</head>
<body class="${classe}">
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="tete"><div class="tete-rang">
  <a class="logo" href="${u()}"><img src="${u('images/marque/logo-480.webp')}" width="480" height="485" alt="Luxury Cars, retour à l’accueil"></a>
  <nav class="menu" aria-label="Menu principal">${liens(MENU)}</nav>
  <details class="tiroir"><summary aria-label="Menu">${icones.menu}${icones.fermer}</summary><nav aria-label="Menu">${liens(MENU)}</nav></details>
  <form class="chercher" role="search" action="${u('boutique/')}"><input type="search" name="q" placeholder="Rechercher ..." aria-label="Rechercher un véhicule" autocomplete="off"><button aria-label="Rechercher">${icones.loupe}</button></form>
</div></header>
<main id="contenu">${corps}</main>
<footer class="pied"><nav aria-label="Autres pages">${liens(MENU2)}</nav><p class="or">2025 LUXURY AUTO – ALL RIGHTS RESERVED.</p></footer>
<script>window.LUXURY=${JSON.stringify({ base: BASE, service: SERVICE }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${actif('js/menu.js')}"></script>
${script ? `<script type="module" src="${actif(script)}"></script>` : ''}
</body>
</html>`;
  const sortie = join(DIST, chemin, 'index.html');
  mkdirSync(dirname(sortie), { recursive: true });
  writeFileSync(sortie, html);
}

const categories = [...produits.reduce((m, p) => {
  for (const c of p.categories) m.set(c, [...(m.get(c) || []), p]);
  return m;
}, new Map())].sort((a, b) => rang(a[0]) - rang(b[0]));
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

/* Accueil */
const SERVICES = [['voiture', 'Véhicule de luxe', 'ici, chaque véhicule a une âme.'], ['outils', 'Accompagnement personnalisé', 'conseils experts, et discrétion garantie.'], ['livraison', 'Livraison sur demande', 'un service sur mesure, à la hauteur de vos attentes.'], ['contrat', 'Contrats de vente', 'Simples, clairs et sécurisés.']];
const MARQUES = [['Vapid', 'vapid-gtao-logo', 74], ['BF', 'bf-logo-gtao', 66], ['Coil', 'coil-gtao-logo', 110], ['HVY', 'name-iv-hvy', 110], ['Revolter', 'revolter-gtav-detail', 97], ['Benefactor', 'benefactor-gtao-logo', 110], ['Pfister', 'pfister-gtao-logo', 99], ['Grotti', 'grotti-gtav-logo', 84], ['Brute', 'brute', 110], ['Obey', 'obey-logo-badge-gtao', 89]];
page('', {
  titre: 'Luxury Auto – Concessionnaire automobile',
  description: `Véhicules d’exception, service irréprochable : ${produits.length} véhicules et services à voir chez Luxury Auto, à Los Santos.`,
  classe: 'accueil', script: 'js/accueil.js',
  corps: `
<section class="entete" data-video="rZRW89ME3nE"><img class="entete-fond" src="${u('images/entete/auto.webp')}" width="1280" height="720" alt="" fetchpriority="high"><h1 class="or">Bienvenue au Luxury AUTOs</h1></section>
<div class="boite"><p class="gros devise or">Véhicules d’exception, service irréprochable.</p><p class="intro or">Situé au sud, Luxury Auto vous ouvre les portes d’un univers où le luxe rencontre la performance.<br>Nous sélectionnons les plus belles voitures du marché pour une clientèle exigeante, passionnée et attachée au raffinement.</p></div>
${promo(accueil.promo, BASE)}
${blocs(accueil.blocs, BASE)}
<h2 class="gros expertise or">Notre expertise va plus loin :</h2>
<ul class="services">${SERVICES.map(([ic, t, d]) => `<li>${icones[ic]}<h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul>
<h2 class="gros titre-marques or">Nos Marques</h2>
<ul class="marques">${MARQUES.map(([nom, src, l]) => `<li style="--l:${l}px">${img(`images/pages/accueil/${src}-480.webp`, { alt: nom, tailles: '' })}</li>`).join('')}</ul>`,
});

/* Boutique et fiches */
const parPrix = [...produits].sort((a, b) => b.prix - a.prix);
page('boutique/', {
  titre: 'Boutique – Luxury Auto', description: `Le catalogue complet de Luxury Auto : ${produits.length} véhicules et services, avec leurs prix.`, script: 'js/boutique.js',
  corps: `<div class="boutique"><h1 class="vh">Boutique</h1>${fil(BASE, ['Boutique'])}
  <nav class="rayons" aria-label="Catégories"><p class="or">Catégories :</p><ul>${categories.map(([n, l]) => `<li><a href="${u(`boutique/?rayon=${cle(n)}`)}" data-rayon="${cle(n)}">${e(n)} <span>(${l.length})</span></a></li>`).join('')}</ul></nav>
  <div class="etalage">
    <div class="barre"><p class="compte" aria-live="polite">Affichage de 1–${PAR_PAGE} sur ${produits.length} résultats</p>
    <select name="tri" aria-label="Trier les véhicules"><option value="plus">Tri par tarif décroissant</option><option value="moins">Tri par tarif croissant</option><option value="recent">Tri du plus récent au plus ancien</option><option value="nom">Tri par nom</option></select></div>
    <ul class="vehicules">${parPrix.map((p, i) => carte(p, i, { base: BASE }).replace('<li ', `<li data-recent="${produits.indexOf(p)}" `)).join('')}</ul>
    <p class="rien" hidden>Aucun véhicule ne correspond à votre recherche. <a href="${u('boutique/')}">Voir toute la boutique</a></p>
    <nav class="pages" aria-label="Pages de la boutique"></nav>
  </div>
</div>`,
});
const liseuse = `<dialog class="liseuse" aria-label="Photo en grand"><img alt=""><button type="button" class="fermer" data-fermer aria-label="Fermer">${icones.fermer}</button></dialog>`;
for (const p of produits) {
  page(`produit/${p.id}/`, {
    titre: `${p.nom} – Luxury Auto`, partage: photo(p), script: 'js/fiche.js',
    description: `${p.nom} chez Luxury Auto. ${p.prix ? `Prix : ${prix(p.prix)}. ` : ''}${(p.description || '').replace(/\s*\n\s*/g, ', ')}`.slice(0, 155),
    corps: `${fiche(p, { base: BASE, loupe: icones.loupe })}
${voisins(similaires(p, produits), () => ({ base: BASE }))}
${liseuse}`,
  });
}
// La page des articles ajoutés depuis la dernière mise en ligne : vide ici, le navigateur la remplit (produit/?v=…).
page('produit/', {
  titre: 'Article – Luxury Auto', description: '', script: 'js/fiche.js', cache: true,
  corps: `<div data-neuve><div class="boite perdu"><p role="status">La fiche de l’article se charge.</p></div></div>
<template id="loupe">${icones.loupe}</template>
${liseuse}`,
});

/* Déstockage, programme VIP, peintures, événements, plan */
page('destockage/', {
  script: 'js/destockage.js',
  titre: 'Déstockage – Luxury Auto', description: 'Les véhicules en déstockage chez Luxury Auto, avec l’ancien prix et le nouveau.',
  corps: `<div class="soldes"><h1 class="or">Déstockage – Retrouvez ici nos vehicules en destockage. Tout doit disparaitre.</h1><ul>${destockage(accueil.destockage, BASE)}</ul></div>`,
});
page('programme-v-i-p/', {
  titre: 'Programme V.I.P – Luxury Auto', description: 'VIP Business, Confort, Éminent, Signature et Prestige : les prix et les avantages de chaque formule chez Luxury Auto.',
  corps: `<h1 class="vh">Programme V.I.P</h1><div class="formules">${textes.vip.map((v, i) => `<section class="cadre-seul">${img(v.image, { alt: '', tailles: '450px', tot: i === 0 })}<div class="or">${riche(v.html)}</div></section>`).join('')}</div>`,
});
page('paint/', {
  titre: 'Peintures Premium – Luxury Auto', description: `${textes.peintures.length} couleurs premium, réservées à l’achat d’un véhicule neuf chez Luxury Auto.`, script: 'js/peintures.js',
  corps: `<div class="boite peintures"><div class="peintures-tete"><h1>Peintures Premium</h1><h2 class="t4">Disponibles exclusivement à l’achat d’un véhicule neuf, sur demande au vendeur.</h2><h2 class="t5">⚠️ Attention : Ces couleurs d’usine sont irremplaçables. Toute modification en atelier entraîne leur perte définitive.</h2><p><em>(Photos à titre informatif : le rendu final varie selon le nacrage et la perception de chacun.)</em></p><h2 class="t4">Voici notre sélection de couleurs premium exclusives, Cliquez sur les miniatures pour agrandir :</h2></div>
<ul class="teintes">${textes.peintures.map((p) => `<li><button type="button" data-src="${u(p.image)}" data-texte="${e(p.texte)}">${img(p.image, { alt: '', tailles: '(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 265px' })}<span class="teinte-nom">${e(p.nom)}<span>${p.prix} $</span></span></button></li>`).join('')}</ul>
<div class="peintures-bas"><p class="t4">La présence d’un membre de la direction est obligatoire.</p><h2 class="t3">(Couleurs Basiques) :</h2><h3 class="t5">Tarifs par Catégorie</h3><p class="t4">Compacte : 500 $ | Coupés : 10.000 $ | Gang : 5.000 $ | Muscles : 7.500 $ | Off-Road : 30.000 $ | Sedans : 15.000 $</p><p class="t4">| Sport : 50.000 $ | Sports Classics : 40.000 $ | Super : 200.000 $ | SUV : 60.000 $ | Vans : 3.500 $</p><p class="t3">Option Gratuite : Le Noir, le Blanc et le Gris sont offerts gratuitement sur simple demande.</p></div></div>
<dialog class="teinte-vue" aria-label="Couleur en grand"><img alt=""><h2></h2><p class="teinte-prix"></p><p></p><button type="button" class="fermer" data-fermer aria-label="Fermer">${icones.fermer}</button></dialog>`,
});
const ev = textes.evenements;
page('evenements/', {
  titre: 'Événements – Luxury Auto', description: 'La grande soirée de vente de véhicules d’occasion sur la plage, avec ses partenaires.',
  corps: `<h1 class="vh">Événements</h1><section class="evenement">${img(ev.image, { alt: 'L’affiche de la soirée de vente sur la plage', tailles: '270px', tot: true })}<div><h2>${e(ev.titre)}</h2>${ev.paragraphes.map((p) => `<p>${riche(p)}</p>`).join('')}</div></section>`,
});
page('ou-sommes-nous/', {
  titre: 'Ou sommes-nous ? – Luxury Auto', description: 'La concession Luxury Auto est au cœur de Los Santos, à quelques pas de la route principale et du gouvernement.',
  corps: `<div class="boite plan"><h1 class="or">${riche(textes.plan.textes[0])}</h1><div class="cadre-plan">${img(textes.plan.image, { alt: 'Carte GPS : la concession est au cœur de Los Santos, au point rouge', tailles: '(max-width: 767px) 100vw, 514px', tot: true })}<p class="or">${e(textes.plan.textes[1])}</p></div></div>`,
});

/* Calendrier, locations, précommande et réglages : la page est vide de tout secret, le service décide. */
page('calendrier/', {
  titre: 'Calendrier – Luxury Auto', description: 'Du 1er au 25 décembre, une case à ouvrir chaque jour et un cadeau à venir chercher chez Luxury Auto.', script: 'js/calendrier.js', classe: 'jeu',
  corps: `<div class="calendrier"><h1>Calendrier de l’Avent Luxury Auto</h1><p class="calendrier-intro">Entre ton nom exact pour afficher le calendrier. Clique sur la case du jour pour révéler ton cadeau.</p><div id="calendrier"></div><p class="calendrier-pied">Luxury Auto — Édition Noël</p></div>
<div class="boite avent-textes">${['Le calendrier de l’Avent Luxury Auto ouvre ses portes.', 'Derrière chaque numéro se cachent des surprises incroyables. Et même une chance de repartir avec un véhicule en série limitée.', 'Le calendrier est avantageux à un niveau jamais vu. Chaque ouverture vaut le détour.', 'Son prix : 8 millions, à acheter auprès de la direction du luxury.', 'Offre-toi la chance unique de décrocher des bijoux sur roues, c’est maintenant.', 'Le Luxury auto vous souhaite de joyeuses fêtes!'].map((t) => `<p>${t}</p>`).join('')}</div>`,
});
const champ = (libelle, nom, dedans, plus = '') => `<div class="lar-field" ${plus}><label for="lar-${nom}">${libelle}</label>${dedans}</div>`;
const saisie = (libelle, nom, plus = '') => champ(libelle, nom, `<input id="lar-${nom}" name="${nom}" ${plus}>`);
const choix = (libelle, nom, premier, options) => champ(libelle, nom, `<select id="lar-${nom}" name="${nom}"><option value="">${premier}</option>${options.map((o) => `<option>${e(o)}</option>`).join('')}</select>`);
page('locations/', {
  titre: 'Locations – Luxury Auto', description: 'Louez un véhicule chez Luxury Auto, de 1 à 7 jours ou de 1 à 3 mois : choisissez la gamme et voyez le prix tout de suite.', script: 'js/locations.js',
  corps: `<div class="lar-wrap"><h1 class="lar-title">Demande de location • Luxury Autos</h1>
<form class="lar-card" novalidate>
  <div class="lar-grid lar-grid-3">${saisie('Nom / prénom', 'nom', 'autocomplete="name" maxlength="80" required')}${saisie('Téléphone', 'telephone', 'autocomplete="tel" maxlength="60" required')}${saisie('Radio D (pseudo)', 'discord', 'maxlength="80" placeholder="Ex: calvindiamond"')}</div>
  <div class="lar-grid lar-grid-2">${choix('Gamme', 'gamme', 'Choisir une gamme', gammes.map((g) => g.nom))}${choix('Type de location', 'type', 'Choisir un type', ['Courte durée', 'Longue durée'])}
    ${choix('Véhicule', 'modele', 'Choisir un véhicule', []).replace('class="lar-field"', 'class="lar-field" hidden')}${saisie('Véhicule (au choix)', 'libre', 'maxlength="80" placeholder="Écris le modèle souhaité"')}
    ${champ('Durée', 'duree', '<input id="lar-duree" name="duree" type="number" min="1" step="1" inputmode="numeric" aria-describedby="lar-aide" required><div class="lar-hint" id="lar-aide"></div>')}</div>
  <div class="lar-grid lar-grid-2 lar-bas"><label class="lar-check"><input type="checkbox" name="personnalise"> Option personnalisé+ (+15%)</label>${choix('VIP', 'vip', 'Aucun', ['VIP Confort', 'VIP Éminent', 'VIP Signature', 'VIP Prestige'])}</div>
  ${champ('Notes (optionnel)', 'notes', '<textarea id="lar-notes" name="notes" maxlength="900" placeholder="Adresse, horaires, demandes particulières..."></textarea>')}
  <div class="lar-estimate"><div class="lar-estimate-title">Prix estimé</div><div class="lar-estimate-value" aria-live="polite">—</div><div class="lar-estimate-sub"></div></div>
  <div class="lar-actions"><button type="submit">Envoyer</button><button type="reset">Réinitialiser</button></div>
  <div class="lar-status" role="status"></div>
  <input type="text" name="website" value="" tabindex="-1" autocomplete="off" class="lar-hp" aria-hidden="true">
</form></div>${donnees('gammes', gammes)}`,
});
page('preorder-vip/', { titre: 'Précommande VIP – Luxury Auto', description: 'Le portail des clients VIP : précommandez un véhicule de luxe et choisissez sa configuration.', script: 'js/precommande.js', styles: ['precommande.css'], corps: '<h1 class="vh">Précommande VIP</h1><div id="precommande"></div>' });
/* Les réglages : une page à part, sans l'en-tête ni le pied du site, rangée comme l'admin de WordPress. */
mkdirSync(join(DIST, 'wp-admin'), { recursive: true });
writeFileSync(join(DIST, 'wp-admin/index.html'), `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Réglages – Luxury Auto</title>
<link rel="icon" href="${u('images/marque/icone.png')}">
<link rel="stylesheet" href="${actif('admin/admin.css')}">
</head>
<body>
<main id="reglages"></main>
<script>window.LUXURY=${JSON.stringify({ base: BASE, service: SERVICE, style: actif('style.css') }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${actif('js/reglages.js')}"></script>
</body>
</html>`);

/* Les anciennes adresses mènent au bon endroit. */
for (const [de, vers] of [['reglages/', 'wp-admin/'], ['formulaireloc/', 'locations/'], ...Object.entries(slugs).map(([s, n]) => [`categorie-produit/${s}/`, `boutique/?rayon=${cle(n)}`])]) {
  mkdirSync(join(DIST, de), { recursive: true });
  writeFileSync(join(DIST, de, 'index.html'), `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Luxury Auto</title><link rel="canonical" href="${e(SITE)}/${vers}"><meta http-equiv="refresh" content="0; url=${u(vers)}"><a href="${u(vers)}">Continuer vers la page</a></html>`);
}
page('perdu/', { titre: 'Page introuvable – Luxury Auto', description: '', cache: true, corps: `<div class="boite perdu"><h1>Cette page n’existe pas</h1><p>Elle a peut-être changé d’adresse. Vous trouverez tous les véhicules dans la boutique.</p><a class="bouton" href="${u('boutique/')}">Aller à la boutique</a></div>` });
cpSync(join(DIST, 'perdu/index.html'), join(DIST, '404.html'));
rmSync(join(DIST, 'perdu'), { recursive: true });

cpSync(join(RACINE, 'images'), join(DIST, 'images'), { recursive: true });
for (const d of ['js', 'admin', 'polices', 'gabarits', 'style.css', 'precommande.css']) if (existsSync(join(RACINE, 'site', d))) cpSync(join(RACINE, 'site', d), join(DIST, d), { recursive: true });
// Les morceaux de code s'appellent entre eux avec la même empreinte : après une mise à jour, aucun navigateur ne mélange ancien et nouveau.
const modules = ['js', 'gabarits'].flatMap((d) => readdirSync(join(DIST, d)).map((f) => join(DIST, d, f)));
const version = createHash('sha1').update(modules.map((f) => readFileSync(f)).join('')).digest('hex').slice(0, 8);
for (const f of modules) writeFileSync(f, readFileSync(f, 'utf8').replace(/(\bfrom '\.{1,2}\/[\w./-]+)'/g, `$1?v=${version}'`));
// Le dossier d'une image => sa place dans la bibliothèque, quand le nom diffère.
const DOSSIERS = { entete: 'marque' };
/* La bibliothèque d'images des réglages : tout ce qui est dans images/, avec un nom et une date quand on les connaît. */
const dimensions = (o) => {
  const mot = o.toString('latin1', 12, 16);
  if (mot === 'VP8X') return [o.readUIntLE(24, 3) + 1, o.readUIntLE(27, 3) + 1];
  if (mot === 'VP8L') { const n = o.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (mot === 'VP8 ') return [o.readUInt16LE(26) & 0x3fff, o.readUInt16LE(28) & 0x3fff];
  if (o.toString('latin1', 1, 4) === 'PNG') return [o.readUInt32BE(16), o.readUInt32BE(20)];
  return [];
};
const anciennes = new Map((existsSync(join(RACINE, 'contenu/bibliotheque.json')) ? lire('bibliotheque.json') : []).map((x) => [x.c, x]));
const nomsProduits = new Map(produits.flatMap((p) => p.images.map((x, i) => [photo(p, i), p.images.length > 1 ? `${p.nom}, image ${i + 1}` : p.nom])));
const fichiersImages = readdirSync(join(RACINE, 'images'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(webp|png|jpe?g)$/i.test(f.name))
  .map((f) => join(f.parentPath, f.name).slice(RACINE.length + 1).replaceAll('\\', '/').replace(/^\/+/, ''));
const toutes = new Set(fichiersImages);
const bibliotheque = fichiersImages.filter((c) => !/-480\.webp$/.test(c) || !toutes.has(c.replace(/-480\.webp$/, '-1280.webp'))).filter((c) => !/^$/.test(c)).map((c) => {
  const o = readFileSync(join(RACINE, c));
  const [l, h] = dimensions(o);
  const p = c.replace(/-1280\.webp$/, '-480.webp');
  const vieille = anciennes.get(c);
  const dossier = c.split('/')[1];
  const [, a, m, j, heure] = /\/(\d{4})(\d\d)(\d\d)-(\d{4})-[^/]+$/.exec(c) || [];
  return {
    c, ...(p !== c && toutes.has(p) ? { p } : {}), g: DOSSIERS[dossier] || dossier,
    t: nomsProduits.get(c) || (/^[0-9a-f]{8}-[0-9a-f-]{20,}$/.test(vieille?.t) ? 'Image sans nom' : vieille?.t) || c.split('/').pop().replace(/(-1280)?\.\w+$/, '').replace(/-[0-9a-f]{10}$/, '').replace(/^\d{8}-\d{4}-/, '').replace(/[-_]+/g, ' '),
    d: a ? `${a}-${m}-${j} ${heure}` : vieille?.d || '', l, h, o: o.length,
  };
});
mkdirSync(join(DIST, 'contenu'), { recursive: true });
writeFileSync(join(DIST, 'contenu/images.json'), JSON.stringify(bibliotheque));
writeFileSync(join(DIST, 'contenu/produits.json'), JSON.stringify(produits.map((p) => ({ id: p.id, nom: p.nom, prix: p.prix, image: photo(p) }))));
// La liste entière, pour l'onglet Boutique des réglages.
writeFileSync(join(DIST, 'contenu/produits-complets.json'), JSON.stringify(produits));
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nDisallow: ${BASE}/wp-admin/\nDisallow: ${BASE}/reglages/\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`);
const pages = [...MENU.map((m) => m[0]), ...MENU2.map((m) => m[0]), 'paint/', 'evenements/', 'preorder-vip/', ...produits.map((p) => `produit/${p.id}/`)];
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${e(SITE)}/${p}</loc></url>`).join('')}</urlset>`);
writeFileSync(join(DIST, '.nojekyll'), '');
if (reglages.domaine && !BASE) writeFileSync(join(DIST, 'CNAME'), reglages.domaine);
console.log(`${pages.length + 4} pages construites dans ${DIST}`);
