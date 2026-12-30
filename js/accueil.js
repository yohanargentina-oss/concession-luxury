import { blocs, promo } from '../gabarits/accueil.mjs?v=d56be0d3';
import { elements, frais, pareils } from './frais.js?v=d56be0d3';

// Une promo dont la date est passée disparaît d'elle-même, même si personne n'a touché au site.
const aujourdhui = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
const enCours = (s) => !(s.dataset.fin && aujourdhui > s.dataset.fin);
for (const s of document.querySelectorAll('.promo')) if (!enCours(s)) s.remove();

const { base } = window.LUXURY;
frais('accueil.json').then((c) => {
  if (!c) return;
  const avant = [...document.querySelectorAll('main > .promo, main > .bloc')];
  const apres = elements(promo(c.promo, base) + blocs(c.blocs, base)).filter(enCours);
  if (pareils(avant, apres)) return;
  document.querySelector('.expertise').before(...apres);
  for (const s of avant) s.remove();
});

// La vidéo de fond d'origine, muette et en boucle. L'image fixe reste derrière tant qu'elle ne joue pas.
const entete = document.querySelector('.entete');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) {
  const id = entete.dataset.video;
  const cadre = document.createElement('iframe');
  cadre.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  cadre.allow = 'autoplay'; cadre.tabIndex = -1; cadre.title = 'Vidéo de fond'; cadre.setAttribute('aria-hidden', 'true');
  addEventListener('message', (ev) => {
    if (ev.source !== cadre.contentWindow || ev.origin !== 'https://www.youtube-nocookie.com') return;
    let etat; try { etat = JSON.parse(ev.data); } catch { return; }
    if ((etat.info?.playerState ?? (etat.event === 'onStateChange' ? etat.info : null)) === 1) cadre.classList.add('joue');
  });
  cadre.addEventListener('load', () => cadre.contentWindow.postMessage('{"event":"listening"}', 'https://www.youtube-nocookie.com'));
  entete.querySelector('.entete-fond').after(cadre);
}
