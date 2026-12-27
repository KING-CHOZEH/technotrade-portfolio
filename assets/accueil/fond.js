// Fond vivant du site : le ciel de constellations (constellations.js), quelques pistes de circuit et leurs influx lumineux.
// Il passe sur toutes les sections, change de couleur avec elles et s'adoucit derrière les textes.
{
const cv = document.getElementById('fond'), x = cv.getContext('2d');
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
let s = 20261227; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
const NUIT = { lien: '120,200,255', point: '205,236,255', halo: '#7CC4F5', piste: '70,150,230', force: 1 };
const PAL = {
  nuit: NUIT,
  jour: { lien: '10,99,184', point: '10,99,184', halo: '#58AEF0', piste: '10,99,184', force: .62 },
  bleu: { lien: '7,78,147', point: '7,78,147', halo: '#FFFFFF', piste: '7,78,147', force: .7 },
  dore: { lien: '168,108,0', point: '128,80,0', halo: '#FFC93C', piste: '176,116,0', force: .7 },
  or: { lien: '110,66,0', point: '90,54,0', halo: '#FFF1BF', piste: '120,72,0', force: .6 },
};
const halo = {};
for (const k in PAL) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, k === 'nuit' ? '#fff' : PAL[k].halo); r.addColorStop(.18, PAL[k].halo); r.addColorStop(1, PAL[k].halo + '00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); halo[k] = c;
}
let W, H, pistes = [], zones = [], t = 0, avant = 0, raf = 0, souris = null;
function semer() {
  const r = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
  Ciel.semer(W, H); s = 20261227; const n = Math.round(Math.min(46, W * H / 30000) + 6);
  pistes = Array.from({ length: Math.round(n * .2) }, () => {
    const d = h() < .5 ? 1 : -1, p = [[0, 0]]; let a = 0, b = 0;
    for (let i = 0; i < 3; i++) { a += d * (60 + h() * 150); p.push([a, b]); const v = 14 + h() * 44; a += d * v; b += h() < .5 ? v : -v; p.push([a, b]); }
    a += d * 70; p.push([a, b]); let L = 0; const c = [0]; for (let i = 1; i < p.length; i++) c.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { x: h(), y: h(), z: .4, p, c, L, f: h() * 7, v: 70 + h() * 80 };
  });
  demande();
}
const pli = (v, n) => ((v % n) + n) % n;
// Derrière un texte, le fond baisse d'intensité
const calme = (a, b) => { let k = 1; for (const z of zones) { const dx = Math.max(z.left - a, 0, a - z.right), dy = Math.max(z.top - b, 0, b - z.bottom); k = Math.min(k, .2 + .8 * Math.min(1, Math.hypot(dx, dy) / 70)); } return k; };
function peindre(nom) {
  const c = PAL[nom], E = H * 1.35, y0 = scrollY, F = c.force;
  x.lineWidth = 1.1;
  for (const p of pistes) {
    const X = p.x * W, Y = pli(p.y * E - y0 * p.z, E) - H * .17, k = calme(X + p.p[3][0], Y + p.p[3][1]) * F;
    x.strokeStyle = `rgba(${c.piste},${.2 * k})`; x.beginPath(); p.p.forEach((q, i) => i ? x.lineTo(X + q[0], Y + q[1]) : x.moveTo(X, Y)); x.stroke();
    const fin = p.p.at(-1); x.fillStyle = `rgba(${c.point},${.7 * k})`; x.beginPath(); x.arc(X + fin[0], Y + fin[1], 2.2, 0, TAU); x.fill();
    const m = pli(t * p.v + p.f * 130, p.L * 1.6);
    for (let j = 0; j < 9; j++) { const l = m - j * 6; if (l < 0 || l > p.L) continue; let i = 1; while (p.c[i] < l) i++; const u = (l - p.c[i - 1]) / (p.c[i] - p.c[i - 1]), a = X + p.p[i - 1][0] + (p.p[i][0] - p.p[i - 1][0]) * u, b = Y + p.p[i - 1][1] + (p.p[i][1] - p.p[i - 1][1]) * u, R = j ? 5 - j * .4 : 11; x.globalAlpha = (1 - j / 9) * calme(a, b) * Math.min(1, F * 1.3); x.drawImage(halo[nom], a - R, b - R, R * 2, R * 2); }
    x.globalAlpha = 1;
  }
  Ciel.dessiner(x, nom, y0, t, calme, souris);
}
// Symboles des métiers et nom de l'entreprise, tracés en lumière et en neurones
const [GRAND, PETIT] = (document.querySelector('[data-mot]').dataset.mot || 'TechnoTrade|ALLIANCE').split('|'), BLANC = GRAND === 'TechnoTrade' ? 'Techno' : GRAND;
const MOT = (() => {
  const c = document.createElement('canvas'); c.width = 1100; c.height = 350; const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '700 180px "Inter Tight",Inter,sans-serif'; const l = g.measureText(GRAND).width; g.font = `700 ${Math.min(215, Math.floor(180 * 1060 / l))}px "Inter Tight",Inter,sans-serif`;
  g.textBaseline = 'middle'; const tl = g.measureText(GRAND).width, x0 = 550 - tl / 2, or = x0 + g.measureText(BLANC).width;
  g.fillStyle = '#EAF7FF'; g.fillText(BLANC, x0, 116); g.fillStyle = '#F5B301'; g.fillText(GRAND.slice(BLANC.length), or, 116);
  // « ALLIANCE » en blanc entre deux traits, comme sur le logo
  g.fillStyle = '#EAF7FF'; g.font = '600 74px "Inter Tight",Inter,sans-serif'; const mots = [...PETIT], e = 30, la = mots.reduce((a, m) => a + g.measureText(m).width + e, -e); let q = 550 - la / 2;
  for (const m of mots) { g.fillText(m, q, 286); q += g.measureText(m).width + e; }
  g.fillRect(x0 + 8, 281, 550 - la / 2 - 42 - x0, 7); g.fillRect(550 + la / 2 + 34, 281, 550 - la / 2 - 42 - x0, 7);
  const d = g.getImageData(0, 0, 1100, 350).data, P = [], semis = (y0, y1, pas, jeu, bas) => { for (let y = y0; y < y1; y += pas) for (let q = 4; q < 1100; q += pas) { const a = q + (h() - .5) * jeu, b = y + (h() - .5) * jeu; if (d[((b | 0) * 1100 + (a | 0)) * 4 + 3] > 128) P.push([a, b, h() * TAU, !bas && a > or, h() < (bas ? .02 : .05), bas]); } };
  semis(4, 226, 8, 5, 0); semis(236, 346, 4.6, 1.6, 1);
  const liens = []; P.forEach((p, i) => { let n = 0; const m = p[5] ? 7 : 12.5; for (let j = i + 1; j < P.length && n < 3; j++) if (P[j][5] === p[5] && Math.hypot(p[0] - P[j][0], p[1] - P[j][1]) < m) { liens.push([i, j]); n++; } });
  return { P, liens, c };
});
let mot = null; document.fonts.load('700 180px "Inter Tight"').finally(() => { mot = MOT(); demande(); });
const elMot = document.querySelector('[data-mot]'), syms = [...document.querySelectorAll('[data-sym]')];
function dessinerMot() {
  const r = elMot.getBoundingClientRect(); if (!mot || r.bottom < 0 || r.top > H) return;
  const k = Math.min(r.width / 1100, r.height / 350), X = r.left + (r.width - 1100 * k) / 2, Y = r.top + (r.height - 350 * k) / 2;
  const v = CALME ? 1 : Math.min(1, Math.max(0, (H - r.top) / (r.height + 90))), net = v ** 6;
  x.globalAlpha = net * .3; x.drawImage(mot.c, X, Y, 1100 * k, 350 * k); x.globalAlpha = net;
  for (const or of [false, true]) {
    x.strokeStyle = or ? 'rgba(245,179,1,.75)' : 'rgba(150,215,255,.7)'; x.lineWidth = Math.max(.7, 1.5 * k); x.beginPath();
    for (const [a, b] of mot.liens) { const p = mot.P[a], q = mot.P[b]; if (p[3] === or) { x.moveTo(X + p[0] * k, Y + p[1] * k); x.lineTo(X + q[0] * k, Y + q[1] * k); } } x.stroke();
  }
  x.globalAlpha = 1; let n = 0;
  const onde = pli(t * 260, 1700);
  for (const p of mot.P) { const e = poser(v, ++n), q = e * (120 + n * 37 % 420) * (p[5] ? .6 : 1), a = X + p[0] * k + Math.cos(p[2]) * q, b = Y + p[1] * k + Math.sin(p[2]) * q * .6, v2 = Math.max(0, 1 - Math.abs(p[0] - onde) / 90); x.fillStyle = p[3] ? '#FFD36B' : '#EAF7FF'; x.beginPath(); x.arc(a, b, ((p[5] ? 1.5 : 1.7) + v2 * 1.6) * k + .25, 0, TAU); x.fill(); if (p[4]) { const R = (13 + 4 * Math.sin(t * 1.6 + p[2]) + v2 * 10) * k; x.drawImage(halo[p[3] ? 'or' : 'nuit'], a - R, b - R, R * 2, R * 2); } }
}
// 0 : neurones dispersés, 1 : forme assemblée. Suit l'arrivée du dessin dans la fenêtre.
const assemblage = r => { const v = CALME ? 1 : Math.min(1, Math.max(0, (H - r.top - r.height * .25) / (H * .5))); return v; };
const poser = (v, n) => { const d = (n * .618) % 1, u = Math.min(1, Math.max(0, v * 1.7 - d * .7)); return 1 - u * u * (3 - 2 * u); };
const IMG = { cloud: 'nuage', network: 'reseau' };
// Le bouclier de la cybersécurité, celui des cinq métiers (assets/accueil/neural.js) : neurones, liens et serrure, en or, comme le logo
const BOUCLIER = (() => {
  const L = 0.8, hasard = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(20261227), signe = () => hasard() < .5 ? -1 : 1, flou = () => (hasard() + hasard() + hasard() - 1.5) * .8;
  const large = y => y < -.1 ? L : L * Math.pow(Math.max(0, Math.cos((y + .1) / 1.1 * Math.PI / 2)), .7), creux = (a, b) => -.3 * Math.max(0, 1 - a * a / (L * L)) * (.55 + .45 * (1 - b * b));
  const P = Array.from({ length: 760 }, () => {
    const r = hasard(); let a, b, z = 0;
    if (r < .5) {
      if (hasard() < .24) { a = (hasard() * 2 - 1) * L; b = -1; } else { b = -1 + 2 * hasard() ** .8; a = large(b) * signe(); }
      if (r > .35) { a *= .8; b = -.08 + (b + .08) * .8; }
      a += flou() * .02; b += flou() * .02; z = (hasard() - .5) * .12;
    } else if (r < .68) {
      if (hasard() < .5) { const g = hasard() * TAU, d = .19 * Math.sqrt(hasard()); a = Math.cos(g) * d; b = -.26 + Math.sin(g) * d; } else { const h = hasard(); b = -.14 + h * .5; a = (hasard() * 2 - 1) * (.07 + h * .07); }
      z = -.07;
    } else do { a = (hasard() * 2 - 1) * L; b = hasard() * 2 - 1; } while (Math.abs(a) > large(b));
    return { a, b: b + .02, z: z + creux(a, b), r: .7 + hasard() * 1.1, f: hasard() * TAU, vif: r >= .68 ? hasard() < .1 : r < .5 && hasard() < .055 };
  });
  const liens = []; P.forEach((p, i) => { let n = 0; for (let j = i + 1; j < P.length && n < 3; j++) { const q = P[j]; if (Math.hypot(p.a - q.a, p.b - q.b, p.z - q.z) < .13) { liens.push([i, j]); n++; } } });
  return { P, liens };
})();
function dessinerBouclier(e) {
  const nom = 'dore';
  const r = e.getBoundingClientRect(), S = Math.min(r.width / 1.72, r.height / 2.12), X = r.left + r.width / 2, Y = r.top + r.height / 2, c = PAL[nom], g = Math.sin(t * .5) * .38, C = Math.cos(g), Z = Math.sin(g), v = assemblage(r), net = v ** 4;
  const place = (a, b, z) => { const n = a * Z + z * C, k = 3.4 / (3.4 + n); return [X + (a * C - z * Z) * S * k, Y + b * S * k]; };
  const trace = l => l.forEach((p, i) => i ? x.lineTo(...place(...p)) : x.moveTo(...place(...p)));
  const [bord, dedans, serrure] = SYMBOLES.shield;
  // la matière : un cadre en or poli, dont le reflet suit la rotation, et une plaque dorée translucide
  const d = Z * S * .9, metal = x.createLinearGradient(X - S * .85 + d, Y - S, X + S * .85 + d, Y + S), plaque = x.createLinearGradient(0, Y - S, 0, Y + S), A = S * 1.75;
  for (const [k, m] of [[0, '#F2B411'], [.2, '#D89A08'], [.36, '#FFE48F'], [.46, '#FFC928'], [.68, '#C98A02'], [.84, '#FFD24A'], [1, '#DB9C06']]) metal.addColorStop(k, m);
  plaque.addColorStop(0, 'rgba(255,240,190,.72)'); plaque.addColorStop(1, 'rgba(250,190,24,.7)');
  x.globalAlpha = net * .3; x.drawImage(halo[nom], X - A, Y - A, A * 2, A * 2); x.globalAlpha = net;
  x.beginPath(); trace(dedans); x.fillStyle = plaque; x.fill();
  x.beginPath(); trace(bord); x.closePath(); trace(dedans); x.closePath(); x.fillStyle = metal; x.fill('evenodd');
  x.beginPath(); trace(serrure); x.fillStyle = metal; x.fill();
  // les neurones rejoignent leur place, puis se relient
  const Q = BOUCLIER.P.map((p, i) => { const [a, b] = place(p.a, p.b, p.z), k = poser(v, i), q = k * (170 + i * 37 % 280), h = i * 2.4 + k * 1.6; return [a + Math.cos(h) * q, b + Math.sin(h) * q, k]; });
  x.globalAlpha = 1; x.lineWidth = .8; x.strokeStyle = `rgba(${c.lien},${.46 * v ** 2})`; x.beginPath();
  for (const [i, j] of BOUCLIER.liens) if (Q[i][2] < .25 && Q[j][2] < .25) { x.moveTo(Q[i][0], Q[i][1]); x.lineTo(Q[j][0], Q[j][1]); } x.stroke();
  x.lineJoin = x.lineCap = 'round'; x.beginPath(); trace(bord); trace(dedans); trace(serrure);
  for (const [w, k] of [[10, 'rgba(245,179,1,.16)'], [3, '#A86E00'], [1.1, '#FFE9A6']]) { x.globalAlpha = net; x.lineWidth = w; x.strokeStyle = k; x.stroke(); }
  // une onde de lumière descend le bouclier et ravive les neurones qu'elle touche
  const onde = CALME ? 9 : -1.4 + (t * .42 % 3.6), taille = Math.max(.75, S / 165);
  for (const [i, p] of BOUCLIER.P.entries()) if (p.vif || Math.abs(p.b - onde) < .05 && i % 3 === 0) { const R = (p.vif ? 11 + 4 * Math.sin(t * 1.5 + p.f) : 7) * taille; x.globalAlpha = (1 - Q[i][2] * .6) * (p.vif ? .72 : .6); x.drawImage(halo[nom], Q[i][0] - R, Q[i][1] - R, R * 2, R * 2); }
  x.globalAlpha = 1; x.fillStyle = `rgba(${c.point},.92)`; x.beginPath();
  for (const [i, p] of BOUCLIER.P.entries()) { const R = p.r * taille * (p.vif ? 1.7 : 1) + .15, [a, b] = Q[i]; x.moveTo(a + R, b); x.arc(a, b, R, 0, TAU); } x.fill();
}
function dessinerSymbole(e, nom) {
  const r = e.getBoundingClientRect(); if (!r.width || r.bottom < -200 || r.top > H) return;
  if (e.dataset.sym === 'shield') { dessinerBouclier(e); return; }
  if (IMG[e.dataset.sym]) {
    const n = IMG[e.dataset.sym], p = FORMES[n].p, S = Math.min(r.width / 1.25, r.height) / 2, X = r.left + r.width / 2, Y = r.top + r.height / 2, v = assemblage(r), net = v ** 4, c = PAL[nom];
    Metiers.dessiner(x, n, X, Y, S, net * (nom === 'nuit' ? .95 : .8), CALME ? null : t, halo[nom], nom !== 'nuit');
    for (let i = 0; i < 620; i += 2) { const k = poser(v, i), g = i * 2.4, q = k * (160 + i * 37 % 260); x.fillStyle = `rgba(${c.point},${(1 - k * .55) * (1 - net * .55)})`; x.beginPath(); x.arc(X + p[i] * S + Math.cos(g) * q, Y + p[i + 1] * S + Math.sin(g) * q, 1.7, 0, TAU); x.fill(); }
    return;
  }
  const S = Math.min(r.width, r.height) * .5, X = r.left + r.width / 2, Y = r.top + r.height / 2, c = PAL[nom], a = Math.sin(t * .5) * .38, C = Math.cos(a), Z = Math.sin(a), v = assemblage(r), net = v ** 5;
  const L = window.SYMBOLES[e.dataset.sym].map(l => l.map(([u, w, z]) => { const n = u * Z + z * C, p = 3.4 / (3.4 + n); return [X + (u * C - z * Z) * S * p, Y + w * S * p]; }));
  x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (const l of L) l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p));
  for (const [w, o] of [[9, .1], [3.6, .24], [1.4, .95]]) { x.lineWidth = w; x.strokeStyle = `rgba(${w > 2 ? c.lien : c.point},${o * net})`; x.stroke(); }
  let n = 0;
  L.forEach((l, i) => {
    for (let j = 0; j < l.length; j += 4) { const k = poser(v, ++n), g = n * 2.4, q = k * (160 + n * 37 % 260), a = l[j][0] + Math.cos(g) * q, b = l[j][1] + Math.sin(g) * q; x.fillStyle = `rgba(${c.point},${1 - k * .55})`; x.beginPath(); x.arc(a, b, 2, 0, TAU); x.fill(); if (n % 9 === 0) x.drawImage(halo[nom], a - 9, b - 9, 18, 18); }
    if (net > .5 && l.length > 5) { const p = l[Math.floor(pli(t * .22 + i * .37, 1) * (l.length - 1))]; x.drawImage(halo[nom], p[0] - 11, p[1] - 11, 22, 22); }
  });
}
const textes = [...document.querySelectorAll('h1,h2,.mots p,.faits,.lead,.acte.ici,.actes,.carte,.rapport,.film figure,.duo>div,.gages article,.trajet li,.apps ul,.kreno,form,.qa,.tel figure,.sym,.mot,.piliers li,.cases li,.plan,.chaine,.reglages,.veille,.alertes,.points,.formule p,.accord p,.tarifs li,.ailleurs,.sommaire,.res,.mois,.tri,.noeuds a,.chiffres li,.fiche,.bascule,.oeuvre,.terminal,.explique,.source,.ligne li,.encours li,.badges li,.etudes>div,.langues li,.resultat,footer .pied a,footer .pied span,footer .pied p')];
const bandes = [...document.querySelectorAll('main>section,footer')];
function image() {
  x.clearRect(0, 0, W, H);
  zones = textes.map(e => e.getBoundingClientRect()).filter(r => r.width && r.bottom > -80 && r.top < H + 80);
  const nuit = false;
  const cadres = bandes.map(b => b.getBoundingClientRect());
  for (const [i, b] of bandes.entries()) {
    // les sections se chevauchent : chacune s'arrête où la suivante commence
    const r = cadres[i], a = Math.max(0, r.top), z = Math.min(H, r.bottom, cadres[i + 1]?.top ?? H); if (z <= a) continue;
    const nom = nuit ? 'nuit' : b.classList.contains('jour') ? 'jour' : b.matches('.bleu,.ciel') ? 'bleu' : 'nuit';
    x.save(); x.beginPath(); x.rect(0, a, W, z - a); x.clip(); peindre(nom); for (const e of syms) if (b.contains(e)) dessinerSymbole(e, nom); if (b.contains(elMot)) dessinerMot();
    if (!nuit) { // le ciel s'estompe aux jonctions, là où les couleurs se fondent
      x.globalCompositeOperation = 'destination-out';
      for (const [y, l] of [[r.top, 90], [cadres[i + 1]?.top ?? 1e6, -190]]) { const d = x.createLinearGradient(0, y, 0, y + l); d.addColorStop(0, '#000'); d.addColorStop(1, 'transparent'); x.fillStyle = d; x.fillRect(0, Math.min(y, y + l), W, Math.abs(l)); }
    }
    x.restore();
  }
}
// Un clic envoie une onde dans le réseau
const ondes = [];
if (!CALME) addEventListener('pointerdown', e => { ondes.push([e.clientX, e.clientY + scrollY, t]); if (ondes.length > 4) ondes.shift(); demande(); }, { passive: true });
function dessinerOndes() {
  for (const [a, b, n] of ondes) {
    const v = (t - n) / .95; if (v >= 1 || v < 0) continue; const R = 12 + 210 * (1 - (1 - v) ** 3), o = (1 - v) ** 1.6, y = b - scrollY;
    x.strokeStyle = `rgba(90,180,255,${.55 * o})`; x.lineWidth = 1.4; x.beginPath(); x.arc(a, y, R, 0, TAU); x.stroke(); x.globalAlpha = o; x.beginPath();
    for (let i = 0; i < 12; i++) { const g = i * 2.399 + n, r = R * (.62 + .38 * ((i * .618) % 1)), c = a + Math.cos(g) * r, d = y + Math.sin(g) * r; i ? x.lineTo(c, d) : x.moveTo(c, d); x.drawImage(halo[i % 4 ? 'nuit' : 'or'], c - 8, d - 8, 16, 16); }
    x.strokeStyle = 'rgba(120,200,255,.35)'; x.stroke(); x.globalAlpha = 1;
  }
}
function boucle(n) { raf = 0; t += avant ? Math.min(.05, (n - avant) / 1000) : 0; avant = n; image(); dessinerOndes(); if (!CALME && !document.hidden) demande(); else avant = 0; }
function demande() { if (!raf) raf = requestAnimationFrame(boucle); }
addEventListener('resize', semer);
addEventListener('scroll', demande, { passive: true });
addEventListener('click', demande);
addEventListener('globe', demande);
document.addEventListener('visibilitychange', demande);
addEventListener('pointermove', e => { if (e.pointerType !== 'touch') souris = [e.clientX, e.clientY]; }, { passive: true });
document.documentElement.addEventListener('mouseleave', () => { souris = null; });
semer();
}
