import { frais } from './frais.js?v=95ff1b1f';

const { service } = window.LUXURY;
let gammes = JSON.parse(document.querySelector('#gammes').textContent);
const form = document.querySelector('.lar-card');
const c = form.elements;
const [aide, valeur, detail, statut] = ['#lar-aide', '.lar-estimate-value', '.lar-estimate-sub', '.lar-status'].map((s) => form.querySelector(s));
const AUTRE = 'Autre (au choix)';
const argent = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')} $`;
const gamme = () => gammes.find((g) => g.nom === c.gamme.value);
const dire = (t, rate = false) => { statut.textContent = t; statut.classList.toggle('rate', rate); };

// Les gammes et les tarifs du jour. Un choix déjà fait par le client ne bouge pas.
frais('locations.json').then((r) => {
  if (!Array.isArray(r?.gammes) || JSON.stringify(r.gammes) === JSON.stringify(gammes)) return;
  gammes = r.gammes;
  const [choisie, modele] = [c.gamme.value, c.modele.value];
  c.gamme.replaceChildren(new Option('Choisir une gamme', ''), ...gammes.map((g) => new Option(g.nom)));
  if (!choisie) return;
  c.gamme.value = choisie;
  if (!c.gamme.value) c.gamme.value = '';
  vehicules();
  if ([...c.modele.options].some((o) => o.value === modele)) { c.modele.value = modele; libre(); }
  estimer();
});

function vehicules() {
  const l = gamme()?.vehicules || [];
  c.modele.replaceChildren(new Option('Choisir un véhicule', ''), ...l.map((v) => new Option(v)), new Option(AUTRE));
  c.modele.parentElement.hidden = !l.length;
  libre();
}
function libre() {
  const montre = c.modele.parentElement.hidden || c.modele.value === AUTRE;
  c.libre.parentElement.hidden = !montre;
  if (!montre) c.libre.value = '';
}
function duree() {
  const [titre, texte, max] = { 'Courte durée': ['Nombre de jours', 'Entre 1 et 7 jours. Tarif 1-3 jours ou 4-7 jours.', 7], 'Longue durée': ['Nombre de mois', 'Entre 1 et 3 mois. 1 mois ou tarif 3 mois (appliqué par mois).', 3] }[c.type.value] || ['Durée', '', ''];
  c.duree.parentElement.querySelector('label').textContent = titre;
  aide.textContent = texte;
  c.duree.max = max;
  if (max && !c.duree.value) c.duree.value = '1';
}
// Le même calcul que le service, qui le refait de son côté avant d'enregistrer.
function estimer() {
  const n = Number.parseInt(c.duree.value, 10) || 0;
  const court = c.type.value === 'Courte durée';
  const t = gamme()?.tarifs;
  valeur.textContent = '—'; detail.textContent = '';
  if (!t || !c.type.value || n < 1 || n > (court ? 7 : 3)) return;
  const [tranche, base] = court ? (n <= 3 ? ['1-3', t.jours13] : ['4-7', t.jours47]) : (n === 1 ? ['1', t.mois1] : ['3', t.mois3]);
  if (!base) return;
  const unite = c.personnalise.checked ? Math.round((base * 115) / 100) : base;
  valeur.textContent = argent(unite * n);
  detail.textContent = `${argent(unite)} ${court ? 'par jour' : 'par mois'} • tranche ${tranche} • x${n}`;
}
const tout = () => { vehicules(); duree(); estimer(); };
c.gamme.addEventListener('change', vehicules);
c.modele.addEventListener('change', libre);
c.type.addEventListener('change', duree);
form.addEventListener('input', () => { dire(''); estimer(); });
form.addEventListener('change', estimer);
form.addEventListener('reset', () => { dire(''); setTimeout(tout); });

const OBLIGATOIRES = [['nom', 'Écrivez votre nom et votre prénom.'], ['telephone', 'Écrivez votre numéro de téléphone.'], ['gamme', 'Choisissez une gamme.'], ['type', 'Choisissez un type de location.'], ['modele', 'Choisissez un véhicule.'], ['libre', 'Écrivez le modèle que vous voulez louer.'], ['duree', 'Indiquez la durée de la location.']];
form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const manque = OBLIGATOIRES.find(([k]) => !c[k].parentElement.hidden && !c[k].value.trim());
  if (manque) { dire(manque[1], true); c[manque[0]].focus(); return; }
  const bouton = form.querySelector('[type=submit]');
  bouton.disabled = true;
  dire('Envoi de votre demande…');
  try {
    const rep = await fetch(`${service}/api/locations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      nom: c.nom.value, telephone: c.telephone.value, discord: c.discord.value, gamme: c.gamme.value, type: c.type.value,
      vehicule: c.libre.parentElement.hidden ? c.modele.value : c.libre.value, duree: Number(c.duree.value),
      personnalise: c.personnalise.checked, vip: c.vip.value, notes: c.notes.value, website: c.website.value,
    }) });
    const r = await rep.json();
    if (!r.ok) dire(r.message, true);
    else { form.reset(); setTimeout(() => dire(`Votre demande est envoyée. Total estimé : ${r.totalTexte}. L’équipe du Luxury vous recontacte pour la suite.`)); }
  } catch { dire('La connexion s’est coupée et votre demande n’est pas partie. Réessayez dans un moment.', true); }
  bouton.disabled = false;
});
tout();
