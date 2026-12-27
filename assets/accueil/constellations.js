// Ciel du site : les vraies constellations (positions et éclats réels, voir ciel.js), une voie lactée et des étoiles filantes.
// Le même ciel sert derrière les métiers (neural.js) et sous toutes les autres sections (fond.js).
window.Ciel = (() => {
const TAU = Math.PI * 2, CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
let g = 20261227; const h = () => (g = (g * 16807) % 2147483647) / 2147483647;
const pli = (v, n) => ((v % n) + n) % n;
const PAL = {
  nuit: { lien: '132,204,255', point: '226,243,255', halo: '#8FCFFF', or: '#FFC75A', force: 1, poussiere: .8 },
  jour: { lien: '10,99,184', point: '10,86,164', halo: '#6DB8F2', or: '#E0A100', force: .62, poussiere: .34 },
  bleu: { lien: '7,70,140', point: '7,70,140', halo: '#FFFFFF', or: '#FFFFFF', force: .66, poussiere: .32 },
};
const rond = c => { const s = document.createElement('canvas'); s.width = s.height = 64; const q = s.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.12, c); r.addColorStop(.4, c + '44'); r.addColorStop(1, c + '00'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return s; };
const halo = {}; for (const k in PAL) halo[k] = [rond(PAL[k].halo), rond(PAL[k].or)];
let W = 0, H = 0, T = 0, figures = [], voies = {}, filante = null, prochaine = 4;
function semer(w, hh) {
  if (w === W && Math.abs(hh - H) < 90) return; W = w; H = hh; g = 20261227; voies = {}; figures = [];
  // une figure par case d'une grille irrégulière, toutes différentes
  const col = Math.max(1, Math.round(W / 430)), lar = W / col, pas = W < 700 ? 330 : 350, lig = Math.max(4, Math.ceil(H * 2.4 / pas)); T = lig * pas;
  const ordre = window.CIEL.map(c => [h(), c]).sort((a, b) => a[0] - b[0]).map(c => c[1]); let n = 0;
  for (let l = 0; l < lig; l++) for (let c = 0; c < col; c++) {
    const C = ordre[n++ % ordre.length], k = Math.min(9, (.62 + h() * .22) * Math.min(lar / C.l, pas / C.h)), a = (h() - .5) * .5, co = Math.cos(a) * k, si = Math.sin(a) * k, p = [];
    for (let i = 0; i < C.p.length; i += 3) p.push({ x: C.p[i] * co - C.p[i + 1] * si, y: C.p[i] * si + C.p[i + 1] * co, r: Math.max(.7, 3 - C.p[i + 2] * .48), m: C.p[i + 2], f: h() * TAU, v: .7 + h() * 1.6 });
    const e = []; for (let i = 0; i < C.e.length; i += 2) e.push([C.e[i], C.e[i + 1]]);
    let v = 0; p.forEach((q, i) => { if (q.m < p[v].m) v = i; });
    figures.push({ x: (c + .5 + (l % 2 ? .22 : -.12) + (h() - .5) * .2) * lar, y: (l + .5 + (h() - .5) * .3) * pas, z: .22 + h() * .16, p, e, v, f: h() * 6, R: Math.hypot(C.l, C.h) * k * .6 });
  }
}
// Poussière d'étoiles et voie lactée : dessinées une seule fois, puis déplacées
function voie(nom) {
  if (voies[nom]) return voies[nom]; const c = document.createElement('canvas'), r = Math.min(devicePixelRatio || 1, 1.5), Z = Math.round(H * 1.5); c.width = W * r; c.height = Z * r; const q = c.getContext('2d'); q.scale(r, r);
  g = 777; const P = PAL[nom], N = W * Z / 900;
  for (let i = 0; i < N; i++) {
    let X = h() * W, Y = h() * Z; const dense = i % 5 < 3; if (dense) { const u = h(); X = u * W; Y = Z * (.5 + .32 * Math.sin(u * TAU)) + (h() + h() + h() - 1.5) * Z * .2; }
    const s = .35 + h() ** 5 * 1.1; q.fillStyle = `rgba(${P.point},${(.18 + h() * .55) * P.poussiere})`; q.beginPath(); q.arc(X, pli(Y, Z), s, 0, TAU); q.fill();
  }
  if (nom === 'nuit') { q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const u = (i + h()) / 26, X = u * W, Y = Z * (.5 + .32 * Math.sin(u * TAU)), R = Z * (.1 + h() * .1), d = q.createRadialGradient(X, Y, 0, X, Y, R); d.addColorStop(0, i % 3 ? 'rgba(60,130,230,.055)' : 'rgba(150,110,220,.04)'); d.addColorStop(1, 'rgba(40,100,220,0)'); q.fillStyle = d; q.fillRect(X - R, Y - R, 2 * R, 2 * R); } }
  return voies[nom] = { c, Z };
}
// Constellations telles qu'elles sont dans le ciel à cet instant (tete-ciel.js les rassemble)
const figuresA = (y0, t) => figures.map(f => ({ p: f.p, e: f.e, v: f.v, x: f.x + Math.sin(t * .05 + f.f) * 8, y: pli(f.y - y0 * f.z + f.R, T) - f.R }));
function dessiner(x, nom, y0, t, calme, souris, force = 1, presence = 1) {
  const P = PAL[nom], F = P.force * force, V = voie(nom), d = pli(-y0 * .12, V.Z); if (F < .01) return;
  x.globalAlpha = force; for (const Y of [d - V.Z, d]) if (Y < H && Y + V.Z > 0) x.drawImage(V.c, 0, Y, W, V.Z); x.globalAlpha = 1;
  x.lineCap = 'round';
  if (presence > .01) for (const f of figures) {
    const Y0 = pli(f.y - y0 * f.z + f.R, T) - f.R, X0 = f.x + Math.sin(t * .05 + f.f) * 8; if (Y0 - f.R > H || Y0 + f.R < 0) continue;
    const X = i => X0 + f.p[i].x, Y = i => Y0 + f.p[i].y, k = f.p.map((_, i) => calme(X(i), Y(i)) * F * presence);
    // les traits se tirent d'étoile en étoile quand la figure monte dans la fenêtre
    const v = CALME ? 1 : Math.min(1, Math.max(0, (H * 1.02 - Y0) / (H * .34))) * f.e.length;
    f.e.forEach(([a, b], i) => {
      const u = Math.min(1, Math.max(0, v - i)); if (!u) return; const ax = X(a), ay = Y(a), dx = X(b) - ax, dy = Y(b) - ay, L = Math.hypot(dx, dy) || 1, ea = Math.min(.3, (f.p[a].r + 4) / L), eb = 1 - Math.min(.3, (f.p[b].r + 4) / L), fin = ea + (eb - ea) * u, m = Math.min(k[a], k[b]);
      x.strokeStyle = `rgba(${P.lien},${.66 * m})`; x.lineWidth = 1; x.beginPath(); x.moveTo(ax + dx * ea, ay + dy * ea); x.lineTo(ax + dx * fin, ay + dy * fin); x.stroke();
      const s = u < 1 ? fin : pli(t * .5 + f.f, f.e.length + 5) - i; // une lueur parcourt la figure
      if (!CALME && s > 0 && s < 1) { x.globalAlpha = m * (u < 1 ? 1 : Math.sin(s * Math.PI)); x.drawImage(halo[nom][0], ax + dx * s - 8, ay + dy * s - 8, 16, 16); x.globalAlpha = 1; }
    });
    f.p.forEach((p, i) => {
      const a = X0 + p.x, b = Y0 + p.y, s = CALME ? 1 : .78 + .22 * Math.sin(t * p.v + p.f), or = i === f.v;
      if (p.m < 3.2 || or) { const R = (or ? 17 : 7 + (3.2 - p.m) * 3.4) * (.8 + .2 * s); x.globalAlpha = k[i] * s; x.drawImage(halo[nom][or ? 1 : 0], a - R, b - R, R * 2, R * 2); x.globalAlpha = 1; }
      if (or && nom === 'nuit') { x.strokeStyle = `rgba(255,226,160,${.55 * k[i] * s})`; x.lineWidth = .8; x.beginPath(); x.moveTo(a - 13 * s, b); x.lineTo(a + 13 * s, b); x.moveTo(a, b - 13 * s); x.lineTo(a, b + 13 * s); x.stroke(); }
      x.fillStyle = `rgba(${P.point},${Math.min(1, 1.1 * k[i] * (p.m > 3.8 ? .7 * s : 1))})`; x.beginPath(); x.arc(a, b, p.r, 0, TAU); x.fill();
      if (souris) { const q = Math.hypot(a - souris[0], b - souris[1]); if (q < 170) { x.strokeStyle = `rgba(${P.lien},${(1 - q / 170) * .85 * k[i]})`; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(...souris); x.stroke(); } }
    });
  }
  if (nom === 'nuit' && !CALME) {
    if (!filante && t > prochaine) filante = { t, x: W * (.25 + Math.random() * .7), y: H * Math.random() * .45, l: 190 + Math.random() * 160 };
    if (filante) { const u = (t - filante.t) / 1.1; if (u > 1 || u < 0) { filante = null; prochaine = t + 7 + Math.random() * 8; } else { const a = filante.x - u * 520, b = filante.y + u * 230, L = filante.l * Math.sin(u * Math.PI), q = x.createLinearGradient(a, b, a + L * .915, b - L * .404); q.addColorStop(0, `rgba(255,255,255,${.9 * force * Math.sin(u * Math.PI)})`); q.addColorStop(1, 'rgba(140,200,255,0)'); x.strokeStyle = q; x.lineWidth = 1.8; x.beginPath(); x.moveTo(a, b); x.lineTo(a + L * .915, b - L * .404); x.stroke(); } }
  }
}
return { semer, dessiner, figures: figuresA };
})();
