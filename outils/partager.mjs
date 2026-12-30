// Le cadre des réglages est le même sur les deux sites (moto et auto). Après une retouche ici, ce script la recopie dans l'autre.
// node outils/partager.mjs <dossier de l'autre site>
import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = fileURLToPath(new URL('..', import.meta.url));
const LA = process.argv[2];
if (!LA || !existsSync(join(LA, 'site/js/reglages.js'))) { console.error('Donnez le dossier de l’autre site, par exemple : node outils/partager.mjs ../ConcessionLuxury'); process.exit(1); }
for (const f of ['site/admin', 'site/js/reglages-boutique.js', 'outils/partager.mjs']) { cpSync(join(ICI, f), join(LA, f), { recursive: true }); console.log(`recopié : ${f}`); }
