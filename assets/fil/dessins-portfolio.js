// Portfolio : les dessins du fil, un par mur. Mêmes règles que dessins.js.
import { SOL, FIN, trait, poser, rond, cadre, decouper } from './dessins.js?v=20261231d';

const PI = Math.PI;
const ondes = (pose, x, y, rayons, vers = 0, e = .8) => { for (const r of rayons) pose(rond(x, y, r, vers + PI * .28, -PI * .56), e, .35); };

// Dix-huit sites sur le même réseau : deux usines, un routeur entre elles, seize boutiques en dessous
const boutiqueA = (pose, x, y) => {
  const w = .2, h = .25;
  pose([[x - w, y], [x - w, y + h], [x + w, y + h], [x + w, y], [x - w, y], [x - w, y + .02]], .46, .2);
  const store = trait().l(x - w, y + h).l(x - w + .03, y + h + .13).l(x + w - .03, y + h + .13).l(x + w, y + h);
  for (const k of [.5, -.17, -.83]) store.a(x + w * (k + .17), y + h, w / 3, 0, -PI);
  pose(store.points, .46, .24);
  pose([[x - .05, y], [x - .05, y + .15], [x + .05, y + .15], [x + .05, y]], .4, .2);
};
const usine = (pose, x, y, s) => {
  const p = (a, b) => [x + s * a, y + b], T = trait();
  T.points.push(p(-.95, 0), p(-.95, 1.05)); // toit en dents de scie
  for (let i = 0; i < 3; i++) T.points.push(p(-.95 + i * .42, .72), p(-.95 + i * .42, 1.05), p(-.53 + i * .42, .72));
  T.points.push(p(.31, .72), p(.31, 0));
  pose(T.points, 1, .34);
  pose([p(.45, 0), p(.5, 1.36), p(.72, 1.36), p(.77, 0)], 1, .34); pose([p(.48, 1.1), p(.74, 1.1)], .5, .3);
  pose([p(-.95, 0), p(.95, 0)], 1, .3);
  for (const i of [-.74, -.4, -.06]) pose(cadre(...[p(i - .1, .3), p(i + .1, .5)].flat()), .46, .24);
  pose(trait().l(...p(.61, 1.52)).c(...p(.4, 1.62), ...p(.72, 1.74), ...p(.56, 1.86)).points, .6, .3);
};
const sites = () => {
  const P = [], pose = poser(P), Y = .28, B = -.2;
  pose([[-2.5, SOL], [2.38, SOL]]);
  usine(pose, -1.5, Y, 1); usine(pose, 1.5, Y, -1);
  // Le routeur : un disque et ses quatre flèches
  pose(rond(0, .62, .44, -PI / 2, -2 * PI), 1, .36);
  for (const [a, sens] of [[0, 1], [PI / 2, -1], [PI, 1], [-PI / 2, -1]]) {
    const u = (d, l) => [Math.cos(a) * d - Math.sin(a) * l, .62 + Math.sin(a) * d + Math.cos(a) * l], [de, vers] = sens > 0 ? [.07, .32] : [.32, .07], f = (de - vers) * .42;
    pose([u(de, 0), u(vers, 0), u(vers + f, .1), u(vers, 0), u(vers + f, -.1)], .44, .3);
  }
  pose([[-.55, .62], [-.45, .62]], .8); pose([[.45, .62], [.55, .62]], .8);
  pose([[0, .18], [0, B]], .8, .3); pose([[-2.2, B], [2.15, B]], .8, .3);
  const hautes = Array.from({ length: 8 }, (_, i) => -2.2 + i * .58);
  for (const x of hautes) { pose([[x, B], [x, -.47]], .46, .2); boutiqueA(pose, x, -.88); }
  for (const x of hautes) { pose([[x + .29, B], [x + .29, -1.32]], .46, .1); }
  hautes.forEach(x => boutiqueA(pose, x + .29, SOL + .02));
  pose([[2.2, SOL], [2.4, SOL]]);
  return P;
};

