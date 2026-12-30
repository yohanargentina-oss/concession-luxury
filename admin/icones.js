// Les icônes du menu des réglages. Même fichier dans les deux sites.
const trait = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONES = {
  menu: trait('<path d="M3 6h18M3 12h18M3 18h18"/>'),
  site: trait('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  tableau: trait('<path d="M4 18a9 9 0 1 1 16 0z"/><path d="M12 15l4-5"/>'),
  accueil: trait('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  produits: trait('<path d="M5 8h14l1 13H4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  destockage: trait('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>'),
  medias: trait('<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M4 18l5-5 4 4 3-3 4 4"/>'),
  avis: trait('<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.200-.9z"/>'),
  menus: trait('<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h1M3 12h1M3 18h1"/>'),
  coffre: trait('<path d="M3 11h18v9H3z"/><path d="M4 11l2-6h12l2 6"/><path d="M12 11v4"/>'),
  calendrier: trait('<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  caverne: trait('<path d="M3 20c0-9 4-15 9-15s9 6 9 15z"/><path d="M9 20c0-4 1-6 3-6s3 2 3 6"/>'),
  ticket: trait('<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>'),
  precommande: trait('<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>'),
  fragments: trait('<path d="M9 4h6v4a2 2 0 1 0 0 4v0h5v8H4v-8h5a2 2 0 1 0 0-4z"/>'),
  locations: trait('<circle cx="8" cy="14" r="4"/><path d="M11 11l9-8M16 7l3 3"/>'),
  equipe: trait('<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7"/><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-1.5-5.5-4-6.5"/>'),
  extensions: trait('<path d="M9 3v6M15 3v6"/><path d="M6 9h12v3a6 6 0 0 1-12 0z"/><path d="M12 18v3"/>'),
};
