// Les dessins du fil, chacun d'un seul trait. Unité : 1 = un cinquième de la largeur du dessin, centre en (0, 0).
// Un point = [x, y, profondeur, épaisseur (1 par défaut), axe de la roue qui l'entraîne { x, y, v }].
const PI = Math.PI;
export const SOL = -1.75; // hauteur à laquelle le fil court d'un dessin à l'autre

export const trait = () => {
  const points = [];
  const t = {
    points,
    l(...c) { for (let i = 0; i < c.length; i += 2) points.push([c[i], c[i + 1]]); return t; },
    a(x, y, r, de, vers, ry = r) {
      const n = Math.ceil(Math.abs(vers - de) * 9) + 2;
      for (let i = 0; i <= n; i++) { const g = de + (vers - de) * i / n; points.push([x + Math.cos(g) * r, y + Math.sin(g) * ry]); }
      return t;
    },
    // Le fil rentre dans le mur et ressort plus loin : il relie deux traits sans se voir
    h(x, y) { const [a, b] = points.at(-1); points.push([a, b, -.35], [x, y, -.35]); return t; },
    // Courbe de Bézier depuis le dernier point
    c(x1, y1, x2, y2, x, y) {
      const [a, b] = points.at(-1);
      for (let i = 1; i <= 14; i++) { const k = i / 14, m = 1 - k, q = (p0, p1, p2, p3) => m * m * m * p0 + 3 * m * m * k * p1 + 3 * m * k * k * p2 + k * k * k * p3; points.push([q(a, x1, x2, x), q(b, y1, y2, y)]); }
      return t;
    }
  };
  return t;
};

const noeud = () => {
  const P = [];
  for (let i = 0; i <= 420; i++) {
    const t = i / 420 * PI * 2, k = 1 - .25 * Math.cos(3 * t);
    P.push([2.05 * k * Math.sin(11 * t + .6) * Math.cos(2 * t) + .35 * Math.sin(17 * t), 1.75 * k * Math.sin(8 * t) + .3 * Math.cos(19 * t) + .15, .75 + .55 * Math.sin(13 * t)]);
  }
  P.push([1.4, -1.1, .5], [2.1, -1.7, .4]);
  return P;
};
// Plusieurs traits d'un même fil : entre deux, il passe dans le mur. e : épaisseur, z : distance au mur
export const poser = P => (L, e = 1, z = .3) => {
  if (P.length) { const p = P.at(-1); P.push([p[0], p[1], -.35, p[3], p[4]], [...L[0].slice(0, 2), -.35, e]); }
  for (const [x, y] of L) P.push([x, y, z, e]);
};
export const rond = (x, y, r, de = 0, tour = 2 * PI, ry = r) => { const n = Math.ceil(Math.max(10, Math.abs(tour) * 11 * Math.sqrt(r))); return Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(de + tour * i / n) * r, y + Math.sin(de + tour * i / n) * ry]); };
export const FIN = .5; // les mots et les détails se font avec un fil plus fin

