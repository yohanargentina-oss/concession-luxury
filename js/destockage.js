import { destockage } from '../gabarits/accueil.mjs?v=d56be0d3';
import { elements, frais, pareils } from './frais.js?v=d56be0d3';

frais('accueil.json').then((c) => {
  if (!Array.isArray(c?.destockage)) return;
  const liste = document.querySelector('.soldes ul');
  const apres = elements(destockage(c.destockage, window.LUXURY.base));
  if (!pareils([...liste.children], apres)) liste.replaceChildren(...apres);
});
