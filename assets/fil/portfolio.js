// Portfolio : ce qui lui est propre. Les services sur le fil, la bascule de la salle serveurs, le parcours, les niveaux, les volets et le bouton WhatsApp.
// Sans script, tout le texte est affiché.
import { suivre, serpenter } from './mouvements.js?v=20261231d';
import { creer, laiton } from './trame.js?v=20261231d';
import { EQUIPEMENTS, rond } from './dessins.js?v=20261231d';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const VIF = document.documentElement.classList.contains('vif');

// D'un poste à l'autre, avec une boucle à la hauteur de chaque titre
$$('.pas').forEach(pas => suivre(pas, b => {
  const etroit = b.offsetWidth < 560, x = etroit ? 14 : 22, r = etroit ? 11 : 15, haut = b.getBoundingClientRect().top;
  const ys = $$('h3', b).map(h => { const c = h.getBoundingClientRect(); return c.top - haut + parseFloat(getComputedStyle(h).lineHeight) / 2; });
  const d = `M${x} ${ys[0] - 70}` + ys.map(y => `V${y}a${r} ${r} 0 1 0 ${r} ${-r}a${r} ${r} 0 0 0 ${-r} ${r}`).join('') + `V${b.offsetHeight}`;
  return [d, v => (v - ys[0] + 70) / (b.offsetHeight - ys[0] + 70)];
}));

// Les services : un objet pour chacun, posé sur le fil
const parc = $('.appareils');
if (parc) {
  const PI = Math.PI, traits = {
    serveur: EQUIPEMENTS[2][3], 'pare-feu': EQUIPEMENTS[4][3],
    comptes: [rond(-.16, .14, .12), rond(-.16, -.3, .22, 0, PI, .26), rond(.24, .1, .09), rond(.24, -.3, .16, 0, PI, .22)],
    formation: [[[0, .3], [-.44, .1], [0, -.1], [.44, .1], [0, .3], [-.02, .29]], [[-.25, .01], [-.25, -.2]], [[.25, .01], [.25, -.2]], rond(0, -.2, .25, PI, PI, .1), [[.44, .1], [.44, -.22]]]
  };
  const vus = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('la'); vus.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
  $$('li', parc).forEach(li => {
    const T = traits[li.dataset.dessin], ys = T.flat().map(p => p[1]), haut = Math.max(...ys), bas = Math.min(...ys), g = Math.min(...T.flat().map(p => p[0])), n = v => (v * 170).toFixed(1);
    const svg = creer('svg', { class: 'icone', viewBox: `${n(g)} ${n(-haut)} 153 ${n(haut - bas)}`, 'aria-hidden': 'true' });
    svg.append(laiton(T.map(L => 'M' + L.map(p => n(p[0]) + ' ' + n(-p[1])).join('L')).join(''))); li.prepend(svg); vus.observe(li);
  });
  serpenter(parc, b => $$('.icone', b).map(e => e.getBoundingClientRect().bottom + 7));
}

