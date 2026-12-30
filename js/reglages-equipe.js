// La page « Équipe » des réglages : créer des sous-admins et choisir ce qu'ils ont le droit de faire.
import { dateLongue, e } from '../gabarits/accueil.mjs?v=d56be0d3';

const DROITS = {
  accueil: ['Page d’accueil', 'Changer la promo et les blocs de la page d’accueil.'],
  menu: ['Menus', 'Choisir les pages qui s’affichent dans le menu du site.'],
  destockage: ['Déstockage', 'Choisir les véhicules en déstockage et leurs prix.'],
  boutique: ['Produits', 'Ajouter, modifier et retirer les produits de la boutique.'],
  calendrier: ['Calendrier', 'Gérer les clients, les cadeaux et les mots secrets du calendrier.'],
  bons: ['Bons du calendrier', 'Voir qui a gagné un cadeau et noter les cadeaux remis.'],
  locations: ['Locations', 'Changer les tarifs de location et lire les demandes des clients.'],
  precommande: ['Précommande VIP', 'Changer les codes VIP et les choix proposés, et lire les précommandes.'],
  equipe: ['Équipe', 'Créer ses propres sous-admins et leur donner des droits que cette personne a déjà.'],
};

export async function ongletEquipe(panneau, o) {
  const moi = o.compte();
  let comptes = [];
  let donnables = [];
  let journal = null;
  let ouvert = null; // « nouveau », l'id du compte en cours de modification, ou rien
  let provisoire = null; // { nom, motDePasse } : montré une seule fois

  async function charger() {
    const [r, j] = await Promise.all([o.api('GET', 'equipe'), moi.proprietaire ? o.api('GET', 'journal').catch(() => null) : null]);
    ({ comptes, donnables } = r);
    journal = j?.journal ?? null;
  }

  const createur = (m) => (m.parent === 'proprietaire' ? (moi.proprietaire ? 'vous' : 'le propriétaire') : m.parent === moi.id ? 'vous' : m.parentNom);
  const quand = (d) => dateLongue(String(d || '').slice(0, 10)) || String(d || '');
  const moment = (d) => (Number.isNaN(Date.parse(d)) ? String(d) : new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }));

  const formulaire = (m) => `<form class="membre-forme">
    <label class="champ"><span>Nom de la personne</span><input name="nom-membre" minlength="2" maxlength="40" value="${e(m?.nom || '')}" autocomplete="off"><small>Elle écrira ce nom pour se connecter.</small></label>
    <fieldset><legend>Ce qu’elle a le droit de faire</legend>${donnables.map((d) => `<label class="coche droit"><input type="checkbox" name="droit" value="${e(d)}" ${m?.droits.includes(d) ? 'checked' : ''}><span><strong>${e(DROITS[d]?.[0] || d)}</strong><small>${e(DROITS[d]?.[1] || '')}</small></span></label>`).join('')}</fieldset>
    <div class="ordre"><button type="submit" class="bouton" data-equipe="${m ? 'enregistrer' : 'creer'}">${m ? 'Enregistrer les changements' : 'Créer le compte'}</button><button type="button" class="bouton calme" data-equipe="annuler">Annuler</button></div>
    <p class="message" role="alert"></p></form>`;

  const carteMembre = (m) => `<fieldset data-membre="${e(m.id)}"><legend>${e(m.nom)}</legend>
    <p>Compte créé par ${e(createur(m) || 'une personne inconnue')}${m.creeLe ? `, le ${e(quand(m.creeLe))}` : ''}.</p>
    <p>Droits : ${e(m.droits.map((d) => DROITS[d]?.[0] || d).join(', ') || 'aucun pour le moment')}.</p>
    <p>${!m.actif ? 'Ce compte est bloqué : cette personne ne peut pas se connecter.' : m.bloqueParParent ? `Cette personne ne peut pas se connecter, parce que le compte au-dessus du sien est bloqué.` : m.aChanger ? 'Cette personne n’a pas encore choisi son mot de passe.' : 'Ce compte est actif.'}</p>
    ${ouvert === m.id ? formulaire(m) : `<div class="ordre"><button type="button" data-equipe="modifier" data-id="${e(m.id)}">Modifier</button><button type="button" data-equipe="bloquer" data-id="${e(m.id)}">${m.actif ? 'Bloquer' : 'Débloquer'}</button><button type="button" data-equipe="motdepasse" data-id="${e(m.id)}">Nouveau mot de passe</button><button type="button" data-equipe="supprimer" data-id="${e(m.id)}">Supprimer</button></div>`}
    <p class="message" role="alert" data-dit></p></fieldset>`;

  function dessiner() {
    panneau.innerHTML = `<div class="formulaire large">
    <section><h2>Votre équipe</h2><p>Un sous-admin se connecte avec son nom et son mot de passe. Il voit seulement les pages des droits que vous lui donnez.</p>
      ${provisoire ? `<div class="provisoire" role="status"><p>Voici le mot de passe provisoire de ${e(provisoire.nom)}. Copiez-le et envoyez-le en message privé, avec l’adresse de cette page, car il ne s’affichera plus ensuite. Il marche pendant 7 jours, et ${e(provisoire.nom)} choisira son propre mot de passe à la première connexion.</p>
        <code>${e(provisoire.motDePasse)}</code><div class="ordre"><button type="button" class="bouton" data-equipe="copier">Copier</button><button type="button" class="bouton calme" data-equipe="fermer">C’est envoyé</button></div><p class="message info" role="status"></p></div>` : ''}
      ${ouvert === 'nouveau' ? formulaire(null) : '<button type="button" class="bouton calme" data-equipe="nouveau">Créer un sous-admin</button>'}
      ${comptes.map(carteMembre).join('') || '<p>Il n’y a encore aucun sous-admin.</p>'}</section>
    ${journal ? `<section><h2>Le journal</h2><p>Il garde les dernières actions faites dans les réglages, et le nom de la personne qui les a faites.</p>
      ${journal.length ? `<div class="tableau journal"><table><thead><tr><th>Quand</th><th>Qui</th><th>Quoi</th></tr></thead><tbody>${[...journal].sort((a, b) => String(b.date).localeCompare(String(a.date))).map((l) => `<tr><td>${e(moment(l.date))}</td><td>${e(l.qui)}</td><td>${e(l.quoi)}</td></tr>`).join('')}</tbody></table></div>` : '<p>Aucune action n’a encore été notée.</p>'}</section>` : ''}</div>`;
  }

  // Après un geste réussi, la liste est relue. Si cette relecture échoue, le geste reste fait.
  async function refaire() {
    ouvert = null;
    o.propre();
    await charger().catch(() => {});
    dessiner();
  }
  const montrerProvisoire = () => panneau.querySelector('.provisoire')?.scrollIntoView({ block: 'nearest' });
  const envoi = (m, plus) => ({ id: m.id, nom: m.nom, droits: m.droits.filter((d) => donnables.includes(d)), actif: m.actif, ...plus });

  function confirmerSuppression(m) {
    const enfants = comptes.filter((x) => x.parent === m.id).map((x) => x.nom);
    const suite = enfants.length ? `\n\nLes sous-admins créés par ce compte (${enfants.join(', ')}) ne sont pas supprimés. Ils passent sous la responsabilité de ${createur(m)}, avec les droits qu’ils ont aujourd’hui. Ceux qui ne peuvent pas se connecter aujourd’hui resteront bloqués.` : '';
    return confirm(`Voulez-vous supprimer le compte de ${m.nom} ? Cette personne ne pourra plus se connecter.${suite}`);
  }

  panneau.oninput = (ev) => { if (ev.target.closest('.membre-forme')) o.sale(); };
  panneau.onsubmit = async (ev) => {
    ev.preventDefault();
    const form = ev.target;
    const dit = form.querySelector('.message');
    const nom = form.elements['nom-membre'].value.trim();
    const droits = [...form.querySelectorAll('[name=droit]:checked')].map((c) => c.value);
    if (nom.length < 2) { dit.textContent = 'Écrivez un nom de 2 lettres au moins, puis réessayez.'; return; }
    const bouton = form.querySelector('[type=submit]');
    bouton.disabled = true;
    try {
      if (ouvert === 'nouveau') {
        const r = await o.api('POST', 'equipe', { nom, droits });
        provisoire = { nom: r.compte.nom, motDePasse: r.motDePasse };
        await refaire();
        montrerProvisoire();
      } else {
        const m = comptes.find((x) => x.id === ouvert);
        await o.api('PUT', 'equipe', { id: m.id, nom, droits, actif: m.actif });
        await refaire();
      }
    } catch (err) { dit.textContent = err.message; }
    bouton.disabled = false;
  };
  panneau.onclick = async (ev) => {
    const b = ev.target.closest('button[data-equipe]');
    if (!b || b.type === 'submit') return;
    const geste = b.dataset.equipe;
    if (geste === 'nouveau') { ouvert = 'nouveau'; dessiner(); panneau.querySelector('[name=nom-membre]').focus(); return; }
    if (geste === 'modifier') { ouvert = b.dataset.id; o.propre(); dessiner(); panneau.querySelector('[name=nom-membre]').focus(); return; }
    if (geste === 'annuler') { ouvert = null; o.propre(); dessiner(); return; }
    if (geste === 'fermer') { provisoire = null; dessiner(); return; }
    if (geste === 'copier') {
      const dit = panneau.querySelector('.provisoire .message');
      try { await navigator.clipboard.writeText(provisoire.motDePasse); dit.textContent = 'Le mot de passe est copié.'; } catch { dit.textContent = 'La copie n’a pas marché. Sélectionnez le mot de passe avec la souris ou le doigt, puis copiez-le.'; }
      return;
    }
    const m = comptes.find((x) => x.id === b.dataset.id);
    const dit = b.closest('[data-membre]').querySelector('[data-dit]');
    if (geste === 'supprimer' && !confirmerSuppression(m)) return;
    if (geste === 'motdepasse' && !confirm(`Voulez-vous donner un nouveau mot de passe à ${m.nom} ? L’ancien ne marchera plus.`)) return;
    b.disabled = true;
    try {
      if (geste === 'bloquer') await o.api('PUT', 'equipe', envoi(m, { actif: !m.actif }));
      else if (geste === 'supprimer') await o.api('POST', 'equipe/supprimer', { id: m.id });
      else provisoire = { nom: m.nom, motDePasse: (await o.api('POST', 'equipe/mot-de-passe', { id: m.id })).motDePasse };
      await refaire();
      if (geste === 'motdepasse') montrerProvisoire();
    } catch (err) { dit.textContent = err.message; b.disabled = false; }
  };

  await charger();
  dessiner();
}
