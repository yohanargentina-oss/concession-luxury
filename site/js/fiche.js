const grande = document.querySelector('.fiche-grande img');
const boutons = [...document.querySelectorAll('.fiche-photos li button')];
for (const b of boutons) b.addEventListener('click', () => {
  grande.removeAttribute('srcset');
  grande.src = b.dataset.src;
  boutons.forEach((x) => { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
});
const liseuse = document.querySelector('.liseuse');
document.querySelector('.agrandir').addEventListener('click', () => {
  const vue = liseuse.querySelector('img');
  vue.src = grande.currentSrc || grande.src;
  vue.alt = grande.alt;
  liseuse.showModal();
});
liseuse.addEventListener('click', () => liseuse.close());
