// La vérification complète, sur le vrai service et dans un vrai navigateur. Tout s'arrête à la fin.
// node outils/verifier.mjs [dossier des captures]   (RAPIDE=1 : sans le tour de toutes les pages publiques)
import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hacher } from '../service/moteur.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const TMP = mkdtempSync(join(tmpdir(), 'luxury-'));
const CAPTURES = process.argv[2] || join(TMP, 'captures');
const { chromium } = createRequire(import.meta.url)(join(execSync('npm root -g').toString().trim(), 'playwright'));
const [PS, PW] = [8793, 8794];
const SERVICE = `http://127.0.0.1:${PS}`;
const URL_SITE = `http://127.0.0.1:${PW}/concession-luxury`;
const MDP = randomBytes(12).toString('hex');
let echecs = 0;
const dire = (ok, quoi, detail = '') => { if (!ok) echecs++; console.log(`${ok ? 'ok   ' : 'RATE '} ${quoi}${detail !== '' ? ` : ${detail}` : ''}`); };

// Des réglages d'essai, dans un dossier jetable. Le contenu du projet n'est pas touché.
const donnees = join(TMP, 'donnees'); const copie = join(TMP, 'site');
for (const d of ['calendrier', 'locations', 'precommande', 'boutique', 'admin']) mkdirSync(join(donnees, d), { recursive: true });
mkdirSync(join(copie, 'contenu'), { recursive: true });
for (const f of ['accueil', 'locations', 'categories', 'produits', 'boutique', 'menu']) cpSync(join(RACINE, `contenu/${f}.json`), join(copie, `contenu/${f}.json`));
writeFileSync(join(donnees, 'precommande/reglages.json'), JSON.stringify({ codes: 'ESSAI-42', webhook: '', categories: [
  { id: 'phares', titre: 'Couleur des <b>phares</b>', etape: 'esthetique', options: [{ id: 'origine', nom: 'Origine', description: '', badge: '', precision: false }, { id: 'choix', nom: 'Couleur au choix', description: '', badge: 'VIP', precision: true }] },
  { id: 'livraison', titre: 'Livraison', etape: 'livraison', options: [{ id: 'standard', nom: 'Livraison standard', description: 'prise en charge habituelle', badge: '', precision: false }] }] }));
writeFileSync(join(donnees, 'calendrier/reglages.json'), JSON.stringify({ clients: 'Marc Dupuis\nHélène Morel', modeTest: true, jourTest: 12, jours: Array.from({ length: 25 }, (_, d) => [0, 1, 2, 3].map((s) => ({ prix: s ? '' : `Cadeau du jour ${d + 1}`, image: '', probabilite: 25 }))) }));

const env = { ...process.env, BASE: '/concession-luxury', SITE: URL_SITE, SERVICE, SORTIE: join(TMP, 'dist') };
const construire = () => execSync('node outils/construire.mjs', { cwd: RACINE, env });
construire();
const srv = spawn(process.execPath, ['serveur-node.mjs'], { cwd: join(RACINE, 'service'), stdio: 'pipe', windowsHide: true, env: { ...process.env, PORT: PS, ORIGINES: `http://127.0.0.1:${PW}`, DOSSIER_DONNEES: donnees, DOSSIER_SITE: copie, MOT_DE_PASSE_HACHE: await hacher(MDP), CLE_JETON: randomBytes(32).toString('hex'), GITHUB_JETON: '' } });
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };
const web = createServer((q, r) => {
  let f = join(TMP, 'dist', decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/concession-luxury/, ''));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  const la = existsSync(f);
  r.writeHead(la ? 200 : 404, { 'Content-Type': TYPES[extname(la ? f : 'x.html')] || 'application/octet-stream' });
  r.end(readFileSync(la ? f : join(TMP, 'dist/404.html')));
}).listen(PW, '127.0.0.1');
for (let i = 0; i < 50; i++) { try { if ((await fetch(`${SERVICE}/api/sante`)).ok) break; } catch { await new Promise((r) => setTimeout(r, 100)); } }

