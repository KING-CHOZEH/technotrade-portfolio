// Portfolio : ce qui lui est propre (menu WhatsApp, salle serveurs, terminal, chiffres). Sans script, tout est déjà affiché.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Bouton WhatsApp du téléphone : absent sur la première page et au contact, où le lien est déjà visible
const fab = $('.wa-fab'), contact = $('#contact');
const montrer = () => fab.classList.toggle('is-hidden', scrollY < innerHeight * .8 || contact.getBoundingClientRect().top < innerHeight * .7);
addEventListener('scroll', montrer, { passive: true }); montrer();

// Terminal : le code s'écrit ligne par ligne
for (const t of $$('.terminal code')) {
  const lignes = t.innerHTML.split('\n'); t.innerHTML = lignes.map((l, i) => `<span class="l" style="--i:${i}">${l || ' '}</span>`).join('');
}

// Chaque bloc s'anime une seule fois, quand il arrive à l'écran
const vus = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { e.target.classList.add('vu'); vus.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px', threshold: .35 });
if (!CALME) for (const e of $$('.bascule,.terminal,.niveau,.chiffres li,.resultat,.ligne li')) { e.classList.add('attend'); vus.observe(e); }
$$('.niveau li').forEach(e => e.style.setProperty('--i', [...e.parentElement.children].indexOf(e)));
$$('.chiffres li').forEach((e, i) => e.style.setProperty('--i', i));

// La bascule se rejoue au clic
const bascule = $('.bascule');
if (bascule && !CALME) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Revoir la bascule';
  b.addEventListener('click', () => { bascule.classList.remove('vu'); bascule.classList.add('net'); void bascule.offsetWidth; bascule.classList.remove('net'); setTimeout(() => bascule.classList.add('vu'), 350); });
  bascule.querySelector('figcaption').append(b);
}
}
