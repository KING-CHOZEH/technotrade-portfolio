// Portfolio « Le fil d'or » : les murs en 3D, l'en-tête, le menu, les cadres suspendus et les titres.
import { mur } from './mur.js?v=20261231d';
import { logo } from './logo.js?v=20261231d';
import { ACCUEIL, PROFIL } from './dessins-portfolio.js?v=20261231d';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const racine = document.documentElement, tete = $('.tete'), CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- Les suites de murs : data-suite nomme les dessins, data-prologue, data-entree et data-prise les réglages de mur.js.
   La première est construite tout de suite, les autres à leur approche. ---- */
const SUITES = { accueil: () => ACCUEIL, profil: () => PROFIL };
const zones = $$('.murs');
// La couture entre deux murs passe sous l'en-tête : chaque mot change de couleur exactement à son passage
const mots = $$('.te,.lo b,.al,nav a,.devis-tete,.burger', tete); let bords = [];
const mesurer = () => { bords = mots.map(e => e.getBoundingClientRect().left); }; mesurer(); addEventListener('resize', mesurer); document.fonts?.ready.then(mesurer);
const ton = (gauche, droite, x) => {
  const g = gauche.classList.contains('s') ? 's' : 'c', d = droite.classList.contains('s') ? 's' : 'c', fendu = g !== d && x > 0 && x < innerWidth;
  tete.dataset.g = x > 0 ? g : d; tete.dataset.d = x < innerWidth ? d : g; tete.classList.toggle('fendu', fendu);
  if (fendu) mots.forEach((e, i) => e.style.setProperty('--c', `${(x - bords[i]).toFixed(1)}px`));
};
const surMur = new Set();
if (racine.classList.contains('anime')) {
  const tonDe = z => (...m) => { if (surMur.has(z)) ton(...m); };
  const batir = async z => mur(z, { dessins: await SUITES[z.dataset.suite](), prise: 'prise' in z.dataset, entree: 'entree' in z.dataset, prologue: +z.dataset.prologue || 0, ton: tonDe(z) });
  batir(zones[0]);
  zones.slice(1).forEach(z => new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); batir(z); } }, { rootMargin: '150%' }).observe(z));
}
if ($('.lo canvas') && racine.classList.contains('anime')) logo($('.lo canvas'), () => !tete.classList.contains('partie'));
window.filPret = true;

/* ---- En-tête : transparent sur les murs ; ailleurs, il s'efface en descendant et revient en remontant ---- */
let dernier = 0;
function entete() {
  const y = scrollY;
  zones.forEach(z => { const r = z.getBoundingClientRect(); surMur[r.top <= 40 && r.bottom > innerHeight * .85 ? 'add' : 'delete'](z); });
  const m = surMur.size > 0 && racine.classList.contains('anime');
  tete.classList.toggle('mural', m); if (!m) tete.classList.remove('fendu');
  if (m || y < 80 || y < dernier - 4) { tete.classList.remove('partie'); racine.classList.remove('descend'); } else if (y > dernier + 4) { tete.classList.add('partie'); racine.classList.add('descend'); } // sur téléphone, le bouton WhatsApp s'efface aussi
  dernier = y;
}
addEventListener('scroll', entete, { passive: true }); addEventListener('resize', entete); entete();
tete.addEventListener('focusin', () => tete.classList.remove('partie'));

/* ---- Menu du téléphone ---- */
const menu = $('#menu'), bouton = $('.burger');
bouton.addEventListener('click', () => { menu.showModal(); bouton.setAttribute('aria-expanded', 'true'); });
menu.addEventListener('click', e => { if (e.target.closest('a,button')) menu.close(); });
menu.addEventListener('close', () => bouton.setAttribute('aria-expanded', 'false'));

/* ---- Cadres suspendus à leur clou : ils se balancent quand la page les bouscule ---- */
if (!CALME) {
  const cadres = $$('.pendu').map(e => ({ e, a: 0, v: 0, vis: false }));
  let trame = 0, y0 = scrollY;
  const obs = new IntersectionObserver(es => es.forEach(x => { const c = cadres.find(c => c.e === x.target); if (x.isIntersecting && !c.vis) { c.v += .5; lancer(); } c.vis = x.isIntersecting; }));
  cadres.forEach(c => { obs.observe(c.e); c.e.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') { const r = c.e.getBoundingClientRect(); c.v += ev.clientX < r.left + r.width / 2 ? -.22 : .22; lancer(); } }); });
  const balancer = () => {
    trame = 0; let encore = false;
    for (const c of cadres) { if (!c.vis) continue; c.v += -c.a * .012; c.v *= .965; c.a += c.v; if (Math.abs(c.a) + Math.abs(c.v) > .01) encore = true; else c.a = c.v = 0; c.e.style.rotate = c.a.toFixed(3) + 'deg'; }
    if (encore) lancer();
  };
  const lancer = () => { trame ||= requestAnimationFrame(balancer); };
  addEventListener('scroll', () => { const d = Math.max(-60, Math.min(60, scrollY - y0)); y0 = scrollY; for (const c of cadres) if (c.vis) c.v = Math.max(-.3, Math.min(.3, c.v + d * .0012)); lancer(); }, { passive: true });
}
