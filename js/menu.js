// Sur chaque page : enlève du menu les liens décochés dans les réglages. Les pages, elles, restent ouvertes.
import { frais } from './frais.js?v=d56be0d3';

const CLE = 'luxury_menu';
function appliquer(menu) {
  if (!Array.isArray(menu?.caches)) return;
  for (const a of document.querySelectorAll('[data-menu]')) a.toggleAttribute('data-menu-cache', menu.caches.includes(a.dataset.menu));
}
// La dernière réponse connue s'applique tout de suite : un lien enlevé ne clignote pas d'une page à l'autre.
try { appliquer(JSON.parse(sessionStorage.getItem(CLE))); } catch { /* navigation privée */ }
const menu = await frais('menu.json');
appliquer(menu);
try { if (menu) sessionStorage.setItem(CLE, JSON.stringify(menu)); } catch { /* navigation privée */ }
