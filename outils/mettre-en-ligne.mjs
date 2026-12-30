// Construit le site puis envoie dist/ sur la branche gh-pages, que GitHub Pages sert telle quelle.
// GitHub ne donne aucune machine à ce compte depuis le 30/12/2026 : Actions est donc coupé sur ce dépôt.
// À lancer après un changement du site. Les réglages (promo, blocs, déstockage, boutique, tarifs de location) s'affichent sans passer par ici.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RACINE, 'dist');
const DEPOT = 'https://github.com/yohanargentina-oss/concession-luxury.git';
const env = { ...process.env, GIT_DIR: join(RACINE, 'prive/publication.git'), GIT_WORK_TREE: DIST };
const git = (...a) => execFileSync('git', a, { cwd: DIST, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

// Les réglages enregistrent directement dans « main » sur GitHub : on récupère ces changements avant de construire.
// Seule une avance rapide est permise, pour ne rien mélanger ni rien écraser ici.
const projet = (...a) => execFileSync('git', a, { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const arreter = (phrase, x) => {
  console.error(phrase);
  if (x?.stderr) console.error(String(x.stderr).trim());
  process.exit(1);
};
if (projet('branch', '--show-current') !== 'main') arreter('Rien n’a été mis en ligne, parce que le projet n’est pas sur la branche « main ». Revenez sur « main », puis relancez la mise en ligne.');
try { projet('fetch', '-q', 'origin', 'main'); } catch (x) { arreter('Rien n’a été mis en ligne, parce que GitHub n’a pas répondu. Vérifiez la connexion, puis relancez la mise en ligne.', x); }
try { projet('merge', '-q', '--ff-only', 'origin/main'); } catch (x) { arreter('Rien n’a été mis en ligne : les changements enregistrés par les réglages ne peuvent pas être ajoutés tels quels au projet de cet ordinateur. Il faut d’abord réunir les deux versions de « main », puis relancer la mise en ligne.', x); }

execFileSync(process.execPath, [join(RACINE, 'outils/construire.mjs')], { cwd: RACINE, stdio: 'inherit' });
if (!existsSync(env.GIT_DIR)) {
  const existe = execFileSync('git', ['ls-remote', '--heads', DEPOT, 'gh-pages'], { encoding: 'utf8' }).trim();
  if (existe) execFileSync('git', ['clone', '-q', '--bare', '--single-branch', '--branch', 'gh-pages', DEPOT, env.GIT_DIR]);
  else execFileSync('git', ['init', '-q', '--bare', '-b', 'gh-pages', env.GIT_DIR]);
  git('config', 'core.bare', 'false');
}
const premiere = !git('rev-list', '-n', '1', '--all');
git('config', 'core.autocrlf', 'false');
git('add', '--all', '--', ...new Set([...readdirSync(DIST), ...(premiere ? [] : git('ls-tree', '--name-only', 'HEAD').split('\n'))]));
if (!git('status', '--porcelain')) console.log('Rien de nouveau à mettre en ligne.');
else {
  git('commit', '-q', '-m', 'Site construit');
  git('push', '-q', DEPOT, 'gh-pages');
  console.log('Envoyé. Le site change dans une minute environ.');
}