const chiffres = (pose, mot, x, y) => [...mot].forEach((d, i) => { const u = x + i * .21; pose(d === '0' ? rond(u, y, .065, PI / 2, 2 * PI, .11) : [[u - .05, y + .06], [u, y + .11], [u, y - .11]], .42, .06); });
// Un trait interrompu là où un objet passe devant : trou(x, y) dit si le point est caché
export const decouper = (L, trou) => {
  const morceaux = [[]];
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .03) || 1;
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      if (!trou(...p)) morceaux.at(-1).push(p); else if (morceaux.at(-1).length) morceaux.push([]);
    }
  }
  return morceaux.filter(m => m.length > 1);
};
export const disque = (x, y, r) => (u, v) => Math.hypot(u - x, v - y) < r;
// Un bouclier et sa serrure dans un cercle, des pistes de circuit qui en partent, des 0 et des 1 autour
export const bouclier = () => {
  const P = [], pose = poser(P), Y = .12, R = 1.66;
  pose([[-2.5, SOL], [-.02, SOL], ...rond(0, Y, R, -PI / 2, -2 * PI)]);
  const ecu = k => trait().l(0, Y - 1.95 * k).c(-1.05 * k, Y - 1.4 * k, -1.62 * k, Y - .6 * k, -1.62 * k, Y + .35 * k).l(-1.62 * k, Y + 1.3 * k).c(-k, Y + 1.32 * k, -.45 * k, Y + 1.5 * k, 0, Y + 1.9 * k)
    .c(.45 * k, Y + 1.5 * k, k, Y + 1.32 * k, 1.62 * k, Y + 1.3 * k).l(1.62 * k, Y + .35 * k).c(1.62 * k, Y - .6 * k, 1.05 * k, Y - 1.4 * k, 0, Y - 1.95 * k).points;
  pose(ecu(.7), 1, .42); pose(ecu(.56), .55, .3);
  pose([[0, Y + 1.03], [0, Y + .5]], .55); pose([[0, Y - .5], [0, Y - 1.06]], .55);
  pose([[-.02, Y - .42], [-.17, Y - .42], [-.08, Y + .04], ...rond(0, Y + .24, .2, -PI * .64, -PI * 1.72), [.08, Y + .04], [.17, Y - .42], [-.02, Y - .42]], .85, .36);
  // [départ sur le cercle, décrochement, hauteur d'arrivée, longueur]
  for (const c of [-1, 1]) for (const [y, y2, x] of c < 0 ? [[1.02, 1.3, 2.3], [.62, .82, 2.5], [.22, .22, 2.12], [-.2, -.42, 2.46], [-.62, -.88, 2.2]] : [[.98, 1.22, 2.12], [.58, .78, 2.44], [.16, .16, 2.52], [-.24, -.4, 2.1], [-.64, -.92, 2.42]]) {
    const x0 = Math.sqrt(R * R - y * y) + .07;
    pose([[c * x0, Y + y], [c * (x0 + .12), Y + y], [c * (x0 + .12 + Math.abs(y2 - y)), Y + y2], [c * (x - .06), Y + y2], ...rond(c * x, Y + y2, .06, c < 0 ? 0 : PI)], FIN, .1);
  }
  for (const [mot, x, y] of [['01', -2.45, 1.72], ['011', -1.72, 1.72], ['101', 1.2, 1.78], ['01', 2.1, 1.66], ['10', -2.5, -1.24], ['01', -1.72, -1.3], ['101', 1.42, -1.34], ['0', 2.3, -1.28]]) chiffres(pose, mot, x, y);
  pose([[-.02, SOL], [2.4, SOL]]);
  return P;
};
// Tout le réseau d'un bureau : le globe et son Wi-Fi au centre, un anneau en pointillés qui relie les équipements.
// Internet entre par le pare-feu, en bas.
export const cadre = (x0, y0, x1, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0], [x0, y0 + .03]];
export const EQUIPEMENTS = [ // [angle en degrés, demi-largeur, demi-hauteur, traits]
  [90, .42, .3, [cadre(-.4, -.08, .1, .27), [[-.15, -.08], [-.15, -.24]], [[-.3, -.24], [0, -.24]], cadre(.2, -.24, .4, .27), rond(.3, .14, .02)]], // ordinateur
  [40, .19, .33, [cadre(-.17, -.3, .17, .3), [[-.05, -.21], [.05, -.21]]]], // téléphone
  [0, .32, .32, [...[-.29, -.09, .11].flatMap(y => [cadre(-.3, y, .3, y + .17), rond(-.2, y + .085, .018), [[0, y + .085], [.2, y + .085]]])]], // serveur
  [-41, .34, .32, [cadre(-.33, -.13, .33, .11), [[-.19, .11], [-.19, .3], [.19, .3], [.19, .11]], [[-.19, -.05], [-.19, -.3], [.19, -.3], [.19, -.05], [-.19, -.05]]]], // imprimante
  [-90, .4, .27, [cadre(-.38, -.25, .38, .25), [[-.38, .083], [.38, .083]], [[-.38, -.083], [.38, -.083]], ...[[-.13, 1], [.13, 1], [-.25, 0], [0, 0], [.25, 0], [-.13, -1], [.13, -1]].map(([x, r]) => [[x, r / 6 - .083], [x, r / 6 + .083]])]], // pare-feu
  [221, .47, .2, [cadre(-.45, -.16, .45, .16), ...[-.32, -.16, 0, .16, .32].map(x => cadre(x - .05, -.07, x + .05, .05))]], // switch
  [180, .36, .3, [[[-.34, .08], [.2, .25], [.28, .01], [-.27, -.16], [-.34, .08], [-.33, .1]], rond(-.18, .01, .05), [[.06, -.06], [.06, -.27], [.3, -.27]]]], // caméra
  [140, .36, .28, [cadre(-.23, -.08, .23, .26), [[-.23, -.1], [-.35, -.24], [.35, -.24], [.23, -.1]]]] // portable
];
export const reseau = () => {
  const P = [], pose = poser(P), Y = .27, RX = 2, RY = 1.5, r = .88, W = Y - .36;
  pose([[-2.5, SOL], [0, SOL], [0, Y - RY - .25]]);
  pose([[0, Y - RY + .25], ...rond(0, Y, r, -PI / 2, -2 * PI)]);
  for (const x of [.36, .7]) pose(rond(0, Y, x * r, PI / 2, 2 * PI, r - .03), .26, .03);
  for (const y of [-.42, 0, .42]) { const x = Math.sqrt(1 - y * y) * r - .03; pose([[-x, Y + y * r], [x, Y + y * r]], .26, .03); }
  pose([[-.03, W], [0, W], [.03, W]], 1.5, .42);
  for (const a of [.25, .45, .65]) pose(rond(0, W, a, PI * .76, -PI * .52), 1, .42);
  const lieux = EQUIPEMENTS.map(([d, w, h, traits]) => [Math.cos(d * PI / 180) * RX, Y + Math.sin(d * PI / 180) * RY, w + .07, h + .07, traits]);
  for (let i = 0; i < 56; i++) {
    const L = [0, .03, .06].map(k => { const a = PI / 2 - i / 56 * 2 * PI - k; return [Math.cos(a) * RX, Y + Math.sin(a) * RY]; });
    if (!lieux.some(([x, y, w, h]) => L.some(p => Math.abs(p[0] - x) < w && Math.abs(p[1] - y) < h))) pose(L, .5, .08);
  }
  for (const [x, y, , , traits] of lieux) for (const L of traits) pose(L.map(p => [x + p[0], y + p[1]]), FIN, .16);
  pose([[0, SOL], [2.4, SOL]]);
  return P;
};
// Un cerveau de profil, en pistes de circuit qui partent d'une puce marquée « IA »
export const cerveau = () => {
  const P = [], pose = poser(P), X = .1, Y = .55, D = .56; // la puce : centre et demi-côté
  const lobes = [[.12, -1.22], [-.05, -.92], [-.5, -.88], [-.88, -.6], [-1.05, -.25], [-1.6, -.12], [-2, .2], [-2.08, .66], [-1.84, 1.2], [-1.36, 1.6], [-.8, 1.86], [-.16, 1.95], [.5, 1.82], [1.08, 1.58], [1.62, 1.1], [1.95, .5], [2.06, -.12], [2.02, -.68], [1.7, -1.05], [1.24, -1.1], [.92, -.92], [.82, -1.22]];
  const bord = [lobes[0]];
  for (let i = 1; i < lobes.length; i++) { // chaque lobe est bombé vers l'extérieur
    const [a, b] = [lobes[i - 1], lobes[i]], bombe = i === 1 || i === lobes.length - 1 ? 0 : .3, c = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bombe, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bombe];
    for (let k = 1; k <= 8; k++) { const t = k / 8, m = 1 - t; bord.push([m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]]); }
  }
  pose([[-2.5, SOL], [.12, SOL], ...bord, [.82, SOL + .02]]);
  // La puce et ses deux lettres
  pose([[X, Y - D], [X - D, Y - D], [X - D, Y + D], [X + D, Y + D], [X + D, Y - D], [X - .02, Y - D]], .7, .3);
  pose([[X - .3, Y - .33], [X - .3, Y + .33]], 1, .4); pose([[X - .1, Y - .33], [X + .14, Y + .33], [X + .38, Y - .33]], 1, .4); pose([[X + .01, Y - .1], [X + .27, Y - .1]], .8, .4);
  // Une piste : départ, puis des pas [dx, dy] ; elle finit par une pastille, à distance du bord
  const loin = (x, y) => Math.min(...bord.map(b => Math.hypot(b[0] - x, b[1] - y)));
  const piste = (x, y, ...pas) => {
    const L = [[x, y]];
    for (const [dx, dy] of pas) {
      const n = Math.ceil(Math.hypot(dx, dy) / .04), [a, b] = L.at(-1); let k = 0;
      while (k < n && loin(a + dx * (k + 1) / n, b + dy * (k + 1) / n) > .2) k++;
      if (k) L.push([a + dx * k / n, b + dy * k / n]); if (k < n) break;
    }
    if (L.length < 2) return;
    pose(L, .42, .16); pose(rond(...L.at(-1), .045), .6, .2);
  };
  for (let i = -4; i <= 4; i++) {
    const c = i * .125, s = Math.sign(i), a = Math.abs(i);
    piste(X + c, Y + D, [0, .38 - a * .08], [s * a * .15, a * .15], [0, 1]); // vers le haut
    piste(X - D, Y + c, [-(.46 - a * .09), 0], [-a * .12, s * a * .12], [-2, 0]); // vers l'avant
    piste(X + D, Y + c, [.46 - a * .09, 0], [a * .15, s * a * .15], [2, 0]); // vers l'arrière
  }
  for (const [c, bas, dx, suite] of [[-.48, .2, -.3, .4], [-.34, .34, -.26, .5], [-.2, .5, -.2, .4], [-.06, .66, -.12, .4]]) piste(X + c, Y - D, [0, -bas], [dx, -Math.abs(dx)], [0, -suite]);
  for (const [x, y, ...pas] of [[X + .52, -.3, [.55, -.55], [0, -.4]], [X + .52, -.52, [.3, -.3]], [X + .52, -.1, [.72, -.72], [.3, 0]]]) piste(x, y, ...pas);
  // Le tronc : les pistes descendent jusqu'au fil
  for (const c of [.2, .36, .52]) pose([[X + c, Y - D], [X + c, SOL + .02]], .42, .16);
  for (const [mot, x, y] of [['0110', -2.35, -.5], ['0100', -2.35, -.83], ['1001', -2.35, -1.16], ['010', -1.35, -.95], ['101', -1.35, -1.28]]) chiffres(pose, mot, x, y);
  pose([[.1, SOL], [2.4, SOL]]);
  return P;
};
// Écriture liée : chaque lettre part de la ligne et y revient (hauteur d'un « a » = 1), le dernier nombre est sa largeur
const LETTRES = {
  a: [[0, 0, .45, .75, .8, .92, .5, 1.02, .16, .62, .2, .12, .48, .02, .78, .5, .86, .98, .84, .35, 1, .02], 1.2],
  b: [[0, 0, .42, .8, .62, 1.7, .42, 2.15, .22, 1.6, .2, .4, .42, 0, .74, .22, .76, .72, .56, .95, .72, .78, 1, .86], 1],
  c: [[0, 0, .36, .72, .74, .8, .5, 1.02, .17, .66, .2, .16, .5, 0], .96],
  e: [[0, 0, .4, .36, .64, .76, .44, 1.02, .18, .7, .18, .24, .46, 0], .82],
  i: [[0, 0, .26, .7, .34, 1, .32, .3, .48, 0], .74],
  l: [[0, 0, .42, .8, .62, 1.7, .42, 2.15, .22, 1.6, .22, .4, .46, 0], .74],
  n: [[0, 0, .2, .75, .3, 1, .34, .5, .34, .04, .42, .6, .68, 1, .86, .72, .86, .25, 1.02, 0], 1.24],
  r: [[0, 0, .24, .8, .3, 1.14, .46, .94, .76, .96, .74, .4, .9, 0], 1.12],
  s: [[0, 0, .36, .8, .46, 1.14, .62, .62, .56, .1, .26, .02, .2, .2, .56, .04], .84],
  t: [[0, 0, .3, .9, .4, 1.8, .36, .5, .52, 0], .76]
};
// Courbe qui passe par tous les points donnés
export const passer = P => P.flatMap((p, i) => {
  if (i === P.length - 1) return [p];
  const a = P[i - 1] || p, q = P[i + 1], b = P[i + 2] || q;
  return [0, .125, .25, .375, .5, .625, .75, .875].map(k => [0, 1].map(j => .5 * (2 * p[j] + (q[j] - a[j]) * k + (2 * a[j] - 5 * p[j] + 4 * q[j] - b[j]) * k * k + (3 * p[j] - a[j] - 3 * q[j] + b[j]) * k ** 3)));
});
const paires = c => c.reduce((P, v, i) => (i % 2 ? P.at(-1).push(v) : P.push([v]), P), []);
// Des roues qui s'engrènent (rayon proportionnel au nombre de dents) et les tâches qu'elles font tourner
export const engrenages = () => {
  const M = .124, P = [], fin = L => L.forEach(([x, y, z]) => P.push([x, y, z ?? .04, FIN]));
  const cache = (x, y, e, roue) => { const [a, b, , f, r] = P.at(-1); P.push([a, b, -.35, f, r], [x, y, -.35, e, roue]); };
  const roue = (x, y, n, phase, sens) => {
    const r = M * n / 2, axe = { x, y, v: sens / n }, L = [];
    for (let d = 0; d <= n; d++) for (const [g, h] of d < n ? [[-.33, -.62], [-.15, .56], [.15, .56], [.33, -.62]] : [[-.33, -.62], [-.15, .56]]) { // un peu plus d'un tour : le raccord ne se voit pas
      const a = phase + (d + g) * 2 * PI / n; L.push([x + Math.cos(a) * (r + h * M), y + Math.sin(a) * (r + h * M), .3, .78, axe]);
    }
    const anneau = (k, e) => { for (let i = 0; i <= 42; i++) { const a = phase + i / 40 * 2 * PI; L.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, .3, e, axe]); } };
    cache(L[0][0], L[0][1], .78, axe); P.push(...L.splice(0));
    if (n > 8) { anneau(.5, .78); cache(L[0][0], L[0][1], .78, axe); P.push(...L); }
  };
  const mot = (texte, x, y, k) => {
    const L = [], barres = []; let u = 0, colle = false;
    for (const c of texte) {
      const [t, l] = LETTRES[c];
      paires(t).slice(colle ? 1 : 0).forEach(p => L.push([x + (u + p[0] + p[1] * .12) * k, y + p[1] * k]));
      if (c === 'i') barres.push([[u + .5, 1.5], [u + .54, 1.58]]); if (c === 't') barres.push([[u + .2, 1.2], [u + .85, 1.28]]);
      u += l; colle = c === 'b';
    }
    return { L, barres: barres.map(b => b.map(([a, h]) => [x + a * k, y + h * k])) };
  };
  // Le mot, puis une flèche courbe vers sa roue
  const ecrire = (texte, x, y, k, fleche) => {
    const { L, barres } = mot(texte, x, y, k), F = passer([L.at(-1), ...fleche]), b = F.at(-1), a = F.at(-4), g = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (P.length) cache(...L[0], FIN);
    fin(passer(L)); fin(F.slice(1));
    for (const s of [1, -1]) fin([[b[0] - Math.cos(g + s * .55) * .2, b[1] - Math.sin(g + s * .55) * .2], b]);
    for (const [c, d] of barres) { cache(...c, FIN); fin([c, d]); }
  };
  // Une roue menée par une autre : à sa distance, un creux face à chaque dent, dans l'autre sens
  const menee = (m, a, n) => {
    const d = M * (m.n + n + .75) / 2, u = (a - m.phase) * m.n / (2 * PI);
    return { x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, n, phase: a + PI + (u + .5) * 2 * PI / n, sens: -m.sens };
  };
  const A = { x: -1.42, y: -.3, n: 16, phase: 0, sens: 1 }, B = menee(A, .56, 12), C = menee(B, -.62, 10), D = menee(A, -.52, 7);
  // Le pied d'une roue passe derrière elle et finit par son moyeu
  const moyeu = (g, sens) => { const L = []; for (let i = 0; i <= 24; i++) { const a = -PI / 2 + sens * i / 24 * 2 * PI; L.push([g.x + Math.cos(a) * .13, g.y + Math.sin(a) * .13, .06, .78]); } return L; };
  P.push([-2.5, SOL, undefined, 1], [A.x - .3, SOL, undefined, 1], [A.x, SOL, .06, 1], ...moyeu(A, 1));
  for (const g of [A, D, B, C]) roue(g.x, g.y, g.n, g.phase, g.sens);
  ecrire('relances', -2.5, 1.3, .23, [[-.66, 1.14], [-.9, 1.02], [-1.2, .92]]);
  ecrire('bilans', .95, 1.55, .23, [[2.42, 1.3], [1.95, 1.02], [1.1, .98]]);
  ecrire('alertes', .82, -1.44, .23, [[2.48, -1.2], [2.55, -.74], [2.2, -.42]]);
  const m = moyeu(D, -1); cache(m[0][0], m[0][1], .78);
  P.push(...m, [D.x, SOL, .06, 1], [D.x + .3, SOL, undefined, 1], [2.4, SOL, undefined, 1]);
  return P;
};
// Un nuage en réseau, relié par ses rayons à la Terre ; l'un d'eux arrive à Cotonou
export const COTE = [9.5, -4, 9.5, 4, 6, 4.3, 4.5, 6.3, 1.5, 6.2, -2, 4.8, -7.5, 4.4, -11, 6.5, -13.3, 9, -16.7, 12.5, -17.4, 14.7, -16.2, 19, -17, 21, -14.5, 26, -10, 29.5, -9.6, 32, -6, 35.8, -2, 35.1, 3, 36.9, 10, 37.2, 11, 34, 15, 32.3, 20, 31, 23, 32.6, 29, 31, 32.5, 31.2, 34, 27.7, 35.5, 24, 37.3, 20, 39.5, 15.5, 43, 12, 51, 11.8, 48, 5, 42, -4]; // longitude, latitude
export const nuage = () => {
  const P = [], pose = poser(P), R = 2.5, CY = -3.02, bord = Math.sqrt(R * R - (SOL - CY) ** 2), r = PI / 180;
  const lieu = (lon, lat) => { const a = (lon - 12) * r, b = lat * r, c = -30 * r; return [R * Math.cos(b) * Math.sin(a), CY + R * (Math.cos(c) * Math.sin(b) - Math.sin(c) * Math.cos(b) * Math.cos(a))]; };
  const visible = L => L.filter(p => p[1] > SOL + .05), g0 = Math.asin((SOL - CY) / R);
  pose([[-2.5, SOL], ...rond(0, CY, R, PI - g0, -(PI - 2 * g0)), [bord + .02, SOL]]);
  const K = .7, N = .72, n = (x, y) => [x * K, N + y * K];
  pose([[-.3, -.55], [-1.45, -.55], ...rond(-1.5, .1, .65, -PI / 2, -PI * .92), ...rond(-.75, .85, .75, PI * 1.05, -PI * .77), ...rond(.5, .95, .95, PI * .78, -PI * .83), ...rond(1.55, .15, .7, PI * .42, -PI * .92), [-.42, -.55]].map(p => n(...p)), 1, .26);
  // Le réseau : des points, et le fil qui va de l'un à l'autre
  const M = [[-1.62, .1], [-1.15, -.3], [-.95, .55], [-.3, 1.15], [-.35, .1], [.1, -.32], [.45, .75], [.75, 1.5], [1.15, .85], [.85, .05], [1.55, -.28], [1.8, .35]];
  pose([0, 1, 2, 0, 4, 1, 5, 4, 2, 3, 4, 6, 3, 7, 6, 8, 7, 8, 11, 9, 8, 6, 9, 5, 10, 9, 11, 10].map(i => n(...M[i])), .34, .16);
  for (const [x, y] of M) pose(rond(...n(x, y), .035), .5, .2);
  // Les rayons
  const BAS = N - .55 * K;
  for (const [x, lon, lat] of [[-.95, -40, 11], [-.62, -24, 30], [-.28, 2.4, 6.4], [.06, 12, 22], [.4, 32, 15], [.72, 50, 27], [.98, 64, 10]]) {
    const [a, b] = lieu(lon, lat); pose(trait().l(x, BAS).c(x, BAS - .3, a * .82, b + .55, a, b + .05).points, .4, .2); pose(rond(a, b, .05, PI / 2), .55, .14);
  }
  // La Terre : méridiens et côte d'Afrique
  for (const lon of [-52, -30, 54, 76]) pose(visible(Array.from({ length: 16 }, (_, i) => lieu(lon, i * 4))), .34, .04);
  pose(visible(COTE.reduce((L, v, i) => (i % 2 ? L.push(lieu(COTE[i - 1], v)) : 0, L), [])), .62, .1);
  pose([[bord, SOL], [2.4, SOL]]);
  return P;
};
const carton = () => {
  const O = [-1.6, -1.1, .2], q = ([x, y, z]) => [O[0] + x * 2.3 + z * 1.05, O[1] + y * 1.75 + z * .62, O[2] + z * .9];
  const aretes = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0], [.5, 1, 0], [.5, 1, 1], [1, 1, 1], [1, 0, 1], [1, 0, 0]];
  return [[-2.5, SOL, .3], [-1.9, SOL, .3], ...aretes.map(q), [1.1, SOL, .3]];
};
const oeil = () => trait().l(-2.6, SOL, -2.45, -.2).a(0, -1.75, 2.9, PI * .82, PI * .18).a(0, 1.65, 2.9, -PI * .18, -PI * .82)
  .l(-1.4, .55).a(0, -.05, .98, PI * .8, -PI * 1.3).a(0, -.05, .4, PI * .7, -PI * 1.45).l(.3, -1.3, .6, SOL).points;
const prise = () => trait().l(-2.6, SOL, -1.9, SOL).a(-1.45, -.85, .9, -PI / 2, PI * .5).a(-1.2, .5, .45, -PI / 2, -PI * 1.5).l(-.4, .95, .15, .95).points;
const un = () => trait().l(-9, -2.85, -2.45, -2.85, -2.3, -2.5, -2.3, .7, -.95, .7, .25, 1.75, .25, SOL, 2.4, SOL).points;
const deux = () => trait().l(-2.4, SOL, -2.3, .7, -1.1, .7).a(0, .7, 1.05, PI, -PI * .2).l(-1.1, SOL, 2.3, SOL).points;
const trois = () => trait().l(-2.4, SOL, -2.3, .95, -.95, .95).a(0, .95, .85, PI * .98, -PI * .45).l(-.15, .08).a(0, -.85, .95, PI * .5, -PI * .85).points;

export const METIERS = [noeud, bouclier, reseau, cerveau, engrenages, nuage, carton, oeil, prise];
export const ETAPES = [un, deux, trois];
