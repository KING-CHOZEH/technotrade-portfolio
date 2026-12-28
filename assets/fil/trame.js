// Le fil hors des murs : un trait de laiton en trois couches (ombre, corps, reflet) dessiné en SVG.
const NS = 'http://www.w3.org/2000/svg';
export const creer = (nom, attributs = {}) => { const e = document.createElementNS(NS, nom); for (const a in attributs) e.setAttribute(a, attributs[a]); return e; };
export const laiton = d => { const g = creer('g', { class: 'laiton' }); for (const c of ['ombre', 'bord', 'corps', 'reflet']) g.append(creer('path', { d, class: c, pathLength: 1 })); return g; };

// « TechnoTrade ALLIANCE » et « Melchiade DAGBA » en lettres d'un seul trait. Capitales : 0 à 100 ; minuscules : 42 à 100.
const LETTRES = {
  T: [62, 'M0 0H62', 'M31 0V100'],
  e: [58, 'M2 70H58A29 29 0 1 0 50 91'],
  c: [52, 'M50 50A29 29 0 1 0 50 92'],
  h: [47, 'M0 0V100', 'M0 70C0 52 9 42 24 42S47 52 47 70V100'],
  n: [47, 'M0 42V100', 'M0 70C0 52 9 42 24 42S47 52 47 70V100'],
  o: [58, 'M29 42A29 29 0 1 0 29.1 42'],
  r: [25, 'M0 42V100', 'M0 70C0 52 9 42 25 42'],
  a: [58, 'M58 71A29 29 0 1 0 58 71.1', 'M58 42V100'],
  d: [58, 'M58 71A29 29 0 1 0 58 71.1', 'M58 0V100'],
  A: [78, 'M14 64H64', 'M0 100L39 0L78 100'],
  L: [44, 'M0 0V100H44'], I: [0, 'M0 0V100'], N: [64, 'M0 100V0L64 100V0'],
  C: [84, 'M84 15A50 50 0 1 0 84 85'],
  E: [50, 'M0 49H44', 'M50 0H0V100H50'],
  M: [84, 'M0 100V0L42 66L84 0V100'], l: [0, 'M0 0V100'], i: [0, 'M0 42V100', 'M0 14V16'],
  D: [74, 'M0 0V100H26C58 100 74 80 74 50S58 0 26 0H0'], G: [86, 'M84 15A50 50 0 1 0 86 82V54H54'], B: [58, 'M0 0V100H32A27 27 0 0 0 32 46H0', 'M0 0H28A23 23 0 0 1 28 46']
};
// La première et la dernière lettre prolongent le fil jusqu'aux bords de la page
const ENTREES = { T: h => `M${-h} 0H62`, M: h => `M${-h} 100H0V0L42 66L84 0V100` }, SORTIES = { E: h => `M50 0H0V100H${50 + h}`, A: h => `M0 100L39 0L78 100H${78 + h}` };
const largeur = (mot, jeu) => [...mot].reduce((x, l) => x + LETTRES[l][0] + jeu, -jeu);

/* Le nom est tendu sur le fil : il entre par le bord gauche de la page, écrit les lettres et repart par le bord droit. */
export function nom(mots, hors) {
  const JEU = 21, lignes = mots.map(m => m.map((t, i) => ({ t, jeu: t === t.toUpperCase() ? 25 : JEU, x: 0 })));
  const total = Math.max(...lignes.map(l => l.reduce((x, m) => { m.x = x; return x + largeur(m.t, m.jeu) + 62; }, -62)));
  const H = 100, svg = creer('svg', { viewBox: `0 0 ${total} ${lignes.length * H + (lignes.length - 1) * 52}`, 'aria-hidden': 'true', class: 'nom-fil' });
  const traits = [];
  lignes.forEach((l, n) => l.forEach(m => {
    // Une ligne plus courte s'étire jusqu'à la largeur de la plus longue
    const jeu = lignes.length > 1 ? m.jeu + (total - largeur(m.t, m.jeu)) / (m.t.length - 1) : m.jeu;
    let x = m.x; for (const c of m.t) { const [l, ...ds] = LETTRES[c]; for (const d of ds) traits.push([d, x, n * (H + 52)]); x += l + jeu; }
  }));
  traits[0][0] = ENTREES[mots[0][0][0]](hors); traits.at(-1)[0] = SORTIES[mots.at(-1).at(-1).at(-1)](hors);
  let t = 0;
  for (const [d, x, y] of traits) {
    const g = laiton(d); g.setAttribute('transform', `translate(${x} ${y})`); svg.append(g);
    const duree = Math.max(.16, Math.min(.6, g.firstChild.getTotalLength?.() / 700 || .3)); g.style.setProperty('--t', t.toFixed(2) + 's'); g.style.setProperty('--d', duree.toFixed(2) + 's'); t += duree * .62;
  }
  return svg;
}
