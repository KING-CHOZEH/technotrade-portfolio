// Pages des métiers : menu, repères de section, et les animations propres à chaque section. Sans script, tout est déjà affiché.
{
const racine = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
requestAnimationFrame(() => requestAnimationFrame(() => racine.classList.add('is-ready')));

// Menu : la barre s'efface en descendant et revient en remontant
const nav = $('.nav'), burger = $('.burger'), corps = $('.hero__inner');
const ouvrir = o => { racine.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); $('.menu').setAttribute('aria-hidden', !o); };
burger.addEventListener('click', () => ouvrir(!racine.classList.contains('menu-open')));
$$('.menu a').forEach(a => a.addEventListener('click', () => ouvrir(false)));
addEventListener('keydown', e => { if (e.key === 'Escape') ouvrir(false); });
nav.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) nav.classList.remove('is-hidden'); });

// Repères de section, à droite sur grand écran
const lieux = $$('[data-nom]'), barre = $('.reperes');
barre.innerHTML = lieux.map(e => `<a href="#${e.id}" aria-label="${e.dataset.nom}"><span>${e.dataset.nom}</span></a>`).join('');
let avant = scrollY;
function defiler() {
  const y = scrollY, H = innerHeight; let k = 0;
  lieux.forEach((e, i) => { if (e.getBoundingClientRect().top <= H * .5) k = i; });
  [...barre.children].forEach((a, i) => a.classList.toggle('ici', i === k)); barre.classList.toggle('clair', lieux[k].matches('.jour,.bleu,.ciel'));
  racine.classList.toggle('haut', y < H * .5); nav.classList.toggle('is-scrolled', y > 40); nav.classList.toggle('plein', y > H * .8);
  if (y < H * .8 || y < avant - 5 || racine.classList.contains('menu-open')) nav.classList.remove('is-hidden');
  else if (y > avant + 3 && !nav.querySelector(':focus-visible')) nav.classList.add('is-hidden');
  avant = y;
  if (!CALME) { const l = Math.max(0, y - Math.max(0, corps.parentElement.offsetHeight - H)); corps.style.transform = `translate3d(0,${l * .24}px,0)`; corps.style.opacity = 1 - Math.min(1, l / H) * 1.35; }
}
addEventListener('scroll', defiler, { passive: true }); defiler();

// Arrivée par un lien vers une sous-partie (#rssi, #certifications…) : on se cale sur sa vraie place, sans compter les animations d'entrée
addEventListener('load', () => {
  const but = location.hash && document.getElementById(location.hash.slice(1)); if (!but || but.matches('.stage,main>section')) return;
  let y = 0; for (let e = but; e; e = e.offsetParent) y += e.offsetTop;
  if (Math.abs(scrollY - y + 96) > 8) scrollTo({ top: y - 96, behavior: 'instant' });
});

// Lumière qui suit la souris sur les cartes
addEventListener('pointermove', e => { const c = e.target.closest?.('.carte'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }, { passive: true });

// Quand un élément arrive à la hauteur voulue, il reçoit une classe, une seule fois
function arriver(liste, classe, bas = '-18%') {
  const vus = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { e.target.classList.add(classe); vus.unobserve(e.target); } }), { rootMargin: `0px 0px ${bas} 0px`, threshold: .5 });
  liste.forEach(e => vus.observe(e));
}
arriver($$('.piliers li,.cases li,.comparer,.mois'), 'vu');
$$('.mois i').forEach((e, i) => e.style.setProperty('--k', i));

// Situations : l'alerte orange passe au vert
for (const l of $$('.alertes')) {
  for (const li of l.children) li.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="rond" cx="24" cy="24" r="22"/><path class="point" d="M24 14v13M24 33.4v.2"/><path class="ok" pathLength="1" d="m15 24.6 6.4 6.4L33.4 18"/></svg>');
  if (!CALME) { l.classList.add('vif'); arriver([...l.children], 'regle', '-38%'); }
}

// Convention : chaque clause est cochée, puis la signature et le sceau se posent
$$('.clauses li').forEach(li => li.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 26 26" aria-hidden="true"><path pathLength="1" d="m5 13.6 5.4 5.4L21.4 7.6"/></svg>'));
arriver($$('.clauses li'), 'vu', '-24%'); arriver($$('.signature'), 'signe', '-12%');
const feuille = $('.feuille');
if (feuille && !CALME && matchMedia('(hover: hover) and (min-width: 861px)').matches) {
  const p = feuille.parentElement;
  p.addEventListener('pointermove', e => { const r = p.getBoundingClientRect(); feuille.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); feuille.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 7 + 'deg'); });
  p.addEventListener('pointerleave', () => ['--rx', '--ry'].forEach(n => feuille.style.removeProperty(n)));
}

