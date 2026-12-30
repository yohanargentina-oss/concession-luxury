import { destockage } from '../gabarits/accueil.mjs?v=d6a2e3d6';
import { elements, frais, pareils } from './frais.js?v=d6a2e3d6';

frais('accueil.json').then((c) => {
  if (!Array.isArray(c?.destockage)) return;
  const liste = document.querySelector('.soldes ul');
  const apres = elements(destockage(c.destockage, window.LUXURY.base));
  if (!pareils([...liste.children], apres)) liste.replaceChildren(...apres);
});