// La bascule : l'ancienne baie se vide, la nouvelle se remplit, deux jours du calendrier sont entourés
const baie = (pose, x, l, h, rangs) => {
  const b = SOL + .02; pose([[x - l, b], [x - l, b + h], [x + l, b + h], [x + l, b], [x + l, b + .2], [x - l, b + .2]], 1.1, .34);
  const pas = (h - .36) / rangs.length;
  rangs.forEach((plein, i) => {
    const y = b + .3 + i * pas, g = x - l + .12, d = x + l - .12, k = pas - .1;
    if (!plein) { for (const e of [g, d]) pose([[e, y + .02], [e + (e < x ? .1 : -.1), y + .02]], .5, .2); return; }
    pose(cadre(g, y, d, y + k), .7, .24);
    if (plein === 1) { for (const u of [.12, .32, .52]) pose(cadre(g + u, y + k * .28, g + u + .12, y + k * .72), .42, .2); }
    if (plein === 2) for (let u = .1; u < d - g - .26; u += .15) pose(cadre(g + u, y + k * .35, g + u + .07, y + k * .68), .4, .2);
    if (plein === 3) { pose([[g + .1, y + k * .5], [g + .6, y + k * .5]], .5, .2); }
    pose(rond(d - .12, y + k / 2, .035), .5, .2);
  });
};
const salles = () => {
  const P = [], pose = poser(P);
  pose([[-2.5, SOL], [2.38, SOL]]);
  baie(pose, -1.62, .62, 2.3, [1, 0, 0, 0, 0]);
  baie(pose, 1.5, .72, 3.1, [1, 1, 3, 2, 2, 3]);
  // Trois câbles quittent l'ancienne baie et arrivent dans la nouvelle
  [[-.36, .1, .98], [-.72, -.3, .5], [-1.0, -.62, .02]].forEach(([y0, y1, y2], i) => pose(trait().l(-1.5, y0).c(-.9, y0 - .1, -.75, y1 - .55, -.1, y1 - .3).c(.4, y1 - .1, .45, y2, .9, y2).points, .8, .5 - i * .05));
  // Le serveur en route
  pose(cadre(-.72, -1.38, .32, -1.02), .9, .5); pose([[-.6, -1.2], [-.22, -1.2]], .5, .44); pose(rond(.16, -1.2, .04), .5, .44);
  pose([[-.44, -1.52], [.14, -1.52], [.02, -1.44], [.14, -1.52], [.02, -1.6]], .6, .4);
  // Le calendrier : samedi et dimanche entourés
  const X = -.62, Y = .72; pose(cadre(X - .95, Y, X + .95, Y + 1.2), .95, .3); pose([[X - .95, Y + .92], [X + .95, Y + .92]], .7, .26);
  for (const u of [-.55, .55]) pose([[X + u, Y + 1.06], [X + u, Y + 1.34]], .8, .4);
  for (let i = 0; i < 7; i++) for (const j of [0, 1]) { const x = X - .76 + i * .253, y = Y + .22 + j * .42; if (j === 0 && i > 4) { pose(rond(x, y, .1, PI / 2), .62, .32); } else pose([[x - .05, y], [x + .05, y]], .46, .16); }
  pose([[2.2, SOL], [2.4, SOL]]);
  return P;
};

// Le laboratoire : la machine qui attaque, le pare-feu entre deux zones, le domaine et l'œil qui surveille
const labo = () => {
  const P = [], pose = poser(P);
  pose([[-2.5, SOL], [-.36, SOL]]);
  // Portable et son invite de commande
  pose([[-2.24, -1.1], [-2.24, .2], [-.98, .2], [-.98, -1.1], [-2.24, -1.1], [-2.4, -1.42], [-.82, -1.42], [-.98, -1.1]], 1, .34);
  pose([[-2.02, -.18], [-1.8, -.36], [-2.02, -.54]], .8, .26); pose([[-1.66, -.56], [-1.38, -.56]], .8, .26);
  // Trois essais : deux s'arrêtent au mur, le troisième est vu
  for (const [y, d] of [[.02, .12], [-.36, -.12], [-.74, .12]]) pose([[-.86, y], [-.74, y + d], [-.62, y - d], [-.5, y]], .7, .3);
  // Le pare-feu
  const G = -.36, D = .3, HM = 1.05, R = 8, r = (HM - SOL) / R;
  pose([[G, SOL], [G, HM], [D, HM], [D, SOL]], 1, .4);
  for (let i = 1; i < R; i++) pose([[G, SOL + i * r], [D, SOL + i * r]], .5, .38);
  for (let i = 0; i < R; i++) for (const x of i % 2 ? [G + .33] : [G + .16, G + .5]) pose([[x, SOL + i * r], [x, SOL + (i + 1) * r]], .5, .38);
  // L'œil, au-dessus
  const e = trait().l(-1.0, 1.62).c(-.55, 2.16, .5, 2.16, .95, 1.62).c(.5, 1.12, -.55, 1.12, -1.0, 1.62); pose(e.points, 1, .36);
  pose(rond(-.02, 1.63, .3, PI / 2), .9, .34); pose(rond(-.02, 1.63, .1, PI / 2), .8, .34);
  // Le domaine : le triangle, puis serveurs et comptes qui en dépendent
  pose([[1.4, 1.02], [.92, .22], [1.88, .22], [1.4, 1.02], [1.38, .99]], 1, .34);
  for (const [x, y] of [[1.4, .72], [1.2, .38], [1.6, .38]]) pose(rond(x, y, .06), .6, .28);
  pose([[1.4, .22], [1.4, -.14]], .7, .26); pose([[.78, -.36], [.78, -.14], [2.02, -.14], [2.02, -.36]], .7, .26); pose([[1.4, -.14], [1.4, -.36]], .7, .26);
  for (const x of [.78, 1.4, 2.02]) { pose(cadre(x - .22, -.68, x + .22, -.36), .7, .24); pose([[x - .1, -.52], [x + .1, -.52]], .46, .2); pose([[x, -.68], [x, -.88]], .6, .22); pose(rond(x, -1.04, .13, PI / 2), .7, .24); pose(rond(x, -1.5, .24, 0, PI, .26), .7, .24); }
  pose([[D, SOL], [2.4, SOL]]);
  return P;
};