// Vigie : une barre par contrôle ; une panne survient, l'alerte part, le site revient (exemple fictif)
const veille = $('.veille:not(.histoire)');
if (veille) {
  const N = innerWidth < 700 ? 32 : 60, D = Math.round(N * .55), F = D + 4, etat = veille.querySelector('.etat'), etapes = [...veille.querySelectorAll('li')], zone = veille.querySelector('.minutes');
  zone.innerHTML = Array.from({ length: N }, (_, i) => `<i style="--h:${i >= D && i < F ? 18 : Math.round(58 + 26 * Math.sin(i * 1.7) * Math.sin(i * .6) + 16 * ((i * .618) % 1))}"${i >= D && i < F ? ' class="ko"' : ''}></i>`).join('');
  const barres = [...zone.children]; let i = N, minuterie = 0;
  const montrer = () => {
    barres.forEach((b, k) => { b.classList.toggle('att', k > i); b.classList.toggle('maintenant', k === i); });
    const panne = i >= D && i < F; etat.classList.toggle('panne', panne); etat.textContent = panne ? 'Site injoignable' : 'Site en ligne';
    [D, D + 1, F].forEach((s, k) => etapes[k].classList.toggle('fait', i >= s));
  };
  montrer();
  if (!CALME) new IntersectionObserver(([e]) => {
    clearInterval(minuterie); if (!e.isIntersecting) return; if (i >= N) i = 0;
    let pause = 0; minuterie = setInterval(() => { if (document.hidden || pause-- > 0) return; i++; if (i > N + 22) i = 0; if (i === D || i === D + 1) pause = 5; montrer(); }, 130);
  }, { threshold: .35 }).observe(veille);
}

// Réseaux : le plan part de la box seule, puis deux bornes couvrent toutes les pièces ; les boutons permettent de comparer
const plan = $('.plan');
if (plan) {
  const [seule, bornes] = plan.querySelectorAll('button'); let choisi = false;
  const voir = apres => { plan.classList.toggle('apres', apres); seule.setAttribute('aria-pressed', !apres); bornes.setAttribute('aria-pressed', apres); };
  seule.addEventListener('click', () => { choisi = true; voir(false); }); bornes.addEventListener('click', () => { choisi = true; voir(true); });
  if (!CALME) { voir(false); const vu = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; vu.disconnect(); setTimeout(() => { if (!choisi) voir(true); }, 1500); }, { threshold: .6 }); vu.observe(plan); }
}

// IA : la chaîne démarre quand on la voit
if ($('.chaine')) new IntersectionObserver(([e]) => e.target.classList.toggle('court', e.isIntersecting), { threshold: .3 }).observe($('.chaine'));

// Cloud : les réglages s'enclenchent l'un après l'autre
const reglages = $('.reglages');
if (reglages && !CALME) {
  reglages.classList.add('vif');
  const vu = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; vu.disconnect(); [...reglages.querySelectorAll('li')].forEach((l, i) => setTimeout(() => l.classList.add('mis'), 500 + i * 420)); }, { threshold: .5 }); vu.observe(reglages);
}

// Cloud : une copie par jour, un rançongiciel, puis le retour à la copie de la veille (exemple fictif)
const histoire = $('.histoire');
if (histoire) {
  const jours = [...histoire.querySelectorAll('.jours i')], etat = histoire.querySelector('.etat'), etapes = [...histoire.querySelectorAll('li')], N = 30; let i = N + 12, minuterie = 0;
  const montrer = () => {
    const attaque = i >= N && i < N + 8, choisi = i >= N + 4;
    jours.forEach((j, k) => { j.classList.toggle('att', k > i); j.classList.toggle('ko', k === N - 1 && attaque); j.classList.toggle('choisi', k === N - 2 && choisi); });
    etat.classList.toggle('panne', attaque); etat.textContent = attaque ? 'Fichiers bloqués' : i >= N + 8 ? 'Fichiers retrouvés' : 'Une copie par jour';
    [N, N + 4, N + 8].forEach((s, k) => etapes[k].classList.toggle('fait', i >= s));
  };
  montrer();
  if (!CALME) { i = 0; montrer(); new IntersectionObserver(([e]) => {
    clearInterval(minuterie); if (!e.isIntersecting) return;
    minuterie = setInterval(() => { if (document.hidden) return; i = i > N + 30 ? 0 : i + 1; montrer(); }, 190);
  }, { threshold: .35 }).observe(histoire); }
}

// Boutique : tri par type de produit, d'après la ligne écrite dans la console (« Gratuit · Guide PDF · 9 pages »)
const grille = $('.res-grid');
if (grille) {
  const type = r => { const m = r.querySelector('.res-meta').textContent; return /tableur|modèle|word|excel|pack/i.test(m) && !/^guide pdf/i.test(m) ? 'kit' : 'guide'; };
  const produits = [...grille.children], tri = document.createElement('div'); tri.className = 'tri'; tri.setAttribute('role', 'group'); tri.setAttribute('aria-label', 'Trier les produits');
  const choix = [['Tout voir', () => true], ['Gratuit', r => /gratuit/i.test(r.querySelector('.res-meta').textContent)], ['Guides PDF', r => type(r) === 'guide'], ['Kits et modèles', r => type(r) === 'kit']];
  for (const [nom, garde] of choix) {
    const n = produits.filter(garde).length; if (!n) continue;
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${nom}<span>${n}</span>`; b.setAttribute('aria-pressed', !tri.children.length);
    b.addEventListener('click', () => { [...tri.children].forEach(x => x.setAttribute('aria-pressed', x === b)); const poser = () => { produits.forEach(r => { r.hidden = !garde(r); }); grille.classList.toggle('trie', n < produits.length); }; if (!CALME && document.startViewTransition) document.startViewTransition(poser); else poser(); });
    tri.append(b);
  }
  grille.before(tri);
}
}
