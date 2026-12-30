// Le portail de précommande VIP, en quatre étapes. Les codes VIP restent dans le service : la page ne les connaît pas.
import { e } from '../gabarits/accueil.mjs?v=0e132616';

const { service } = window.LUXURY;
const zone = document.querySelector('#precommande');
zone.innerHTML = `
  <div class="bvp-wrap">
    <div class="bvp-card">
      <section id="bvpVipGate" class="bvp-vip-screen bvp-fade">
        <div class="bvp-logo">Luxury Auto</div>
        <div class="bvp-subtitle">Précommande véhicules de luxe — Accès réservé</div>
        <div class="bvp-vip-panel">
          <div class="bvp-h3">Accès VIP</div>
          <form id="bvpVipForm">
            <div class="bvp-field">
              <label class="bvp-label" for="bvpClientName">Nom &amp; prénom</label>
              <input id="bvpClientName" class="bvp-input" type="text" placeholder="Ex : Paul Veronneau" required>
              <div class="bvp-hint">Nom + prénom dans le même champ. Minimum 6 caractères et au moins un espace.</div>
            </div>
            <div class="bvp-field">
              <label class="bvp-label" for="bvpVipCode">Code VIP</label>
              <input id="bvpVipCode" class="bvp-input" type="password" placeholder="Votre code VIP" autocomplete="off" required>
            </div>
            <button class="bvp-btn" type="submit">Entrer</button>
            <div id="bvpVipError" class="bvp-error" role="alert"></div>
            <div class="bvp-scarcity">Créneaux atelier VIP limités. Priorité sur 2 précommandes par cycle.</div>
          </form>
        </div>
      </section>
      <section id="bvpConfigurator" class="bvp-hidden bvp-fade">
        <div class="bvp-logo" style="font-size:24px;margin-bottom:2px;">Précommande VIP</div>
        <div class="bvp-subtitle">Configuration transmise à l’atelier elite Luxury Auto</div>
        <div class="bvp-stepper">
          <div class="bvp-step"><div class="bvp-step-fill" id="bvpStepFill"></div></div>
        </div>
        <div class="bvp-step-labels">
          <div>Signature</div><div>Esthétique</div><div>Livraison</div><div>Validation</div>
        </div>
        <div id="bvpStep1" class="bvp-fade">
          <div class="bvp-h3">1. Signature client</div>
          <div class="bvp-section">
            <div class="bvp-field">
              <label class="bvp-label" for="bvpDisplayClientName">Client</label>
              <input id="bvpDisplayClientName" class="bvp-input" type="text" readonly>
            </div>
            <div class="bvp-field">
              <label class="bvp-label" for="bvpDisplayVipCode">Code VIP</label>
              <input id="bvpDisplayVipCode" class="bvp-input" type="text" readonly>
            </div>
            <div class="bvp-signature-box">
              <div class="bvp-signature-label">Signature Luxury Auto enregistrée au nom du client</div>
              <svg id="bvp-sigSvg" viewBox="0 0 600 160" preserveAspectRatio="xMidYMid meet" style="width:100%;height:140px;">
                <defs>
                  <mask id="bvp-revealMask">
                    <rect id="bvp-revealRect" x="0" y="0" width="0" height="200" fill="white"></rect>
                  </mask>
                </defs>
                <text id="bvp-sigText"
                      x="50%" y="62%" text-anchor="middle" dominant-baseline="middle"
                      font-family="Great Vibes" font-size="96"
                      fill="none" stroke="#f4f4f4" stroke-width="2.2"
                      stroke-linecap="round" stroke-linejoin="round" mask="url(#bvp-revealMask)"></text>
                <text id="bvp-sigFill"
                      x="50%" y="62%" text-anchor="middle" dominant-baseline="middle"
                      font-family="Great Vibes" font-size="96"
                      fill="#f4f4f4" opacity="0.9" mask="url(#bvp-revealMask)"></text>
                <path id="bvp-sigStroke"
                      d="M70 118 C160 150 440 150 530 118"
                      fill="none" stroke="#f5e7a3" stroke-width="2" stroke-linecap="round"/>
              </svg>
              <div class="bvp-signature-line"></div>
            </div>
            <div class="bvp-info">Votre précommande sera examinée et validée par la direction.</div>
          </div>
          <div class="bvp-btn-row">
            <button class="bvp-btn" id="bvpToStep2" type="button">Continuer</button>
          </div>
        </div>
        <div id="bvpStep2" class="bvp-hidden bvp-fade">
          <div class="bvp-h3">2. Configuration esthétique</div>
          <div class="bvp-section">
            <div class="bvp-section-title">
              <span>Teinte du véhicule</span><span class="bvp-hint" style="margin:0;">1 niveau</span>
            </div>
            <div class="bvp-field">
              <label class="bvp-label" for="bvpColorWanted">Couleur souhaitée</label>
              <input id="bvpColorWanted" class="bvp-input" type="text" placeholder="Ex : Noir mat, Blanc nacré…">
            </div>
          </div>
          <div id="bvpEstheticCats"></div>
          <div class="bvp-error" data-erreur="2" role="alert"></div>
          <div class="bvp-btn-row">
            <button class="bvp-btn secondary" id="bvpBackTo1" type="button">Retour</button>
            <button class="bvp-btn" id="bvpToStep3" type="button">Continuer</button>
          </div>
        </div>
        <div id="bvpStep3" class="bvp-hidden bvp-fade">
          <div class="bvp-h3">3. Livraison</div>
          <div id="bvpDeliveryCats"></div>
          <div class="bvp-section">
            <div class="bvp-field" style="margin-top:10px;">
              <label class="bvp-label" for="bvpDeliveryPlace">Lieu / adresse de livraison souhaité</label>
              <textarea id="bvpDeliveryPlace" class="bvp-textarea" rows="3"
                        placeholder="Adresse complète ou description précise du lieu…"></textarea>
              <div class="bvp-hint">Obligatoire pour toutes les options de livraison.</div>
            </div>
          </div>
          <div class="bvp-error" data-erreur="3" role="alert"></div>
          <div class="bvp-btn-row">
            <button class="bvp-btn secondary" id="bvpBackTo2" type="button">Retour</button>
            <button class="bvp-btn" id="bvpToStep4" type="button">Continuer</button>
          </div>
        </div>
        <div id="bvpStep4" class="bvp-hidden bvp-fade">
          <div class="bvp-h3">4. Validation &amp; confirmation</div>
          <div class="bvp-section">
            <div class="bvp-field">
              <label class="bvp-label" for="bvpConciergeNotes">Demande spéciale au concierge</label>
              <textarea id="bvpConciergeNotes" class="bvp-textarea" rows="3"
                        placeholder="Ex : intérieur spécifique, détail rare, contraintes de livraison…"></textarea>
            </div>
            <div class="bvp-section-title" style="margin-top:12px;">
              <span>Récapitulatif</span>
              <span class="bvp-ok" id="bvpPreorderNumber"></span>
            </div>
            <div class="bvp-summary" id="bvpSummaryBox"></div>
            <div class="bvp-field" style="margin-top:10px;">
              <label style="display:flex;align-items:center;gap:8px;">
                <input id="bvpConfirmCheck" type="checkbox">
                Je confirme la configuration et la transmission à l’atelier VIP.
              </label>
            </div>
            <div id="bvpFormError" class="bvp-error" role="alert"></div>
          </div>
          <div class="bvp-btn-row">
            <button class="bvp-btn secondary" id="bvpBackTo3" type="button">Retour</button>
            <button class="bvp-btn" id="bvpSubmitOrder" type="button">Valider ma précommande</button>
          </div>
          <div class="bvp-foot">Luxury Auto — Atelier VIP</div>
        </div>
      </section>
      <section id="bvpThankYou" class="bvp-hidden bvp-fade">
        <div class="bvp-logo">Précommande validée</div>
        <div class="bvp-subtitle">Votre véhicule entre en atelier prioritaire</div>
        <div class="bvp-info" style="text-align:center;">
          Merci pour votre confiance. La direction vous avertira sous peu de la date de livraison.
        </div>
        <div class="bvp-section">
          <div class="bvp-info">Réception par la direction → Passage atelier VIP → Confirmation livraison.</div>
        </div>
        <div class="bvp-foot">Luxury Auto — Direction</div>
      </section>
    </div>
  </div>
  `;

