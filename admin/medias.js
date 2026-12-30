// La bibliothèque d'images, comme la page « Médias » de WordPress, et la fenêtre où l'on choisit une image.
// Même fichier dans les deux sites. La liste vient du site construit (contenu/images.json) ; les images envoyées depuis
// arrivent par le service, qui est seul à savoir ce qui a été ajouté ou effacé depuis la dernière mise en ligne.
const PAR_VUE = 60;
const DOSSIER = 'images/reglages/';
const simple = (t) => String(t ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const jour = (d) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? `${+m[3] === 1 ? '1er' : +m[3]} ${MOIS[m[2] - 1]} ${m[1]}` : ''; };
const poids = (o) => (o >= 1048576 ? `${(o / 1048576).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`);

// « 20261230-2359-mon-image-ab12cd34ef.webp » : la date et le nom sont dans l'adresse.
export function lireNom(c) {
  const [, a, m, j, h, nom] = /(?:(\d{4})(\d\d)(\d\d)-(\d{4})-)?([^/]+?)(?:-[0-9a-f]{10})?\.\w+$/.exec(c) || [];
  return { t: (nom || c).replace(/-/g, ' '), d: a ? `${a}-${m}-${j} ${h}` : '' };
}

export function creerMedias({ base, api, e, adresse, groupes, peutEffacer = () => true, usages }) {
  const apercus = new Map(); // image envoyée mais pas encore en ligne : on montre la copie de l'ordinateur
  const tailles = new Map(); // largeur et hauteur, quand on les connaît
  let images = null;
  const vue = (x) => e(apercus.get(x.c) || adresse(x.p || x.c, base));

  async function charger() {
    if (images) return images;
    const [construites, recentes] = await Promise.all([
      fetch(`${base}/contenu/images.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      api('GET', 'images').then((r) => r.images).catch(() => null),
    ]);
    const connues = new Map(construites.map((x) => [x.c, x]));
    const envoyees = recentes ? recentes.map((x) => ({ g: 'reglages', ...lireNom(x.c), ...connues.get(x.c), ...x })) : construites.filter((x) => x.g === 'reglages');
    images = [...envoyees, ...construites.filter((x) => x.g !== 'reglages')].sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
    for (const x of images) if (x.l && x.h) tailles.set(x.c, { l: x.l, h: x.h });
    return images;
  }

  // La photo est réduite sur l'ordinateur avant l'envoi : une capture 4K devient une image légère.
  async function envoyer(fichier, nom = fichier.name) {
    const im = await createImageBitmap(fichier).catch(() => { throw new Error(`« ${fichier.name} » ne s’ouvre pas. Choisissez une image PNG, JPEG ou WebP.`); });
    const k = Math.min(1, 1280 / im.width);
    const toile = Object.assign(document.createElement('canvas'), { width: Math.round(im.width * k), height: Math.round(im.height * k) });
    toile.getContext('2d').drawImage(im, 0, 0, toile.width, toile.height);
    let blob = await new Promise((r) => { toile.toBlob(r, 'image/webp', 0.84); });
    if (blob.type !== 'image/webp') blob = await new Promise((r) => { toile.toBlob(r, 'image/jpeg', 0.86); });
    const donnees = await new Promise((r) => { const l = new FileReader(); l.onload = () => r(l.result.split(',')[1]); l.readAsDataURL(blob); });
    const { chemin } = await api('POST', 'image', { nom, type: blob.type, donnees });
    apercus.set(chemin, URL.createObjectURL(blob));
    tailles.set(chemin, { l: toile.width, h: toile.height });
    const x = { c: chemin, g: 'reglages', ...lireNom(chemin), l: toile.width, h: toile.height, o: blob.size };
    images?.unshift(x);
    return x;
  }

  async function mesurer(c) {
    if (!tailles.has(c)) {
      const im = Object.assign(new Image(), { src: apercus.get(c) || adresse(c, base) });
      await im.decode().catch(() => { throw new Error('Cette image ne s’est pas chargée. Réessayez dans un instant.'); });
      tailles.set(c, { l: im.naturalWidth, h: im.naturalHeight });
    }
    return tailles.get(c);
  }

  // La grille, avec sa recherche. En mode choix, un clic coche l'image ; sinon il ouvre ses détails.
  async function galerie(racine, { max = 0, nom, change = () => {}, valider = () => {} } = {}) {
    racine.innerHTML = '<p class="attente">Les images arrivent…</p>';
    await charger();
    let groupe = ''; let cherche = ''; let vus = PAR_VUE;
    const choisies = [];
    let ouverte = null;
    const compte = (g) => images.filter((x) => x.g === g).length;
    const options = () => `<option value="">Toutes les images (${images.length})</option>${groupes.filter(([g]) => compte(g)).map(([g, t]) => `<option value="${g}" ${g === groupe ? 'selected' : ''}>${t} (${compte(g)})</option>`).join('')}`;
    racine.innerHTML = `<div class="med${max ? ' med-choix' : ''}"><div class="med-barre">
        <label class="bouton">Envoyer des images<input class="vh" type="file" accept="image/*" multiple data-med="envoyer"></label>
        <label class="champ"><span class="vh">Quelles images montrer</span><select data-med="groupe">${options()}</select></label>
        <label class="champ"><span class="vh">Chercher une image par son nom</span><input type="search" data-med="chercher" placeholder="Chercher une image par son nom" autocomplete="off"></label></div>
      <p class="med-etat message info" role="status">Vous pouvez aussi glisser des images de votre ordinateur sur cette page.</p>
      <div class="med-corps"><div class="med-liste"><ul class="med-grille"></ul><p class="med-rien" hidden></p><button type="button" class="bouton calme" data-med="plus">Montrer plus d’images</button></div>
        ${max ? '' : '<aside class="med-detail" aria-label="L’image choisie"></aside>'}</div></div>`;
    const etat = (t, erreur) => { const m = racine.querySelector('.med-etat'); m.textContent = t; m.classList.toggle('info', !erreur); };
    const tuile = (x) => {
      const rang = choisies.indexOf(x);
      return `<li><button type="button" data-med="voir" data-c="${e(x.c)}" aria-pressed="${rang >= 0 || x === ouverte}" title="${e(x.t)}"><img src="${vue(x)}" alt="${e(x.t)}" loading="lazy">${rang >= 0 ? `<span class="med-coche">${max > 1 ? rang + 1 : '✓'}</span>` : ''}</button></li>`;
    };
    function dessiner() {
      const mots = simple(cherche).split(' ').filter(Boolean);
      const trouvees = images.filter((x) => (!groupe || x.g === groupe) && mots.every((m) => simple(`${x.t} ${x.c}`).includes(m)));
      racine.querySelector('.med-grille').innerHTML = trouvees.slice(0, vus).map(tuile).join('');
      racine.querySelector('[data-med=plus]').hidden = trouvees.length <= vus;
      const rien = racine.querySelector('.med-rien');
      rien.hidden = trouvees.length > 0;
      rien.textContent = cherche ? 'Aucune image ne porte ce nom. Essayez un autre mot, ou choisissez « Toutes les images ».' : 'Il n’y a pas encore d’image ici.';
    }
    function detailler() {
      const zone = racine.querySelector('.med-detail');
      if (!zone) return;
      if (!ouverte) { zone.innerHTML = '<p>Cliquez sur une image pour voir son adresse et ses détails.</p>'; return; }
      const x = ouverte;
      const url = new URL(adresse(x.c, base), location.href).href;
      const t = tailles.get(x.c);
      const lignes = [['Rangée dans', groupes.find(([g]) => g === x.g)?.[1]], ['Envoyée le', jour(x.d)], ['Dimensions', t && `${t.l} sur ${t.h} pixels`], ['Poids', x.o && poids(x.o)]].filter(([, v]) => v);
      zone.innerHTML = `<h2>${e(x.t)}</h2><img src="${e(apercus.get(x.c) || adresse(x.c, base))}" alt="${e(x.t)}">
        <dl>${lignes.map(([a, b]) => `<dt>${a}</dt><dd>${e(b)}</dd>`).join('')}</dl>
        <label class="champ"><span>Adresse de l’image</span><input readonly value="${e(url)}"></label>
        <button type="button" class="bouton calme" data-med="copier">Copier l’adresse</button>
        <a class="bouton calme" href="${e(url)}" target="_blank" rel="noopener">Ouvrir en grand</a>
        ${x.c.startsWith(DOSSIER) && peutEffacer() ? '<button type="button" class="bouton calme danger" data-med="effacer">Effacer cette image</button>' : ''}`;
    }
    async function ajouter(fichiers) {
      const liste = [...fichiers].filter((f) => f.type.startsWith('image/'));
      if (!liste.length) { etat('Ce fichier n’est pas une image. Choisissez une image PNG, JPEG ou WebP.', true); return; }
      let faites = 0;
      try {
        for (const f of liste) {
          etat(liste.length > 1 ? `Envoi de l’image ${faites + 1} sur ${liste.length}…` : 'Envoi de l’image…');
          const x = await envoyer(f, nom);
          faites++;
          if (max) { if (max === 1) choisies.length = 0; if (choisies.length < max) choisies.push(x); } else ouverte = x;
        }
        etat(faites > 1 ? `Vos ${faites} images sont dans la bibliothèque.` : 'Votre image est dans la bibliothèque.');
      } catch (err) { etat(`${faites ? `${faites} image${faites > 1 ? 's sont envoyées' : ' est envoyée'}, puis l’envoi s’est arrêté. ` : ''}${err.message}`, true); }
      groupe = ''; cherche = ''; racine.querySelector('[data-med=chercher]').value = '';
      racine.querySelector('[data-med=groupe]').innerHTML = options();
      dessiner(); detailler(); change(choisies);
    }
    async function effacer() {
      const x = ouverte;
      etat('Je regarde si cette image sert quelque part…');
      const ou = await usages(x.c);
      if (ou.length) { etat(`Cette image sert encore ici : ${ou.join(', ')}. Mettez une autre image à cet endroit, enregistrez, puis revenez l’effacer.`, true); return; }
      etat('');
      if (!confirm(`Voulez-vous effacer l’image « ${x.t} » ? Elle quittera la bibliothèque.`)) return;
      await api('POST', 'image/effacer', { chemin: x.c, version: x.v });
      images.splice(images.indexOf(x), 1);
      ouverte = null;
      dessiner(); detailler(); etat('L’image est effacée.');
    }
    racine.oninput = (ev) => {
      if (ev.target.dataset.med === 'chercher') { cherche = ev.target.value; vus = PAR_VUE; dessiner(); }
      ev.stopPropagation();
    };
    racine.onchange = (ev) => {
      ev.stopPropagation();
      const geste = ev.target.dataset.med;
      if (geste === 'groupe') { groupe = ev.target.value; vus = PAR_VUE; dessiner(); }
      if (geste === 'envoyer') { ajouter(ev.target.files); ev.target.value = ''; }
    };
    racine.onclick = async (ev) => {
      const b = ev.target.closest('button[data-med]');
      if (!b) return;
      const geste = b.dataset.med;
      if (geste === 'plus') { vus += PAR_VUE; dessiner(); return; }
      if (geste === 'copier') {
        const champ = racine.querySelector('.med-detail input');
        try { await navigator.clipboard.writeText(champ.value); } catch { champ.select(); document.execCommand('copy'); }
        etat('L’adresse est copiée. Collez-la où vous voulez avec Ctrl + V.');
        return;
      }
      if (geste === 'effacer') { b.disabled = true; try { await effacer(); } catch (err) { etat(err.message, true); } b.disabled = false; return; }
      const x = images.find((i) => i.c === b.dataset.c);
      if (max) {
        const i = choisies.indexOf(x);
        if (i >= 0) choisies.splice(i, 1);
        else if (max === 1) choisies.splice(0, 1, x);
        else if (choisies.length < max) choisies.push(x);
        else { etat(`Vous pouvez choisir ${max} images au plus. Décochez-en une pour en prendre une autre.`, true); return; }
        change(choisies);
      } else ouverte = x;
      const place = racine.querySelector('.med-grille').contains(document.activeElement);
      dessiner(); detailler();
      if (place) racine.querySelector(`[data-c="${CSS.escape(x.c)}"]`)?.focus({ preventScroll: true });
      if (!max && innerWidth < 900) racine.querySelector('.med-detail').scrollIntoView({ block: 'nearest' });
    };
    racine.ondblclick = (ev) => { const b = ev.target.closest('[data-c]'); if (max === 1 && b) valider(images.find((i) => i.c === b.dataset.c)); };
    racine.ondragover = (ev) => { ev.preventDefault(); racine.classList.add('depot'); };
    racine.ondragleave = (ev) => { if (!racine.contains(ev.relatedTarget)) racine.classList.remove('depot'); };
    racine.ondrop = (ev) => { ev.preventDefault(); racine.classList.remove('depot'); ajouter(ev.dataTransfer.files); };
    dessiner(); detailler();
  }

  // Rend les images choisies ({ c, p, l, h }), ou une liste vide si la personne ferme la fenêtre.
  function choisir({ max = 1, nom, titre = max > 1 ? 'Choisir des images' : 'Choisir une image' } = {}) {
    const fenetre = document.createElement('dialog');
    fenetre.className = 'med-fenetre';
    fenetre.setAttribute('aria-label', titre);
    fenetre.innerHTML = `<header><h2>${titre}</h2><button type="button" data-fin="non" aria-label="Fermer sans choisir">✕</button></header><div class="med-dedans"></div>
      <footer><p role="status">Cliquez sur une image, ou envoyez-en une nouvelle.</p><button type="button" class="bouton calme" data-fin="non">Annuler</button><button type="button" class="bouton" data-fin="oui" disabled>${max > 1 ? 'Ajouter les images' : 'Utiliser cette image'}</button></footer>`;
    document.querySelector('#reglages').append(fenetre);
    let choisies = [];
    return new Promise((rendre) => {
      const finir = async (liste) => {
        try { rendre(await Promise.all(liste.map(async (x) => ({ c: x.c, p: x.p, ...(await mesurer(x.c)) })))); fenetre.close(); } catch (err) { const p = fenetre.querySelector('footer p'); p.textContent = err.message; }
      };
      fenetre.addEventListener('close', () => { fenetre.remove(); rendre([]); });
      fenetre.addEventListener('click', (ev) => { ev.stopPropagation(); const f = ev.target.closest('[data-fin]')?.dataset.fin; if (f === 'non') fenetre.close(); if (f === 'oui') finir(choisies); });
      fenetre.showModal();
      galerie(fenetre.querySelector('.med-dedans'), {
        max, nom, valider: (x) => finir([x]),
        change(l) {
          choisies = [...l];
          fenetre.querySelector('[data-fin=oui]').disabled = !l.length;
          fenetre.querySelector('footer p').textContent = !l.length ? 'Cliquez sur une image, ou envoyez-en une nouvelle.' : max > 1 ? `${l.length} image${l.length > 1 ? 's choisies' : ' choisie'} sur ${max} au plus.` : `Image choisie : ${l[0].t}.`;
        },
      }).catch((err) => { fenetre.querySelector('.med-dedans').innerHTML = `<p class="message">${e(err.message)}</p>`; });
    });
  }

  // La case « image » des formulaires : la photo, de quoi la changer et de quoi l'enlever.
  const photo = (cle, src) => `<div class="photo">${src ? `<img src="${e(apercus.get(src) || adresse(src, base))}" alt="">` : '<p>Pas encore d’image</p>'}
    <div><button type="button" class="bouton calme" data-choisir="${cle}">${src ? 'Changer l’image' : 'Choisir une image'}</button>${src ? `<button type="button" class="lien danger" data-oter="${cle}">Enlever l’image</button>` : ''}</div></div>`;

  return { apercus, tailles, choisir, galerie, photo };
}