const nav = await chromium.launch();
try {
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 768 }, locale: 'fr-FR' });
  const p = await ctx.newPage();
  const soucis = [];
  p.on('pageerror', (x) => soucis.push(`erreur ${x.message}`));
  p.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/api/')) soucis.push(`${r.status()} ${r.url()}`); });
  await ctx.route(/youtube|googlevideo|doubleclick|ytimg/, (x) => x.abort());
  await ctx.route('https://raw.githubusercontent.com/**', (x) => {
    const f = join(copie, new URL(x.request().url()).pathname.split('/').slice(4).join('/'));
    return existsSync(f) ? x.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }) : x.fulfill({ status: 404, body: '' });
  });
  mkdirSync(CAPTURES, { recursive: true });

  // Dans les réglages : aller à une page par le menu (replié au téléphone), et mettre une image par la fenêtre de choix.
  const allerA = async (q, cle) => { if (await q.locator('.reg-burger').isVisible()) await q.click('.reg-burger'); await q.click(`.reg-menu [data-onglet=${cle}]`); await q.waitForSelector(`.panneau[data-page=${cle}] :not(.attente)`); };
  const prendre = async (bouton, choisir) => { await p.click(bouton); await p.waitForSelector('.med-fenetre .med-grille li'); await choisir('.med-fenetre'); await p.waitForSelector('.med-fenetre [data-fin=oui]:enabled'); await p.click('.med-fenetre [data-fin=oui]'); await p.waitForSelector('.med-fenetre', { state: 'detached' }); };
  const envoyer = (bouton, fichier) => prendre(bouton, (f) => p.setInputFiles(`${f} [data-med=envoyer]`, fichier));
  // Chaque page des réglages, à deux tailles : rien ne déborde, aucune image morte, les boutons se touchent du doigt.
  const chaquePage = async () => {
    for (const [l, h] of [[390, 844], [1366, 768]]) {
      await p.setViewportSize({ width: l, height: h }); await p.waitForTimeout(300);
      for (const cle of await p.locator('.reg-menu [data-onglet]').evaluateAll((x) => x.map((y) => y.dataset.onglet))) {
        await allerA(p, cle); await p.waitForTimeout(700);
        const m = await p.evaluate(() => {
          const vu = (x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
          return {
            deborde: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length,
            mortes: [...document.images].filter((i) => i.getAttribute('src') && i.complete && !i.naturalWidth).map((i) => i.src),
            petits: innerWidth > 900 ? [] : [...document.querySelectorAll('button, .bouton, select, summary, input:not([type=radio]):not([type=checkbox]):not([type=file])')].filter((x) => vu(x) && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.trim().slice(0, 30) || x.name || x.dataset.cle),
          };
        });
        dire(m.deborde <= 0 && m.h1 === 1 && !m.mortes.length && !m.petits.length, `réglages, page ${cle} à ${l} px`, m.deborde > 0 || m.h1 !== 1 || m.mortes.length || m.petits.length ? JSON.stringify(m).slice(0, 400) : '');
        await p.screenshot({ path: join(CAPTURES, `admin-${cle}-${l}.png`) });
      }
    }
  };
  // La page Médias : chercher, envoyer, refuser d'effacer une image utilisée, effacer celle qui ne sert plus.
  const mediatheque = async (fichier, utilisee) => {
    await allerA(p, 'medias'); await p.waitForSelector('.med-grille img');
    const etat = () => p.textContent('.med-etat');
    const attendre = (re) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('.med-etat').textContent), re, { timeout: 8000 }).catch(() => {});
    await p.fill('[data-med=chercher]', 'zzzz'); dire(await p.locator('.med-rien').isVisible(), 'médias, recherche sans réponse');
    await p.fill('[data-med=chercher]', ''); await p.selectOption('[data-med=groupe]', 'bibliotheque');
    dire(await p.locator('.med-grille li').count() > 20, 'médias, ancienne bibliothèque', await p.textContent('[data-med=groupe] option:checked'));
    await p.setInputFiles('[data-med=envoyer]', fichier); await attendre('est dans la bibliothèque');
    const neuve = await p.getAttribute('.med-grille [aria-pressed=true]', 'data-c');
    dire(existsSync(join(copie, neuve)), 'médias, image envoyée', neuve);
    await p.screenshot({ path: join(CAPTURES, 'admin-medias-detail.png') });
    await p.click(`.med-grille [data-c="${utilisee}"]`); await p.click('[data-med=effacer]'); await attendre('sert encore');
    dire(/sert encore/.test(await etat()) && existsSync(join(copie, utilisee)), 'médias, image utilisée gardée', await etat());
    p.once('dialog', (d) => d.accept());
    await p.click(`.med-grille [data-c="${neuve}"]`); await p.click('[data-med=effacer]'); await attendre('est effacée');
    dire(/est effacée/.test(await etat()) && !existsSync(join(copie, neuve)), 'médias, image effacée', await etat());
  };

  // 1. Chaque page, au téléphone et sur ordinateur : débordement, contraste des tailles, images, liens.
  const plan = [...readFileSync(join(TMP, 'dist/sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(/^.*?\/concession-luxury\//, ''));
  const pages = [...plan.filter((c) => !c.startsWith('produit/')), 'produit/coquette-d1-new/', 'wp-admin/', 'n-existe-pas/'];
  const liens = new Set();
  for (const [l, h] of process.env.RAPIDE ? [] : [[390, 844], [1366, 768]]) {
    await p.setViewportSize({ width: l, height: h });
    for (const c of pages) {
      await p.goto(`${URL_SITE}/${c}`, { waitUntil: 'load' });
      const m = await p.evaluate(async () => {
        // Les réglages en ligne peuvent redessiner une liste pendant l'attente : on recommence tant que de nouvelles images arrivent.
        let redessinees = 0;
        for (let tour = 0; tour < 8; tour++) {
          const neuves = [...document.images].filter((i) => i.getAttribute('src') && (i.loading !== 'eager' || !i.naturalWidth));
          if (!neuves.length) break;
          if (tour) redessinees += neuves.filter((i) => i.loading !== 'eager').length;
          neuves.forEach((i) => { i.loading = 'eager'; });
          await Promise.all(neuves.map((i) => i.decode().catch(() => {})));
          await new Promise((r) => setTimeout(r, 60));
        }
        const vu = (x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
        return {
          redessinees, deborde: document.documentElement.scrollWidth - innerWidth,
          mortes: [...document.images].filter((i) => i.getAttribute('src') && !i.naturalWidth).map((i) => i.src),
          petits: [...document.querySelectorAll('main button:not(.agrandir), main .bouton, main input:not([type=checkbox]):not([type=file]):not([tabindex="-1"]), main select, summary')].filter((x) => vu(x) && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.trim().slice(0, 30)),
          h1: document.querySelectorAll('h1').length, liens: [...document.links].map((a) => a.href),
        };
      });
      m.liens.forEach((x) => liens.add(x.split('#')[0]));
      if (m.redessinees) console.log(`      ${l}px /${c} : ${m.redessinees} images redessinées par les réglages`);
      if (m.deborde > 0 || m.mortes.length || m.petits.length || m.h1 !== 1) dire(false, `${l}px /${c}`, JSON.stringify({ ...m, liens: undefined }).slice(0, 300));
      if (c !== 'wp-admin/') await p.screenshot({ path: join(CAPTURES, `${c.replaceAll('/', '-') || 'accueil-'}${l}.png`), fullPage: true });
    }
  }
  dire(!soucis.filter((s) => !s.includes('n-existe-pas')).length, `${pages.length} pages ouvertes à 2 tailles`, soucis.filter((s) => !s.includes('n-existe-pas')).slice(0, 5).join(' | '));
  const morts = [];
  const file = [...liens].filter((x) => x.startsWith(URL_SITE));
  await Promise.all(Array.from({ length: 12 }, async () => { for (let x = file.pop(); x; x = file.pop()) { const r = await fetch(x); await r.arrayBuffer(); if (!r.ok && !x.includes('n-existe-pas')) morts.push(x); } }));
  dire(!morts.length, `${liens.size} liens suivis`, morts.slice(0, 5).join(' '));
  dire(plan.length === 428, 'fiches dans le plan du site', plan.length);

  // 2. La boutique
  await p.goto(`${URL_SITE}/categorie-produit/packs/`); await p.waitForURL(/rayon=packs/);
  const n = () => p.locator('.vehicule:visible').count();
  dire(await n() === 9, 'ancienne adresse d’une catégorie, rayon Packs', await n());
  await p.selectOption('[name=tri]', 'moins');
  const px = await p.locator('.vehicule:visible').evaluateAll((l) => l.map((x) => +x.dataset.prix));
  dire(px.every((v, i) => !i || px[i - 1] <= v), 'boutique, tri par prix');
  await p.fill('.chercher input', 'zzz');
  dire(await p.locator('.rien').isVisible(), 'boutique, rien trouvé');
  await p.goto(`${URL_SITE}/boutique/`);
  dire((await p.textContent('.pages')).startsWith('1234…252627'), 'boutique, numéros de page', await p.textContent('.pages'));
  await p.click('.pages [data-page="27"]');
  dire(await n() === 2, 'boutique, dernière page', await n());
  await p.goto(`${URL_SITE}/locations/`); await p.fill('.chercher input', 'coquette d1'); await p.press('.chercher input', 'Enter'); await p.waitForURL(/boutique/);
  dire(await n() >= 1, 'recherche depuis une autre page', await n());
  await p.goto(`${URL_SITE}/paint/`); await p.click('.teintes button >> nth=2'); await p.waitForTimeout(300);
  dire(await p.locator('.teinte-vue').isVisible(), 'peintures, couleur en grand', await p.textContent('.teinte-vue h2'));
  await p.screenshot({ path: join(CAPTURES, 'teinte.png') });

  // 3. Une location, puis une précommande
  await p.goto(`${URL_SITE}/locations/`);
  await p.click('.lar-actions [type=submit]');
  dire(/nom/.test(await p.textContent('.lar-status')), 'location, champ oublié signalé');
  await p.fill('[name=nom]', 'Marc Dupuis'); await p.fill('[name=telephone]', '555-0142');
  await p.selectOption('[name=gamme]', 'Économique'); await p.selectOption('[name=type]', 'Courte durée'); await p.selectOption('[name=modele]', 'Zion');
  await p.fill('[name=duree]', '5'); await p.check('[name=personnalise]');
  const estime = await p.textContent('.lar-estimate-value');
  await p.screenshot({ path: join(CAPTURES, 'location-remplie.png'), fullPage: true });
  await p.click('.lar-actions [type=submit]');
  await p.waitForFunction(() => /envoyée/.test(document.querySelector('.lar-status').textContent), null, { timeout: 6000 }).catch(() => {});
  const loue = JSON.parse(readFileSync(join(donnees, 'locations/demandes.json'), 'utf8'));
  dire(estime.replace(/\D/g, '') === '20125' && loue[0].total === 20125 && /envoyée/.test(await p.textContent('.lar-status')), 'location, prix affiché et enregistré', `${estime} / ${loue[0].total}`);

  await p.goto(`${URL_SITE}/preorder-vip/`);
  await p.fill('#bvpClientName', 'Marc Dupuis'); await p.fill('#bvpVipCode', 'FAUX-1'); await p.click('#bvpVipForm button');
  await p.waitForFunction(() => document.querySelector('#bvpVipError').textContent);
  dire(/invalide/.test(await p.textContent('#bvpVipError')), 'précommande, faux code refusé');
  await p.fill('#bvpVipCode', 'ESSAI-42'); await p.click('#bvpVipForm button'); await p.waitForSelector('#bvpToStep2', { state: 'visible' });
  await p.waitForTimeout(2000); await p.screenshot({ path: join(CAPTURES, 'precommande-1.png') });
  await p.click('#bvpToStep2'); await p.click('#bvpToStep3');
  dire(/Choisis une option/.test(await p.textContent('[data-erreur="2"]')), 'précommande, choix manquant signalé');
  await p.click('[data-option=choix]'); await p.fill('[data-cat=phares] input', 'Bleu'); await p.screenshot({ path: join(CAPTURES, 'precommande-2.png') });
  await p.click('#bvpToStep3'); await p.click('[data-option=standard]'); await p.fill('#bvpDeliveryPlace', '<i>Vinewood</i>'); await p.click('#bvpToStep4');
  dire((await p.textContent('#bvpSummaryBox')).includes('<i>Vinewood</i>') && await p.locator('#bvpSummaryBox i').count() === 0, 'précommande, récapitulatif sans HTML interprété');
  await p.check('#bvpConfirmCheck'); await p.screenshot({ path: join(CAPTURES, 'precommande-4.png'), fullPage: true });
  await p.click('#bvpSubmitOrder'); await p.waitForSelector('#bvpThankYou', { state: 'visible' });
  dire(/LA-VIP-\d{4}-\d{4}/.test(await p.textContent('#bvpThankYou')) && JSON.parse(readFileSync(join(donnees, 'precommande/demandes.json'), 'utf8')).length === 1, 'précommande envoyée et enregistrée');

  // 4. Les réglages : l'accueil
  await p.goto(`${URL_SITE}/reglages/`); await p.waitForURL(/\/wp-admin\/$/);
  dire(true, 'réglages, l’ancienne adresse mène à /wp-admin/');
  await p.goto(`${URL_SITE}/wp-admin/`);
  await p.fill('[name=mdp]', 'pas-le-bon'); await p.click('.connexion button[type=submit]');
  await p.waitForFunction(() => document.querySelector('.connexion .message').textContent);
  dire(/faux/.test(await p.textContent('.connexion .message')), 'réglages, mauvais mot de passe refusé');
  await p.fill('[name=mdp]', MDP); await p.click('.connexion button[type=submit]');
  await p.waitForSelector('.reg-bord .reg-tuiles');
  const nomsDePub = await p.evaluate(() => [...document.querySelectorAll('#reglages *')].flatMap((x) => [x.id, ...x.classList]).filter((n) => /^(ads?|advert\w*|adsense|banner|sponsor\w*)([-_]|$)/i.test(n)));
  dire(!nomsDePub.length, `réglages, aucun nom qu'un bloqueur de publicité cache ${nomsDePub.join(' ')}`);
  dire(/À faire/.test(await p.textContent('.panneau')) && await p.locator('.entete, .pied').count() === 0, 'réglages, on arrive sur le tableau de bord');
  await p.click('.reg-tuiles [data-aller=accueil]'); await p.waitForSelector('[data-cle="promo.titre"]');
  await p.reload(); await p.waitForSelector('[data-cle="promo.titre"]'); dire(true, 'réglages, la page ouverte revient après un rechargement');
  await p.fill('[data-cle="promo.titre"]', 'Promo du Nouvel An <b>');
  await p.fill('[data-cle="promo.jusquau"]', '2027-01-07');
  await p.click('[data-agir=vehicule]');
  await p.selectOption('[data-prendre="1"]', 'coquette-d1-new');
  await p.fill('[data-cle="promo.vehicules.1.prix"]', '350000');
  await p.click('[data-agir=bloc]');
  await p.fill('[data-cle="blocs.0.titre"]', 'Le défilé de samedi');
  await p.fill('[data-cle="blocs.0.texte"]', 'Venez avec votre voiture à 21 h, devant la concession.');
  await envoyer('[data-choisir="blocs.0.image"]', join(RACINE, 'images/entete/auto.webp'));
  await p.waitForSelector('.photo img[src^="blob:"]');
  const apercu = p.frameLocator('iframe');
  dire(await apercu.locator('h2', { hasText: 'Le défilé de samedi' }).count() === 1, 'réglages, l’aperçu suit la saisie');
  await p.screenshot({ path: join(CAPTURES, 'reglages.png') });
  await p.click('.enregistrer button');
  await p.waitForFunction(() => /enregistré\. L’accueil/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  dire(/C’est enregistré/.test(await p.textContent('.enregistrer .message')), 'réglages, accueil enregistré', await p.textContent('.enregistrer .message'));
  const ecrit = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8'));
  dire(ecrit.promo.vehicules[1].prix === 350000 && ecrit.promo.vehicules[1].ancienPrix === 400000 && ecrit.destockage.length === 15 && existsSync(join(copie, ecrit.blocs[0].image)), 'réglages, promo, bloc et photo écrits', ecrit.blocs[0].image);
  // Une image de l'ancienne bibliothèque WordPress se choisit comme les autres.
  await prendre('[data-choisir="blocs.0.image"]', async (f) => { await p.selectOption(`${f} [data-med=groupe]`, 'bibliotheque'); await p.click(`${f} .med-grille li:nth-child(3) button`); await p.waitForTimeout(700); await p.screenshot({ path: join(CAPTURES, 'admin-choisir-image.png') }); });
  await p.click('.enregistrer button'); await p.waitForFunction(() => /enregistré\. L’accueil/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  const ancienne = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8')).blocs[0].image;
  dire(ancienne.startsWith('images/bibliotheque/') && existsSync(join(RACINE, ancienne)), 'réglages, ancienne image reprise', ancienne);
  await prendre('[data-choisir="blocs.0.image"]', (f) => p.click(`${f} .med-grille [data-c="${ecrit.blocs[0].image}"]`));
  await p.click('.enregistrer button'); await p.waitForFunction(() => /enregistré\. L’accueil/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});

  // La page construite avec ce contenu dit la même chose, sans interpréter le HTML tapé dans le titre.
  const { promo, blocs } = await import('../site/gabarits/accueil.mjs');
  const rendu = promo(ecrit.promo, '') + blocs(ecrit.blocs, '');
  dire(rendu.includes('Promo du Nouvel An &lt;b&gt;') && rendu.includes('Jusqu’au 7 janvier 2027') && rendu.includes('350.000$'), 'accueil construit avec le nouveau contenu');

  // 5. Les réglages : déstockage, locations, précommandes
  await p.click('[data-onglet=destockage]'); await p.waitForSelector('[data-cle="destockage.0.prix"]');
  await p.fill('[data-cle="destockage.0.prix"]', '44000'); await p.screenshot({ path: join(CAPTURES, 'reglages-destockage.png') });
  await p.click('.enregistrer button');
  await p.waitForFunction(() => /C’est enregistré/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  const apres = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8'));
  dire(apres.destockage[0].prix === 44000 && apres.destockage.filter((v) => v.vendu).length === 3 && apres.promo.titre === ecrit.promo.titre, 'réglages, déstockage enregistré sans toucher la promo', await p.textContent('.enregistrer .message'));
  await p.click('[data-onglet=locations]'); await p.waitForSelector('[data-cle="gammes.0.nom"]');
  dire((await p.textContent('.panneau')).includes('Marc Dupuis'), 'réglages, demande de location visible');
  await p.fill('[data-cle="gammes.0.tarifs.jours13"]', '4100'); await p.click('.enregistrer button');
  await p.waitForFunction(() => /C’est enregistré/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  dire(JSON.parse(readFileSync(join(copie, 'contenu/locations.json'), 'utf8')).gammes[0].tarifs.jours13 === 4100, 'réglages, tarif de location changé');
  await p.screenshot({ path: join(CAPTURES, 'reglages-locations.png') });
  await p.click('[data-onglet=precommande]'); await p.waitForSelector('[data-cle=codes]');
  dire((await p.textContent('.panneau')).includes('LA-VIP-'), 'réglages, précommande visible');
  await p.screenshot({ path: join(CAPTURES, 'reglages-precommande.png') });
  // Le visiteur voit les réglages sans que le site soit reconstruit.
  const v = await ctx.newPage();
  await v.goto(`${URL_SITE}/`); await v.waitForSelector('main > .bloc', { timeout: 8000 }).catch(() => {});
  dire((await v.textContent('main')).includes('350.000$') && await v.locator('.bloc img').evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false)), 'accueil, promo, bloc et photo affichés sans reconstruire');
  await v.goto(`${URL_SITE}/destockage/`); await v.waitForFunction(() => document.querySelector('.soldes strong')?.textContent.includes('44.000'), null, { timeout: 8000 }).catch(() => {});
  dire((await v.textContent('.soldes li')).includes('$44.000') && await v.locator('.soldes li').count() === 15, 'déstockage, nouveau prix affiché sans reconstruire');
  await v.goto(`${URL_SITE}/locations/`); await v.waitForTimeout(500);
  await v.selectOption('[name=gamme]', 'Économique'); await v.selectOption('[name=type]', 'Courte durée'); await v.fill('[name=duree]', '1');
  dire((await v.textContent('.lar-estimate-value')).replace(/\D/g, '') === '4100', 'location, nouveau tarif affiché sans reconstruire', await v.textContent('.lar-estimate-value'));
  await v.close();
  // Le menu : le déstockage enlevé, sa page toujours ouverte.
  const enregistrerMenu = async () => { await p.click('.enregistrer button'); await p.waitForFunction(() => /C’est enregistré/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }); };
  await p.click('[data-onglet=menu]'); await p.waitForSelector('[data-cle="montre.2"]'); await p.uncheck('[data-cle="montre.2"]'); await p.uncheck('[data-cle="montre.6"]'); await enregistrerMenu();
  await p.screenshot({ path: join(CAPTURES, 'reglages-menu.png') });
  const mv = await ctx.newPage();
  await mv.goto(`${URL_SITE}/`); await mv.waitForSelector('.menu [data-menu-cache]', { state: 'attached', timeout: 8000 }).catch(() => {});
  dire(await mv.locator('.menu a:visible').count() === 5 && await mv.locator('.menu [data-menu="destockage/"]').isHidden() && await mv.locator('.pied a:visible').count() === 0, 'menu, déstockage enlevé en haut et page enlevée en bas');
  await mv.screenshot({ path: join(CAPTURES, 'menu-sans-destockage.png') });
  await mv.setViewportSize({ width: 390, height: 844 }); await mv.goto(`${URL_SITE}/destockage/`); await mv.click('.tiroir summary');
  dire(await mv.locator('.tiroir a:visible').count() === 5 && await mv.locator('.soldes li').count() === 15, 'menu du téléphone sans déstockage, page toujours ouverte');
  await mv.close();
  await p.check('[data-cle="montre.2"]'); await p.check('[data-cle="montre.6"]'); await enregistrerMenu();
  dire(readFileSync(join(copie, 'contenu/menu.json'), 'utf8').includes('"caches": []'), 'menu, tout remis');

  // La boutique : un article neuf en brouillon, puis en ligne, puis un article modifié et un autre retiré.
  const enLigne = () => (existsSync(join(copie, 'contenu/boutique.json')) ? JSON.parse(readFileSync(join(copie, 'contenu/boutique.json'), 'utf8')) : {});
  const fini = (page, re) => page.waitForFunction((r) => new RegExp(r).test(document.querySelector('.panneau').textContent + document.querySelector('.enregistrer .message')?.textContent), re, { timeout: 8000 }).catch(() => {});
  const ouvrirArticle = async (nom, id) => { if (await p.locator('[data-boutique=retour]').count()) await p.click('[data-boutique=retour]'); await p.fill('[data-boutique=chercher]', nom); await p.click(`[data-boutique=ouvrir][data-id="${id}"]`); await p.waitForSelector('[name=produit-nom]'); };
  await mediatheque(join(RACINE, 'images/entete/auto.webp'), ecrit.blocs[0].image);
  await p.click('[data-onglet=boutique]'); await p.click('[data-boutique=ajouter]');
  await p.fill('[name=produit-nom]', 'Comète <i>'); await p.fill('[name=produit-prix]', '123000'); await p.fill('[name=produit-description]', 'Nombre De Places : 2');
  await p.check('[name=produit-categorie][value=Super]');
  await envoyer('[data-boutique=photos]', join(RACINE, 'images/entete/auto.webp')); await p.waitForSelector('.panneau img[src^="blob:"]');
  await p.click('[data-boutique=brouillon]'); await fini(p, 'brouillon'); await p.waitForTimeout(600);
  const brouillons = JSON.parse(readFileSync(join(donnees, 'boutique/brouillons.json'), 'utf8'));
  dire(brouillons.length === 1 && brouillons[0].id === 'comete-i' && !JSON.stringify(enLigne()).includes('Comète'), 'boutique, brouillon gardé hors du public', brouillons[0]?.id);
  await p.screenshot({ path: join(CAPTURES, 'reglages-boutique.png') });
  await ouvrirArticle('comete', 'comete-i'); await p.screenshot({ path: join(CAPTURES, 'reglages-article.png'), fullPage: true });
  await p.click('[data-boutique=ligne]'); await p.waitForTimeout(1200);
  await ouvrirArticle('coquette d1', 'coquette-d1-new'); await p.fill('[name=produit-prix]', '411000'); await p.click('[data-boutique=ligne]'); await p.waitForTimeout(1200);
  p.once('dialog', (d) => d.accept());
  await ouvrirArticle('stirling', 'stirling-gt'); await p.click('[data-boutique=retirer]'); await p.waitForTimeout(1200);
  const ch = enLigne();
  dire(ch['comete-i']?.prix === 123000 && ch['coquette-d1-new']?.prix === 411000 && ch['stirling-gt']?.retire === true, 'boutique, ajout, prix et retrait enregistrés', Object.keys(ch).join(', '));
  const b = await ctx.newPage();
  await b.goto(`${URL_SITE}/boutique/?q=comete`); await b.waitForFunction(() => document.querySelectorAll('.vehicule:not([hidden])').length === 1, null, { timeout: 8000 }).catch(() => {});
  dire(/Comète <i>/i.test(await b.locator('.vehicule:visible').first().textContent()) && await b.locator('.vehicule i').count() === 0, 'boutique publique, article neuf affiché');
  await b.locator('.vehicule:visible a').first().click(); await b.waitForSelector('.fiche h1');
  dire(/produit\/\?v=comete-i/.test(b.url()) && (await b.textContent('.fiche')).includes('123') && await b.locator('.fiche-grande img').evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false)), 'fiche d’un article neuf', b.url());
  await b.screenshot({ path: join(CAPTURES, 'article-neuf.png') });
  await b.goto(`${URL_SITE}/produit/coquette-d1-new/`); await b.waitForFunction(() => /411/.test(document.querySelector('.fiche-prix')?.textContent), null, { timeout: 8000 }).catch(() => {});
  dire(/411/.test(await b.textContent('.fiche-prix')), 'fiche modifiée affichée sans reconstruire');
  await b.goto(`${URL_SITE}/produit/stirling-gt/`); await b.waitForTimeout(1500);
  dire(!(await b.textContent('main')).includes('$5'), 'fiche retirée : la page le dit', (await b.textContent('main')).trim().replace(/\s+/g, ' ').slice(0, 90));
  await b.goto(`${URL_SITE}/boutique/?q=stirling gt`); await b.waitForTimeout(1200);
  dire(await b.locator('.vehicule:visible').count() === 0, 'boutique publique, article retiré');
  await b.close();

  // Les sous-admins : le propriétaire en crée un, qui en crée un autre, sans jamais dépasser ses droits.
  await p.click('[data-onglet=equipe]'); await p.click('[data-equipe=nouveau]');
  await p.fill('[name=nom-membre]', 'Bastien'); for (const d of ['accueil', 'boutique', 'equipe']) await p.check(`[name=droit][value=${d}]`);
  await p.click('[data-equipe=creer]'); const prov = (await p.textContent('.provisoire code')).trim();
  await p.screenshot({ path: join(CAPTURES, 'reglages-equipe.png') });
  const entrer = async (nom, provisoire, neuf, l = 390) => {
    const c = await nav.newContext({ viewport: { width: l, height: 844 } }); const q = await c.newPage();
    q.on('pageerror', (x) => soucis.push(`erreur ${nom} : ${x.message}`));
    await q.goto(`${URL_SITE}/wp-admin/`); await q.fill('[name=nom]', nom); await q.fill('[name=mdp]', provisoire); await q.click('.connexion button[type=submit]');
    await q.waitForSelector('[name=encore]'); await q.fill('[name=ancien]', provisoire).catch(() => {}); await q.fill('[name=nouveau]', neuf); await q.fill('[name=encore]', neuf);
    await q.click('form button[type=submit]'); await q.waitForSelector('.reg-menu', { state: 'attached' }); await q.waitForTimeout(500);
    return q;
  };
  const vus = (q) => q.locator('[data-onglet]').evaluateAll((x) => x.map((y) => y.dataset.onglet).join(' '));
  const q1 = await entrer('Bastien', prov, 'mot-de-passe-de-bastien');
  dire(await vus(q1) === 'tableau accueil boutique medias equipe', 'sous-admin, seulement ses pages', await vus(q1));
  dire(await q1.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'réglages sur téléphone, rien ne déborde');
  await allerA(q1, 'equipe'); await q1.click('[data-equipe=nouveau]');
  dire(await q1.locator('[name=droit]').evaluateAll((x) => x.map((y) => y.value).join(' ')) === 'accueil boutique equipe', 'sous-admin, ne peut donner que ses droits');
  await q1.fill('[name=nom-membre]', 'Clara'); await q1.check('[name=droit][value=accueil]'); await q1.click('[data-equipe=creer]');
  const prov2 = (await q1.textContent('.provisoire code')).trim(); await q1.screenshot({ path: join(CAPTURES, 'equipe-telephone.png'), fullPage: true });
  const q2 = await entrer('Clara', prov2, 'mot-de-passe-de-clara');
  dire(await vus(q2) === 'tableau accueil medias', 'sous-admin d’un sous-admin, seulement la promo et les images', await vus(q2));
  await allerA(q2, 'accueil'); await q2.fill('[data-cle="promo.titre"]', 'Promo de Clara'); await q2.click('.enregistrer button');
  await q2.waitForFunction(() => /C’est enregistré/.test(document.querySelector('.enregistrer .message').textContent), null, { timeout: 8000 }).catch(() => {});
  const parClara = JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8'));
  dire(parClara.promo.titre === 'Promo de Clara' && parClara.destockage[0].prix === 44000, 'sous-admin, promo changée sans toucher au déstockage');
  await p.click('[data-onglet=equipe]'); await p.waitForSelector('[data-equipe=bloquer]');
  const texteEquipe = await p.textContent('.panneau');
  dire(/Clara/.test(texteEquipe) && /Bastien/.test(texteEquipe), 'propriétaire, voit toute l’équipe et le journal'); await p.screenshot({ path: join(CAPTURES, 'reglages-equipe-2.png'), fullPage: true });
  const comptes = JSON.parse(readFileSync(join(donnees, 'admin/comptes.json'), 'utf8'));
  await p.click(`[data-equipe=bloquer][data-id="${comptes.find((x) => x.nom === 'Bastien').id}"]`); await p.waitForTimeout(1200);
  await q2.fill('[data-cle="promo.titre"]', 'Encore moi'); await q2.click('.enregistrer button').catch(() => {}); await q2.waitForTimeout(1200);
  dire(JSON.parse(readFileSync(join(copie, 'contenu/accueil.json'), 'utf8')).promo.titre === 'Promo de Clara', 'bloquer un sous-admin bloque aussi les siens', (await q2.textContent('#reglages')).trim().replace(/\s+/g, ' ').slice(0, 120));

  await p.click('[data-onglet=calendrier]');
  await p.waitForSelector('[data-cle=clients]');
  await p.fill('[data-cle="jourTest"]', '14'); await p.click('.enregistrer button');
  await p.waitForFunction(() => /à jour/.test(document.querySelector('.enregistrer .message').textContent));

  // 6. Le calendrier, en mode test pour le 14 décembre
  await p.goto(`${URL_SITE}/calendrier/`);
  await p.fill('#calendrier input', 'marc dupuis'); await p.click('#calendrier [type=submit]');
  await p.waitForSelector('.ouvrable');
  dire(await p.locator('.ouvrable').count() === 14, 'calendrier, 14 cases à ouvrir et pas une de plus', await p.locator('.ouvrable').count());
  await p.click('[data-jour="14"]');
  await p.waitForSelector('.gagnee');
  dire(/Cadeau du jour 14.*LA-/s.test(await p.textContent('.gagnee')), 'calendrier, case ouverte avec son bon', (await p.textContent('.gagnee')).trim());
  await p.screenshot({ path: join(CAPTURES, 'calendrier.png') });
  // Un vrai client, sans les réglages : on est le 30, le calendrier est fini mais il s'identifie.
  const client = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await client.goto(`${URL_SITE}/calendrier/`);
  await client.fill('#calendrier input', 'helene morel'); await client.click('#calendrier [type=submit]');
  await client.waitForFunction(() => /choisis ton mot/.test(document.querySelector('#calendrier form span').textContent));
  await client.fill('#calendrier input', 'NEIGE-21'); await client.click('#calendrier [type=submit]');
  await client.waitForSelector('.avent li');
  await client.reload(); await client.waitForSelector('.avent li');
  dire(true, 'calendrier, mot secret choisi puis retenu');
  const intrus = await (await nav.newContext()).newPage();
  await intrus.goto(`${URL_SITE}/calendrier/`);
  await intrus.fill('#calendrier input', 'Hélène Morel'); await intrus.click('#calendrier [type=submit]');
  await intrus.waitForFunction(() => /écris ton mot/.test(document.querySelector('#calendrier form span').textContent));
  await intrus.fill('#calendrier input', 'AUTRE-11'); await intrus.click('#calendrier [type=submit]');
  await intrus.waitForFunction(() => /pas le bon mot/.test(document.querySelector('#calendrier .message').textContent));
  dire(true, 'calendrier, mauvais mot secret refusé');
  await p.setViewportSize({ width: 1366, height: 768 }); await p.goto(`${URL_SITE}/wp-admin/`); await p.waitForSelector('.reg-menu'); await chaquePage();
  dire(!soucis.filter((s) => s.startsWith('erreur')).length, 'aucune erreur dans le navigateur', soucis.filter((s) => s.startsWith('erreur')).join(' | '));
} catch (x) { dire(false, 'arrêt en route', x.message.split('\n').slice(0, 3).join(' ')); } finally {
  await nav.close(); web.close(); srv.kill();
}
console.log(`${echecs ? `${echecs} échec(s)` : 'Tout passe'}. Captures : ${CAPTURES}`);
process.exit(echecs ? 1 : 0);
