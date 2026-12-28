// Portfolio « Le fil d'or » : titres des murs, coutures entre sections, et le fil jusqu'au bout de la page.
// Rien ici ne dépend de la 3D : le texte de la première vue n'attend pas son chargement. Les réglages sont dans style.css, « Mouvements ».
import { creer, laiton, nom } from './trame.js?v=20261231d';

const $$ = (s, r = document) => [...r.querySelectorAll(s)], racine = document.documentElement;

if (racine.classList.contains('vif')) {
  /* Titres : chaque mot dans son cache. Le texte reste du texte, avec ses espaces, pour la lecture vocale et la copie. */
  const couper = (e, motif) => {
    let n = 0; const suite = document.createDocumentFragment();
    for (const bout of e.textContent.split(motif)) {
      if (!bout) continue; if (bout === ' ') { suite.append(bout); continue; }
      const cache = document.createElement('span'), mot = document.createElement('span');
      cache.className = 'mo'; mot.textContent = bout; mot.style.setProperty('--i', n++); cache.append(mot); suite.append(cache);
    }
    e.replaceChildren(suite); e.classList.add('coupe');
  };
  const titres = $$('.piste :is(h1,h2,h3)');
  titres.forEach(t => couper(t, /( )/));

  // La première vue n'attend pas la 3D ; les murs suivants sont ouverts par mur.js
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('.piste section').classList.add('la')));
  const vus = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('la'); vus.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px' });
  [...$$('.tests>div,.badges li,.signature'), ...(racine.classList.contains('anime') ? [] : $$('.piste section'))].forEach(e => vus.observe(e));
  // Au clavier, une ligne visée se montre tout de suite
  document.addEventListener('focusin', e => e.target.closest?.('.tests>div')?.classList.add('la'));

  /* Coutures : chaque section arrive avec un bord arrondi, bordé du fil, qui se tend jusqu'à devenir droit */
  $$('.corps>section,.etapes,footer').forEach(s => s.insertAdjacentHTML('afterbegin', '<svg class="couture" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100Q500 -96 1000 100Z"/><path d="M0 100Q500 -96 1000 100"/></svg>'));
}

/* ---- Le fil continue après les murs ---- */
const CALME = !racine.classList.contains('vif'), borne = v => Math.max(0, Math.min(1, v));

/* Un tracé posé sur un bloc, qui avance avec le défilement. tracer() rend le chemin et, pour une hauteur d'écran, la part déjà tirée. */
export function suivre(bloc, tracer) {
  const svg = creer('svg', { class: 'suivi', 'aria-hidden': 'true' }); bloc.prepend(svg);
  let part = () => 1, but = 0, ici = 0, trame = 0, taille = '';
  const image = () => {
    ici += (but - ici) * .14; trame = 0; if (Math.abs(but - ici) < .0008) ici = but; else trame = requestAnimationFrame(image);
    svg.style.setProperty('--reste', 1 - ici); svg.style.visibility = ici < .001 ? 'hidden' : '';
  };
  const lire = () => { const r = bloc.getBoundingClientRect(); if (r.top > innerHeight * 1.5 || r.bottom < -innerHeight) return; but = CALME ? 1 : borne(part(innerHeight * .74 - r.top)); if (CALME) ici = 1; if (but !== ici || CALME) trame ||= requestAnimationFrame(image); };
  new ResizeObserver(() => {
    const t = bloc.offsetWidth + '/' + bloc.offsetHeight; if (t === taille) return; taille = t;
    const [d, f] = tracer(bloc); part = f; svg.replaceChildren(laiton(d)); lire();
  }).observe(bloc);
  addEventListener('scroll', lire, { passive: true });
}

/* Le fil passe d'une rangée à l'autre en faisant demi-tour au bord. hauteurs() rend, pour chaque objet, la hauteur du fil à l'écran. */
export const serpenter = (bloc, hauteurs) => suivre(bloc, b => {
  const c = b.getBoundingClientRect(), marge = c.left, L = c.width, debord = Math.min(44, marge - 8);
  const ys = [...new Set(hauteurs(b).map(y => Math.round(y - c.top)))];
  let d = `M${-marge - 20} ${ys[0]}H${ys.length > 1 ? L : L + marge + 20}`, long = L + marge + 20; const etapes = [[ys[0] - 60, 0], [ys[0] + 60, long]];
  for (let i = 1; i < ys.length; i++) {
    const s = i % 2 ? 1 : -1, x = s > 0 ? L : 0, r = debord, e = ys[i] - ys[i - 1];
    d += `Q${x + s * r} ${ys[i - 1]} ${x + s * r} ${ys[i - 1] + r}V${ys[i] - r}Q${x + s * r} ${ys[i]} ${x} ${ys[i]}H${s > 0 ? (i === ys.length - 1 ? -marge - 20 : 0) : (i === ys.length - 1 ? L + marge + 20 : L)}`;
    long += e + L; etapes.push([ys[i] + 60, long]);
  }
  return [d, y => { for (let i = 1; i < etapes.length; i++) if (y < etapes[i][0]) { const [a, u] = etapes[i - 1], [z, v] = etapes[i]; return (u + (v - u) * Math.max(0, (y - a) / (z - a))) / long; } return 1; }];
});

// Le nom ferme la page, écrit par le fil. Sur téléphone, il tient sur deux lignes.
const pied = document.querySelector('.nom-pied');
if (pied) {
  const texte = document.createElement('span'); texte.className = 'sr'; texte.textContent = pied.textContent;
  const [un, autre] = pied.textContent.trim().split(' '), deux = matchMedia('(max-width:859px)'), ecrire = () => pied.replaceChildren(texte, nom(deux.matches ? [[un], [autre]] : [[un, autre]], deux.matches ? 160 : 260));
  ecrire(); deux.addEventListener('change', ecrire);
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { pied.classList.add('la'); o.disconnect(); } }, { threshold: .35 }).observe(pied);
}

/* Boutons : la couleur s'ouvre depuis la souris */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) $$('.bt').forEach(b => {
  const place = e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px'); };
  b.addEventListener('pointerenter', place); b.addEventListener('pointerleave', place);
});