const $ = (id) => document.getElementById(id);
const COUPE = 'La connexion s’est coupée. Réessaie dans un moment.';
const etat = { nom: '', code: '', categories: [], choix: {} };

function blip(freq = 440, dur = 0.07, vol = 0.03) {
  try {
    const ctx = new AudioContext(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq; gain.gain.value = vol;
    osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + dur);
    osc.onended = () => ctx.close();
  } catch { /* pas de son */ }
}
const refuser = (ou, texte) => { ou.textContent = texte; blip(240); };
async function demander(chemin, corps) {
  try {
    const r = await fetch(`${service}/api/precommande/${chemin}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nom: etat.nom, code: etat.code, ...corps }) });
    return await r.json();
  } catch { return { ok: false, message: COUPE }; }
}

function etape(n) {
  for (const i of [1, 2, 3, 4]) $(`bvpStep${i}`).classList.toggle('bvp-hidden', i !== n);
  $('bvpStepFill').style.width = `${n * 25}%`;
  zone.querySelectorAll('.bvp-error').forEach((x) => { x.textContent = ''; });
  blip(420 + n * 80);
  if (n === 4) recapituler();
  zone.scrollIntoView({ block: 'start' });
}

const de = (nom) => etat.categories.filter((c) => c.etape === nom);
function dessiner(cat) {
  return `<div class="bvp-section" data-cat="${e(cat.id)}"><div class="bvp-section-title"><span>${e(cat.titre)}</span><span class="bvp-hint" style="margin:0;">choix atelier</span></div>
  <div class="bvp-grid">${cat.options.map((o) => `<button type="button" class="bvp-opt" data-option="${e(o.id)}" aria-pressed="false">${o.badge ? `<span class="bvp-badge">${e(o.badge)}</span>` : ''}<span class="title">${e(o.nom)}</span><span class="desc">${e(o.description)}</span></button>`).join('')}</div>
  <div class="bvp-field" hidden><label class="bvp-label">${e(cat.titre)} — précision<input class="bvp-input" type="text" maxlength="200" placeholder="Précise ton choix"></label></div></div>`;
}
zone.addEventListener('click', (ev) => {
  const b = ev.target.closest('.bvp-opt');
  if (!b) return;
  const bloc = b.closest('[data-cat]');
  const option = etat.categories.find((c) => c.id === bloc.dataset.cat).options.find((o) => o.id === b.dataset.option);
  bloc.querySelectorAll('.bvp-opt').forEach((x) => { x.classList.toggle('selected', x === b); x.setAttribute('aria-pressed', x === b); });
  const champ = bloc.querySelector('.bvp-field');
  champ.hidden = !option.precision;
  if (!option.precision) champ.querySelector('input').value = '';
  etat.choix[bloc.dataset.cat] = { option: option.id, precision: champ.querySelector('input').value.trim() };
  zone.querySelectorAll('[data-erreur]').forEach((x) => { x.textContent = ''; });
  blip(600, 0.05, 0.025);
});
zone.addEventListener('input', (ev) => {
  const bloc = ev.target.closest('[data-cat]');
  if (bloc) etat.choix[bloc.dataset.cat].precision = ev.target.value.trim();
});

function recapituler() {
  const ligne = (k, v) => `<div class="item"><div class="k">${e(k)}</div><div class="v">${e(v)}</div></div>`;
  $('bvpSummaryBox').innerHTML = [
    ['Client', etat.nom], ['Code VIP', etat.code], ['Couleur souhaitée', $('bvpColorWanted').value.trim() || 'Non précisé'],
    ...etat.categories.map((c) => {
      const f = etat.choix[c.id];
      return [c.titre, f ? `${c.options.find((o) => o.id === f.option).nom}${f.precision ? ` — ${f.precision}` : ''}` : 'Non choisi'];
    }),
    ['Lieu livraison', $('bvpDeliveryPlace').value.trim()], ['Concierge', $('bvpConciergeNotes').value.trim() || 'Aucune demande spéciale'],
  ].map(([k, v]) => ligne(k, v)).join('');
}
$('bvpConciergeNotes').addEventListener('input', recapituler);

function signer() {
  $('bvp-sigText').textContent = etat.nom; $('bvp-sigFill').textContent = etat.nom;
  // Un nom long se resserre pour tenir dans le cadre.
  for (const id of ['bvp-sigText', 'bvp-sigFill']) $(id).setAttribute('font-size', Math.min(96, 1300 / etat.nom.length));
  const trait = $('bvp-sigStroke'); const l = trait.getTotalLength();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { $('bvp-revealRect').setAttribute('width', '600'); trait.style.strokeDashoffset = 0; return; }
  trait.style.strokeDasharray = l;
  $('bvp-revealRect').animate([{ width: '0px' }, { width: '600px' }], { duration: 1800, easing: 'ease-out', fill: 'forwards' });
  trait.animate([{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { duration: 1500, easing: 'ease-in-out', fill: 'forwards', delay: 120 });
}

$('bvpVipForm').noValidate = true;
$('bvpVipForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const erreur = $('bvpVipError'); const bouton = ev.target.querySelector('button');
  erreur.textContent = '';
  etat.nom = $('bvpClientName').value.replace(/\s+/g, ' ').trim();
  etat.code = $('bvpVipCode').value.trim();
  if (!etat.nom || !etat.code) { refuser(erreur, 'Renseigne ton nom complet et ton code VIP.'); return; }
  bouton.disabled = true;
  const r = await demander('entrer');
  bouton.disabled = false;
  if (!r.ok) { refuser(erreur, r.message); return; }
  etat.categories = r.categories; etat.choix = {};
  $('bvpDisplayClientName').value = etat.nom; $('bvpDisplayVipCode').value = etat.code;
  $('bvpEstheticCats').innerHTML = de('esthetique').map(dessiner).join('');
  $('bvpDeliveryCats').innerHTML = de('livraison').map(dessiner).join('');
  $('bvpVipGate').classList.add('bvp-hidden'); $('bvpConfigurator').classList.remove('bvp-hidden');
  etape(1); signer();
});

// Vrai si tout est choisi ; sinon dit ce qui manque.
function complet(nom, ou, texte) {
  if (!de(nom).every((c) => etat.choix[c.id])) { refuser(ou, texte); return false; }
  const vide = de(nom).find((c) => c.options.find((o) => o.id === etat.choix[c.id].option).precision && !etat.choix[c.id].precision);
  if (vide) { refuser(ou, `Écris une précision pour « ${vide.titre} », puis continue.`); return false; }
  return true;
}
const [erreur2, erreur3] = zone.querySelectorAll('[data-erreur]');
$('bvpToStep2').addEventListener('click', () => etape(2));
$('bvpBackTo1').addEventListener('click', () => { etape(1); signer(); });
$('bvpToStep3').addEventListener('click', () => { if (complet('esthetique', erreur2, 'Choisis une option dans chaque catégorie esthétique.')) etape(3); });
$('bvpBackTo2').addEventListener('click', () => etape(2));
$('bvpToStep4').addEventListener('click', () => {
  if (!complet('livraison', erreur3, 'Choisis une option dans chaque catégorie de livraison.')) return;
  if (!$('bvpDeliveryPlace').value.trim()) { refuser(erreur3, 'Indique un lieu de livraison.'); return; }
  etape(4);
});
$('bvpBackTo3').addEventListener('click', () => etape(3));

$('bvpSubmitOrder').addEventListener('click', async (ev) => {
  const erreur = $('bvpFormError');
  erreur.textContent = '';
  if (!$('bvpConfirmCheck').checked) { refuser(erreur, 'Confirme la transmission à l’atelier VIP.'); return; }
  ev.target.disabled = true;
  const r = await demander('envoyer', { couleur: $('bvpColorWanted').value, choix: etat.choix, lieu: $('bvpDeliveryPlace').value, demande: $('bvpConciergeNotes').value });
  ev.target.disabled = false;
  if (!r.ok) { refuser(erreur, r.message); return; }
  $('bvpConfigurator').classList.add('bvp-hidden'); $('bvpThankYou').classList.remove('bvp-hidden');
  $('bvpThankYou').querySelector('.bvp-subtitle').insertAdjacentHTML('afterend', `<div class="bvp-section-title" style="justify-content:center"><span class="bvp-ok">Ton numéro de précommande : ${e(r.numero)}</span></div>`);
  zone.scrollIntoView({ block: 'start' });
  blip(880, 0.12);
});
