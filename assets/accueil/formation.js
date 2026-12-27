// Réseaux, IA, cloud et commerce : les constellations du ciel quittent leur place, se rassemblent et forment l'image du métier.
// Chaque trait d'une constellation devient un vrai trait de l'image (relevés dans traits.js), puis l'image s'allume.
window.Formation = (() => {
const TAU = Math.PI * 2, CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ARRIVE = 1.8, REPART = .7; // durées, en secondes
let graine = 7; const h = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const borne = v => v < 0 ? 0 : v > 1 ? 1 : v, doux = v => { v = borne(v); return v * v * (3 - 2 * v); };
const lueur = c => { const s = document.createElement('canvas'); s.width = s.height = 64; const q = s.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.14, c); r.addColorStop(.42, c + '40'); r.addColorStop(1, c + '00'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return s; };
const bleu = lueur('#8FCFFF'), or = lueur('#FFC75A');
// reste : part des traits qui demeure sur l'image une fois allumée
function forme(nom, reste) {
const { p: V, e: E } = window.TRAITS[nom], M = V.length / 2, m = E.length / 2;
const voisins = Array.from({ length: M }, () => []);
for (let i = 0; i < m; i++) { voisins[E[2 * i]].push([E[2 * i + 1], i]); voisins[E[2 * i + 1]].push([E[2 * i], i]); }
let g = 0, depart = null, calmee = 0; // g : 0 = constellations dans le ciel, 1 = tête formée

// Pose chaque constellation sur la tête : une étoile = un sommet, un trait = un trait, de proche en proche
function preparer(W, H, y0, t) {
  graine = 7;
  const pris = new Uint8Array(M), X = new Float32Array(M), Y = new Float32Array(M), R = new Float32Array(M).fill(1.1), attente = new Float32Array(M), astre = new Uint8Array(M), courbe = new Float32Array(M), lie = new Uint8Array(m), errants = [], P = new Float32Array(M), Q = new Float32Array(M), centres = [];
  const libre = (x, y) => { let b = -1, d = 1e9; for (let i = 0; i < M; i++) if (!pris[i]) { const q = (V[2 * i] - x) ** 2 + (V[2 * i + 1] - y) ** 2 - voisins[i].length * .004; if (q < d) { d = q; b = i; } } return b; };
  const figures = window.Ciel.figures(y0, t).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
  figures.forEach((f, k) => {
    const lien = f.p.map(() => []); f.e.forEach(([a, b]) => { lien[a].push(b); lien[b].push(a); });
    const pose = new Int32Array(f.p.length).fill(-1), retard = k / figures.length * .2, arc = (h() - .5) * .6;
    const poser = (s, v) => { pose[s] = v; pris[v] = 1; X[v] = f.x + f.p[s].x; Y[v] = f.y + f.p[s].y; R[v] = f.p[s].r; attente[v] = retard; courbe[v] = arc; astre[v] = s === f.v ? 2 : 1; };
    f.p.forEach((_, s0) => {
      if (pose[s0] >= 0) return; // place libre la plus éloignée des figures déjà posées
      let v0 = -1, loin = -1; for (let j = 0; j < 60; j++) { const i = h() * M | 0; if (pris[i]) continue; const d = centres.reduce((q, c) => Math.min(q, Math.hypot(c[0] - V[2 * i], c[1] - V[2 * i + 1])), 9); if (d > loin) { loin = d; v0 = i; } }
      if (v0 < 0) return; poser(s0, v0);
      const file = [s0];
      while (file.length) {
        const s = file.shift(), v = pose[s];
        for (const n of lien[s]) {
          if (pose[n] < 0) { const c = voisins[v].filter(([w]) => !pris[w]).sort((p, q) => voisins[q[0]].length - voisins[p[0]].length)[0], w = c ? c[0] : libre(V[2 * v], V[2 * v + 1]); if (w < 0) continue; poser(n, w); file.push(n); }
        }
      }
    });
    // d'abord la constellation voyage d'un bloc, en se resserrant, jusqu'à sa place dans la tête (P, Q) ; puis chaque étoile rejoint son sommet
    const mis = [...pose.keys()].filter(i => pose[i] >= 0); if (!mis.length) return;
    const cx = mis.reduce((q, i) => q + V[2 * pose[i]], 0) / mis.length, cy = mis.reduce((q, i) => q + V[2 * pose[i] + 1], 0) / mis.length, L = Math.max(...f.p.map(q => Math.hypot(q.x, q.y))) || 1; centres.push([cx, cy]);
    for (const i of mis) { P[pose[i]] = cx + f.p[i].x / L * .34; Q[pose[i]] = cy + f.p[i].y / L * .34; }
    for (const [a, b] of f.e) { const p = pose[a], q = pose[b]; if (p < 0 || q < 0) continue; const c = voisins[p].find(([w]) => w === q); if (c) lie[c[1]] = 1; else errants.push(p, q); }
  });
  // les sommets restants viennent de la poussière d'étoiles
  for (let i = 0; i < M; i++) if (!pris[i]) { X[i] = h() * W; Y[i] = h() * H; attente[i] = .1 + h() * .16; P[i] = V[2 * i]; Q[i] = V[2 * i + 1]; courbe[i] = (h() - .5) * .5; }
  const rang = Float32Array.from({ length: m }, h), phase = Float32Array.from({ length: M }, () => h() * TAU);
  depart = { X, Y, P, Q, w: new Float32Array(M), R, attente, astre, lie, errants, courbe, rang, phase, a: new Float32Array(M), b: new Float32Array(M), u: new Float32Array(M) };
}
// Avance vers la tête (vers = true) ou vers le ciel, à vitesse constante : l'effet se voit même si l'on défile vite
function avancer(vers, dt, W, H, y0, t) {
  if (CALME) { g = vers ? 1 : 0; return; }
  if (vers && g === 0) preparer(W, H, y0, t);
  g = borne(g + (vers ? dt / ARRIVE : -dt / REPART)); if (!g) depart = null;
  calmee = g === 1 ? Math.min(1, calmee + dt / 2) : Math.max(0, calmee - dt / .5);
}
const image = () => CALME ? g : doux((g - .74) / .26); // l'image s'allume sur les traits
const ciel = () => CALME ? 1 : Math.max(1 - borne(g / .06), calmee * .75); // les constellations parties manquent au ciel, puis d'autres se lèvent
function dessiner(x, cx, cy, S, force, t, calme) {
  if (!depart || force < .01) return;
  const { X, Y, P, Q, w, R, attente, astre, lie, errants, courbe, rang, phase, a, b, u } = depart, net = image(), v0 = borne(g / .06), F = force * v0;
  const lieu = [0, 0];
  function place(i, w, v) {
    const dx = cx + P[i] * S - X[i], dy = cy + Q[i] * S - Y[i], c = Math.sin(w * Math.PI) * courbe[i];
    lieu[0] = X[i] + dx * w - dy * c + (V[2 * i] - P[i]) * S * v; lieu[1] = Y[i] + dy * w + dx * c + (V[2 * i + 1] - Q[i]) * S * v;
  }
  for (let i = 0; i < M; i++) {
    w[i] = doux((g - .07 - attente[i]) / .33); const v = u[i] = doux((g - .33 - attente[i]) / .2); place(i, w[i], v); a[i] = lieu[0]; b[i] = lieu[1];
  }
  const voile = new Float32Array(M); for (let i = 0; i < M; i++) voile[i] = u[i] >= 1 ? 1 : u[i] + (1 - u[i]) * calme(a[i], b[i]);
  const discret = i => voile[i];
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  const trait = (p, q, l, k) => { if (k < .02 || !l) return; x.strokeStyle = `rgba(150,214,255,${k})`; x.beginPath(); x.moveTo(a[p], b[p]); x.lineTo(a[p] + (a[q] - a[p]) * l, b[p] + (b[q] - b[p]) * l); x.stroke(); };
  x.lineWidth = 1.15;
  for (let i = 0; i < errants.length; i += 2) { const p = errants[i], q = errants[i + 1]; trait(p, q, 1, .72 * F * (1 - Math.max(u[p], u[q])) * Math.min(discret(p), discret(q))); }
  for (let i = 0; i < m; i++) {
    const p = E[2 * i], q = E[2 * i + 1];
    if (lie[i]) { x.lineWidth = 1.3; trait(p, q, 1, .78 * F * (1 - (1 - reste) * net) * Math.min(discret(p), discret(q))); }
    else { x.lineWidth = 1; trait(p, q, doux((g - .52 - rang[i] * .2) / .12), .6 * F * (1 - (1 - reste * .9) * net)); }
  }
  // influx de sommet en sommet, une fois les traits tirés
  if (g > .6 && (reste || net < 1)) { x.globalAlpha = F * borne((g - .6) / .15) * (reste ? 1 : 1 - net); for (let i = 0; i < m; i += 19) { const s = (t * .55 + rang[i] * 5) % 2; if (s > 1) continue; const p = E[2 * i], q = E[2 * i + 1]; x.drawImage(bleu, a[p] + (a[q] - a[p]) * s - 8, b[p] + (b[q] - b[p]) * s - 8, 16, 16); } }
  for (let i = 0; i < M; i++) {
    const s = .8 + .2 * Math.sin(t * 1.7 + phase[i]), vol = Math.sin(w[i] * Math.PI), k = F * discret(i), r = (R[i] * (1 - u[i]) + 1.25 * u[i]) * (1 - .3 * net);
    if (vol > .05 && astre[i]) { place(i, Math.max(0, w[i] - .07), u[i]); x.globalAlpha = 1; x.lineWidth = 1.6; x.strokeStyle = `rgba(${astre[i] > 1 ? '255,206,110' : '150,214,255'},${.4 * vol * k})`; x.beginPath(); x.moveTo(a[i], b[i]); x.lineTo(lieu[0], lieu[1]); x.stroke(); }
    if (astre[i]) { const G = (astre[i] > 1 ? 17 : 5.5 + R[i] * 2.6) * s * (1 - .45 * net); x.globalAlpha = k * (astre[i] > 1 ? .95 : .7) * (1 - (.6 - reste * .9) * net); x.drawImage(astre[i] > 1 ? or : bleu, a[i] - G, b[i] - G, G * 2, G * 2); }
    x.globalAlpha = k * (astre[i] ? 1 : .35 + .5 * u[i]) * (1 - (.85 - reste * 1.6) * net); x.fillStyle = '#E2F3FF'; x.beginPath(); x.arc(a[i], b[i], r, 0, TAU); x.fill();
  }
  // éclair au moment où l'image s'allume
  const e = Math.sin(borne((g - .78) / .22) * Math.PI); if (e > .01) { const Q = S * 1.5, d = x.createRadialGradient(cx, cy, 0, cx, cy, Q); d.addColorStop(0, `rgba(120,200,255,${.3 * e * force})`); d.addColorStop(1, 'rgba(40,120,230,0)'); x.globalAlpha = 1; x.fillStyle = d; x.fillRect(cx - Q, cy - Q, Q * 2, Q * 2); }
  x.restore();
}
return { avancer, dessiner, image, ciel, lieu: [0, 0, 1, 1], get etat() { return g; } };
}
return Object.fromEntries(Object.keys(window.TRAITS).map(n => [n, forme(n, n === 'ia' ? .28 : 0)]));
})();
