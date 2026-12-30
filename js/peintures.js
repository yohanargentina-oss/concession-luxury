const vue = document.querySelector('.teinte-vue');
const [prix, texte] = vue.querySelectorAll('p');
document.querySelector('.teintes').addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const nom = b.querySelector('.teinte-nom');
  vue.querySelector('img').src = b.dataset.src;
  vue.querySelector('h2').textContent = nom.firstChild.textContent;
  prix.textContent = nom.querySelector('span').textContent;
  texte.textContent = b.dataset.texte;
  vue.showModal();
});
vue.addEventListener('click', (ev) => { if (ev.target === vue || ev.target.closest('[data-fermer]')) vue.close(); });