// Le pylône : là où tout a commencé, deux sites reliés par la radio et la fibre
const treillis = (pose, x, bas, haut, l0, l1, n, e = 1) => {
  const g = k => [x - (l0 + (l1 - l0) * k), bas + (haut - bas) * k], d = k => [x + (l0 + (l1 - l0) * k), bas + (haut - bas) * k];
  pose([g(0), g(1), d(1), d(0)], e, .36);
  const niveaux = Array.from({ length: n + 1 }, (_, i) => 1 - Math.pow(1 - i / n, 1.35)), zig = [], zag = [];
  niveaux.forEach((k, i) => { zig.push(i % 2 ? d(k) : g(k)); zag.push(i % 2 ? g(k) : d(k)); });
  pose(zig, e * .55, .3); pose(zag, e * .55, .3); for (const k of niveaux.slice(1, -1)) pose([g(k), d(k)], e * .55, .3);
};
const pylone = () => {
  const P = [], pose = poser(P), X = -1.1;
  pose([[-2.5, SOL], [2.38, SOL]]);
  treillis(pose, X, SOL, 1.45, .72, .13, 6); pose([[X, 1.45], [X, 1.98]], .8, .36);
  // Paraboles et ondes
  pose(rond(X + .42, .98, .25, 0, 2 * PI, .3), .9, .44); pose(rond(X + .42, .98, .06), .7, .5); pose([[X + .2, .98], [X + .1, .98]], .8, .36);
  pose(rond(X - .4, .55, .2, 0, 2 * PI, .24), .8, .44); pose([[X - .2, .55], [X - .1, .55]], .7, .36);
  ondes(pose, X + .5, .98, [.42, .66, .9]); ondes(pose, X, 1.98, [.2, .38], PI / 2, .7);
  // Le deuxième site, plus loin
  treillis(pose, 1.42, -.62, .92, .3, .07, 4, .8); pose(rond(1.12, .7, .15, 0, 2 * PI, .19), .7, .42); ondes(pose, 1.06, .7, [.28, .46], PI, .7);
  pose([[.78, SOL], [.78, -.62], [2.1, -.62], [2.1, SOL]], 1, .34); pose([[.66, -.62], [2.22, -.62]], .9, .34);
  for (const x of [1.02, 1.42, 1.82]) pose(cadre(x - .11, -1.08, x + .11, -.82), .5, .24);
  pose([[1.28, SOL], [1.28, -1.32], [1.56, -1.32], [1.56, SOL]], .7, .26);
  // La fibre, entre les deux
  pose(trait().l(X + .5, SOL + .34).c(-.2, SOL + .75, .3, SOL + .1, .78, SOL + .34).points, .8, .4); for (const [x, y] of [[-.24, -1.2], [.1, -1.3]]) pose(rond(x, y, .1), .5, .46);
  pose([[2.2, SOL], [2.4, SOL]]);
  return P;
};

export const ACCUEIL = [sites, salles, labo, pylone];
export const PROFIL = [pylone, sites, salles, labo];