// La bascule : la perle fait passer les équipements d'une salle à l'autre, puis tout redémarre
const bascule = $('.bascule');
if (bascule) {
  const ETAPES = [
    ['Avant', 'Tout tourne encore dans l’ancienne salle.'],
    ['La fibre', 'Les panneaux de brassage optiques changent de salle.'],
    ['Les routeurs', 'Ils rejoignent la fibre dans la nouvelle baie.'],
    ['Les commutateurs', 'Les prises du réseau suivent.'],
    ['Les serveurs', 'Ils partent à leur tour. L’ancienne salle est vide.'],
    ['Remise en service', 'Tout redémarre dans la nouvelle salle, puis tout est contrôlé.']
  ];
  const perle = $('input', bascule), etat = $('.etat', bascule), N = ETAPES.length - 1;
  const svg = creer('svg', { viewBox: '0 0 900 400', 'aria-hidden': 'true' });
  const baie = x => { const g = laiton(`M${x} 394V14H${x + 330}V394M${x - 26} 394H${x + 356}`); g.classList.add('baie'); return g; };
  const points = (y, xs) => xs.map(x => `M${x + 7} ${y}a7 7 0 1 0 -.1 .1`).join('');
  const boites = [
    y => points(y + 31, [76, 104, 132, 160, 188, 216]),
    y => `M76 ${y + 31}H132M118 ${y + 20}L132 ${y + 31}L118 ${y + 42}M212 ${y + 31}H156M170 ${y + 20}L156 ${y + 31}L170 ${y + 42}`,
    y => [76, 104, 132, 160, 188, 216].map(x => `M${x} ${y + 22}h16v18h-16Z`).join(''),
    y => `M76 ${y + 22}H200M76 ${y + 40}H164`
  ].map((detail, i) => {
    const y = 34 + i * 86, g = creer('g', { class: 'boite' });
    g.append(creer('rect', { x: 52, y, width: 266, height: 62 }), laiton(`M52 ${y}H318V${y + 62}H52Z${detail(y)}`), creer('circle', { cx: 288, cy: y + 31, r: 8 }));
    return g;
  });
  svg.append(baie(20), baie(550), ...boites); $('.salles', bascule).prepend(svg);
  const dire = () => {
    const n = +perle.value; boites.forEach((b, i) => b.classList.toggle('passe', n > i)); bascule.classList.toggle('arret', n > 0 && n < N);
    etat.replaceChildren(Object.assign(document.createElement('strong'), { textContent: ETAPES[n][0] }), ' ' + ETAPES[n][1]); perle.setAttribute('aria-valuetext', ETAPES[n][0]);
  };
  let main = false;
  for (const e of ['pointerdown', 'keydown', 'input']) perle.addEventListener(e, () => { main = true; });
  perle.addEventListener('input', dire); dire();
  // La première fois, elle se joue seule ; toucher la perle arrête tout
  if (VIF) {
    const suite = () => { if (main || +perle.value === N) return; perle.value = +perle.value + 1; dire(); setTimeout(suite, 1300); };
    const vu = new IntersectionObserver(([e]) => { if (e.isIntersecting) { vu.disconnect(); setTimeout(suite, 900); } }, { threshold: .7 });
    vu.observe($('.salles', bascule));
  } else { perle.value = N; dire(); }
  suivre($('.jours', bascule), b => {
    const L = b.offsetWidth, m = b.getBoundingClientRect().left, y = 44, r = 9, bord = 17; let d = `M${-m - 20} ${y}`;
    for (let i = 0; i <= N; i++) d += `H${(bord + (L - 2 * bord) * i / N).toFixed(1)}a${r} ${r} 0 1 0 ${-r} ${-r}a${r} ${r} 0 0 0 ${r} ${r}`;
    return [d + `H${L + m + 20}`, v => (v + innerHeight * .1) / (innerHeight * .4)];
  });
}

// Les niveaux : autant de tours de fil que de niveaux acquis
$$('.tours').forEach(e => {
  const svg = creer('svg', { viewBox: '-4 -4 188 78', 'aria-hidden': 'true' }); let d = 'M0 66';
  for (let i = 0; i < +e.dataset.tours; i++) d += `H${40 + i * 46}a28 28 0 1 0 -.1 0`;
  svg.append(laiton(d + 'H180')); e.append(svg);
});

// Un lien vers un volet l'ouvre
const ouvrir = () => {
  const cible = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (cible instanceof HTMLDetailsElement) { cible.open = true; cible.scrollIntoView(); }
};
addEventListener('hashchange', ouvrir); ouvrir();

// Bouton WhatsApp : absent sur la première vue et au contact, où le lien est déjà visible
const fab = $('.wa-fab'), contact = $('#contact');
const montrer = () => fab.classList.toggle('is-hidden', scrollY < innerHeight * .8 || contact.getBoundingClientRect().top < innerHeight * .7);
addEventListener('scroll', montrer, { passive: true }); montrer();
