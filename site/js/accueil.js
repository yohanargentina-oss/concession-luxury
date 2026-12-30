// Une promo dont la date est passée disparaît d'elle-même, même si personne n'a touché au site.
const promo = document.querySelector('.promo[data-fin]');
if (promo) {
  const aujourdhui = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
  if (aujourdhui > promo.dataset.fin) promo.remove();
}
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
