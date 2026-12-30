import { adresse, e } from '../gabarits/accueil.mjs?v=0e132616';

const { base, service } = window.LUXURY;
const zone = document.querySelector('#calendrier');
const CLE = 'luxury_advent_client';
const RESEAU = 'Pas de connexion pour l’instant. Réessaie dans un moment.';
const BON = 'Montre ce bon au Luxury pour recevoir ton cadeau.';
const PHASES = {
  before: 'Le calendrier ouvre le 1er décembre. Reviens ce jour-là pour la première case.',
  after: 'Le calendrier est fini pour cette année. Merci d’avoir joué avec nous !',
};
// Connecté aux réglages avec le mode test : on essaie les cases sans prendre celles des clients.
const jeton = sessionStorage.getItem('luxury_jeton');
let moi = { nom: '', secret: '' };
let etape = 'nom';
let occupe = false;

zone.innerHTML = `
<form class="avent-entree" novalidate>
  <div class="avent-rang"><label><span></span><input maxlength="60" autocomplete="off" spellcheck="false"></label><button type="submit"></button></div>
  <p class="aide"></p>
  <button class="lien" type="button">Ce n’est pas mon nom</button>
</form>
<div class="avent-qui" hidden><h2></h2><button class="lien" type="button">Ce n’est pas toi ? Change de nom</button></div>
<p class="message" role="status"></p>
<ol class="avent" hidden></ol>`;
const form = zone.querySelector('form');
const champ = form.querySelector('input');
const [valider, retour] = form.querySelectorAll('button');
const qui = zone.querySelector('.avent-qui');
const message = zone.querySelector('.message');
const grille = zone.querySelector('.avent');

const memoire = {
  lire() { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } },
  ecrire(v) { try { if (v) localStorage.setItem(CLE, JSON.stringify(v)); else localStorage.removeItem(CLE); } catch { /* navigation privée */ } },
};
const dire = (t, info = false) => { message.textContent = t || ''; message.classList.toggle('info', info); };

