import { DEPOT } from '../gabarits/accueil.mjs?v=d56be0d3';

// La page est construite avec le contenu du jour de sa mise en ligne. On relit ici la dernière version enregistrée
// dans les réglages (GitHub la garde en mémoire 5 minutes au plus). Sans réponse, la page reste telle quelle.
export async function frais(fichier) {
  try {
    const r = await fetch(`${DEPOT}/contenu/${fichier}`, { signal: AbortSignal.timeout(8000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

export function elements(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  return [...t.content.children];
}

// Ne touche à la page que si quelque chose a vraiment changé.
export const pareils = (a, b) => a.length === b.length && a.every((x, i) => x.isEqualNode(b[i]));
