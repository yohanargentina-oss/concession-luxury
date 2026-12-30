import { destockage } from '../gabarits/accueil.mjs?v=0e132616';
import { elements, frais, pareils } from './frais.js?v=0e132616';

frais('accueil.json').then((c) => {
  if (!Array.isArray(c?.destockage)) return;
  const liste = document.querySelector('.soldes ul');
  const apres = elements(destockage(c.destockage, window.LUXURY.base));
  if (!pareils([...liste.children], apres)) liste.replaceChildren(...apres);
});