async function demander(chemin, corps) {
  if (!service) return { ok: false, code: 'reseau', message: 'Le calendrier est fermé pour le moment. Reviens plus tard.' };
  try {
    const r = await fetch(`${service}/api/calendrier/${chemin}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
      body: JSON.stringify({ nom: moi.nom, secret: moi.secret, ...corps }),
    });
    return await r.json();
  } catch { return { ok: false, code: 'reseau', message: RESEAU }; }
}

function montrerEtape(nouvelle, { nom = '', proposition = '' } = {}) {
  etape = nouvelle;
  form.hidden = false; qui.hidden = true; grille.hidden = true;
  const [titre, aide, bouton] = {
    nom: ['Nom + prénom', '', 'Continuer'],
    choisir: [`${nom}, choisis ton mot secret`, 'Tu peux garder celui-ci ou écrire le tien. Retiens-le bien : il te servira chaque jour pour ouvrir ta case.', 'Ouvrir'],
    demander: [`${nom}, écris ton mot secret`, 'C’est celui que tu as choisi à ta première visite.', 'Ouvrir'],
  }[nouvelle];
  form.querySelector('span').textContent = titre;
  form.querySelector('.aide').textContent = aide;
  valider.textContent = bouton;
  retour.hidden = nouvelle === 'nom';
  champ.placeholder = nouvelle === 'nom' ? 'Ex: Paul Veronneau' : '';
  champ.value = nouvelle === 'nom' ? moi.nom : proposition;
}

const contenuGagne = (d, g) => `<div class="case gagnee"><b>${d}</b>${g.image ? `<img src="${e(adresse(g.image, base))}" alt="" loading="lazy">` : ''}<p>${e(g.prize || 'Surprise Luxury Auto 🎁')}</p>${g.voucher ? `<small>Bon n°<strong>${e(g.voucher)}</strong></small>` : ''}</div>`;

function montrerCases({ name, today, phase, scratches }) {
  form.hidden = true; qui.hidden = false; grille.hidden = false;
  qui.querySelector('h2').textContent = `Calendrier de ${name}`;
  const gagnes = new Map(scratches.map((s) => [s.day, s]));
  grille.innerHTML = Array.from({ length: 25 }, (_, i) => i + 1).map((d) => {
    if (gagnes.has(d)) return `<li>${contenuGagne(d, gagnes.get(d))}</li>`;
    if (today && d <= today) return `<li><button class="case ouvrable" type="button" data-jour="${d}"><b>${d}</b><i aria-hidden="true">🎁</i><span>CLIQUE POUR RÉVÉLER</span></button></li>`;
    return `<li><div class="case fermee"><b>${d}</b><i aria-hidden="true">🎁</i><span>${phase === 'after' ? 'Case fermée' : `Disponible le ${d}/12`}</span></div></li>`;
  }).join('');
  dire(PHASES[phase] || (gagnes.has(today) ? BON : ''), true);
}

async function entrer(parLui) {
  valider.disabled = true;
  if (parLui) dire('Un instant…', true);
  const r = await demander('entrer', { creer: etape === 'choisir' });
  valider.disabled = false;
  if (r.ok) { memoire.ecrire(moi); montrerCases(r); return; }
  if (r.code === 'choose') { montrerEtape('choisir', { nom: r.name, proposition: r.suggestion || champ.value }); dire(r.message); champ.focus(); return; }
  if (r.code === 'ask' || r.code === 'wrong') {
    memoire.ecrire(null);
    montrerEtape('demander', { nom: r.name });
    dire(r.code === 'wrong' && parLui ? r.message : '');
    champ.focus();
    return;
  }
  if (r.code === 'unknown') { memoire.ecrire(null); montrerEtape('nom'); }
  dire(parLui || r.code !== 'unknown' ? r.message : '');
}

form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const v = champ.value.trim();
  if (!v) { dire(etape === 'nom' ? 'Écris ton nom et ton prénom d’abord.' : 'Écris ton mot secret d’abord.'); champ.focus(); return; }
  if (etape === 'nom') moi = { nom: v, secret: '' }; else moi.secret = v;
  entrer(true);
});
function recommencer() { memoire.ecrire(null); moi = { nom: '', secret: '' }; montrerEtape('nom'); dire(''); champ.focus(); }
retour.addEventListener('click', recommencer);
qui.querySelector('button').addEventListener('click', recommencer);

function fete(li) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div');
  c.className = 'confettis';
  c.innerHTML = Array.from({ length: 28 }, () => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * 0.4}s"></i>`).join('');
  li.firstElementChild.append(c);
  setTimeout(() => c.remove(), 2500);
}

grille.addEventListener('click', async (ev) => {
  const bouton = ev.target.closest('[data-jour]');
  if (!bouton || occupe) return;
  occupe = true;
  const jour = Number(bouton.dataset.jour);
  bouton.classList.add('ouvre');
  bouton.querySelector('span').textContent = 'OUVERTURE...';
  const [r] = await Promise.all([demander('ouvrir', { jour }), new Promise((f) => { setTimeout(f, 950); })]);
  occupe = false;
  if (r.ok) {
    const boutonParent = bouton.parentElement;
    boutonParent.innerHTML = contenuGagne(jour, { prize: r.prix, image: r.image, voucher: r.bon });
    fete(boutonParent);
    dire(BON, true);
    return;
  }
  bouton.classList.remove('ouvre');
  bouton.querySelector('span').textContent = 'CLIQUE POUR RÉVÉLER';
  if (r.code === 'already' || r.code === 'closed') await entrer(false);
  dire(r.message);
});

montrerEtape('nom');
const garde = memoire.lire();
if (garde?.nom || garde?.name) { moi = { nom: garde.nom || garde.name, secret: garde.secret || '' }; etape = 'demander'; entrer(false); }
