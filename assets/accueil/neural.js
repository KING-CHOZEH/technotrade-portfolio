/* ==========================================================================
   Réseau neuronal — neurones lumineux reliés, piloté par le scroll.

   Chaque section portant [data-scene] décrit une « scène » : la forme que
   prend le réseau (cerveau, bouclier, réseau, nuage, globe…) et sa place à
   l'écran. Entre deux scènes, les neurones se détachent puis se recomposent.
   Les liaisons se calculent à chaque image entre neurones voisins ; des
   influx lumineux circulent le long des liaisons et des pistes de circuit.

   Attributs lus sur les sections :
     data-scene   hero | cloud | shield | brain | network | globe | knot | tetra | scatter
     data-x/-y    centre du réseau (fraction de la fenêtre), data-scale, data-alpha
     data-my, data-mscale, data-malpha   variantes mobile
     data-par     amplitude de la parallaxe verticale
     data-dark    la section est peinte en bleu nuit (data-dark="top" : depuis le haut de la page)
     data-circuit des pistes de circuit imprimé rayonnent autour de la forme
     data-follow  sélecteur d'un élément : la forme se cale sur lui (le mot du pied de page)
   ========================================================================== */
(function () {
  'use strict';

  const canvas = document.getElementById('constellation');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const CAM = 3.4;        // distance caméra, en unités de forme
  const BLEND = 0.62;      // hauteur (en écrans) du fondu entre deux scènes
  const SPREAD = 1.4;     // décalage du morphing d'un neurone à l'autre
  const BURST = 0.4;      // dispersion à mi-morphing
  const FF_MAX = 0.0004;  // au-delà de ce déplacement² par image, la cible « saute »
  const K = 3;            // liaisons par neurone
  const OUTLINE = 1;      // intensité des contours nets des symboles
  const HERO_SHAPES = ['brain', 'brain', 'brain'];

  // Couleurs : [fond sombre], [fond clair]
  const DARK = { link: [120, 200, 255], node: [190, 232, 255], core: [255, 255, 255], gold: [255, 200, 90], trace: [70, 150, 230] };
  const LIGHT = { link: [10, 99, 184], node: [30, 111, 224], core: [11, 37, 69], gold: [224, 161, 0], trace: [10, 99, 184] };
  const NIGHT_TOP = '#020B1C', NIGHT_MID = '#051A3A', NIGHT_LOW = '#0A2A55';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
  const rgba = (c, al) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(al, 0, 1).toFixed(3) + ')';

  // Générateur pseudo-aléatoire à graine : les formes sont identiques à chaque visite
  let seed = 20261120;
  function rnd() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.732;
  const sign = () => (rnd() < 0.5 ? -1 : 1);

  /* ---------- Générateurs de formes (rayon ≈ 1, y vers le bas) ---------- */

  function halo(a, i3) {
    const u = rnd() * 2 - 1, th = rnd() * TAU, s = Math.sqrt(1 - u * u);
    const r = 1.2 + Math.pow(rnd(), 1.6) * 1.5;
    a[i3] = s * Math.cos(th) * r * 1.15;
    a[i3 + 1] = u * r * 0.85;
    a[i3 + 2] = s * Math.sin(th) * r * 0.7;
  }

  function shuffle(a) {
    for (let i = a.length / 3 - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1)) * 3, k = i * 3;
      for (let c = 0; c < 3; c++) { const t = a[k + c]; a[k + c] = a[j + c]; a[j + c] = t; }
    }
    return a;
  }

  // Bouclier avec serrure
  const SHW = 0.8;
  function shieldW(y) {
    if (y < -1 || y > 1) return 0;
    if (y < -0.1) return SHW;
    return SHW * Math.pow(Math.cos(((y + 0.1) / 1.1) * Math.PI / 2), 0.7);
  }
  const shieldZ = (x, y) => -0.3 * Math.max(0, 1 - (x * x) / (SHW * SHW)) * (0.55 + 0.45 * (1 - y * y));

  function genShield(n) {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, r = rnd();
      let x, y, z;
      if (r < 0.44) {                         // double contour
        if (rnd() < 0.24) { x = (rnd() * 2 - 1) * SHW; y = -1; }
        else { y = -1 + 2 * Math.pow(rnd(), 0.8); x = shieldW(y) * sign(); }
        if (r > 0.31) { x *= 0.8; y = -0.08 + (y + 0.08) * 0.8; }
        x += gauss() * 0.011; y += gauss() * 0.011;
        z = shieldZ(x, y) + (rnd() - 0.5) * 0.12;
      } else if (r < 0.60) {                  // serrure
        if (rnd() < 0.5) {
          const an = rnd() * TAU, rr = 0.19 * Math.sqrt(rnd());
          x = Math.cos(an) * rr; y = -0.26 + Math.sin(an) * rr;
        } else {
          const ty = rnd();
          y = -0.14 + ty * 0.5; x = (rnd() * 2 - 1) * (0.07 + ty * 0.07);
        }
        z = shieldZ(x, y) - 0.07;
      } else if (r < 0.88) {                  // remplissage clairsemé
        do { x = (rnd() * 2 - 1) * SHW; y = rnd() * 2 - 1; } while (Math.abs(x) > shieldW(y));
        z = shieldZ(x, y) + gauss() * 0.03;
      } else { halo(a, i3); continue; }
      a[i3] = x; a[i3 + 1] = y + 0.02; a[i3 + 2] = z;
    }
    return shuffle(a);
  }

  // Cerveau : deux hémisphères plissés, lobes temporaux, cervelet, tronc
  function genBrain(n) {
    const a = new Float32Array(n * 3);
    // Motif de circonvolutions : les points tombant dans un « sillon » sont rejetés
    const gyri = (dx, dy, dz) =>
      Math.sin(7.5 * dx + 2.4 * Math.sin(5.5 * dy + 1.7) + 3.2 * dz) *
      Math.cos(6.5 * dy + 2.2 * Math.sin(6 * dx + 0.8) - 2.5 * dz);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, r = rnd();
      let x, y, z;
      if (r < 0.88) {
        const part = r < 0.62 ? 0 : r < 0.75 ? 1 : 2;
        const edge = part === 0 && rnd() < 0.42;
        let dx, dy, dz, f, tries = 0, below;
        do {
          const u = rnd() * 2 - 1, th = rnd() * TAU, s = Math.sqrt(1 - u * u);
          dx = s * Math.cos(th); dy = u; dz = s * Math.sin(th);
          f = part === 2 ? Math.sin(30 * dy + 4 * dx) : gyri(dx, dy, dz);
          // les hémisphères sont ouverts par-dessous : lobes temporaux et cervelet s'y logent
          below = part === 0 && dy * 0.72 - 0.14 > (dx > -0.25 ? 0.25 : 0.25 + (-0.25 - dx) * 0.1);
        } while (below || (edge && Math.abs(dz) > 0.26) || (Math.abs(f) < (part === 2 ? 0.35 : 0.24) && ++tries < 10));

        if (part === 0) {                     // hémisphères
          const rad = (1 + 0.09 * Math.abs(f)) * (rnd() < 0.14 ? 0.5 + rnd() * 0.45 : 1);
          x = dx * rad; y = dy * 0.72 * rad - 0.14; z = dz * 0.8 * rad;
          const az = Math.abs(z);
          if (az < 0.16 && y < -0.3) y += (0.16 - az) * 0.5;          // scissure
          z = (z < 0 ? -1 : 1) * (az * 0.93 + 0.05);
          if (x > 0.3) z *= 1 - (x - 0.3) * 0.25;                     // lobe frontal
        } else if (part === 1) {              // lobes temporaux
          const rad = 1 + 0.07 * Math.abs(f);
          x = 0.24 + dx * 0.5 * rad; y = 0.33 + dy * 0.2 * rad; z = (0.42 + dz * 0.27) * sign();
        } else {                              // cervelet
          x = -0.6 + dx * 0.33; y = 0.47 + dy * 0.23; z = dz * 0.5;
        }
      } else if (r < 0.91) {                  // tronc cérébral
        const t = rnd(), an = rnd() * TAU, rad = 0.12 - 0.05 * t;
        x = -0.24 - 0.09 * t + Math.cos(an) * rad; y = 0.5 + 0.5 * t; z = Math.sin(an) * rad;
      } else { halo(a, i3); continue; }
      a[i3] = x; a[i3 + 1] = y - 0.06; a[i3 + 2] = z;
    }
    return shuffle(a);
  }

  // Globe : méridiens, parallèles, « continents », liaisons et orbite
  function genGlobe(n) {
    const a = new Float32Array(n * 3), R = 0.9;
    const unit = () => {
      const u = rnd() * 2 - 1, th = rnd() * TAU, s = Math.sqrt(1 - u * u);
      return [s * Math.cos(th), u, s * Math.sin(th)];
    };
    const arcs = [];
    while (arcs.length < 8) {
      const p = unit(), q = unit(), d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      if (d > -0.6 && d < 0.75) arcs.push([p, q, Math.acos(d)]);
    }
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, r = rnd();
      let x, y, z;
      if (r < 0.30) {                         // méridiens
        const lon = Math.floor(rnd() * 8) / 8 * TAU, lat = (rnd() - 0.5) * Math.PI;
        x = Math.cos(lat) * Math.cos(lon) * R; y = Math.sin(lat) * R; z = Math.cos(lat) * Math.sin(lon) * R;
      } else if (r < 0.52) {                  // parallèles
        let lat;
        do { lat = ((Math.floor(rnd() * 5) + 1) / 6 - 0.5) * Math.PI; } while (rnd() > Math.cos(lat));
        const lon = rnd() * TAU;
        x = Math.cos(lat) * Math.cos(lon) * R; y = Math.sin(lat) * R; z = Math.cos(lat) * Math.sin(lon) * R;
      } else if (r < 0.58) {                  // surface clairsemée
        const p = unit();
        x = p[0] * R; y = p[1] * R; z = p[2] * R;
      } else if (r < 0.76) {                  // liaisons surélevées
        const arc = arcs[Math.floor(rnd() * arcs.length)], s = rnd(), om = arc[2], so = Math.sin(om);
        const ka = Math.sin((1 - s) * om) / so, kb = Math.sin(s * om) / so;
        const h = R * (1 + 0.3 * Math.sin(Math.PI * s));
        x = (arc[0][0] * ka + arc[1][0] * kb) * h + gauss() * 0.006;
        y = (arc[0][1] * ka + arc[1][1] * kb) * h + gauss() * 0.006;
        z = (arc[0][2] * ka + arc[1][2] * kb) * h + gauss() * 0.006;
      } else if (r < 0.84) {                  // nœuds
        const arc = arcs[Math.floor(rnd() * arcs.length)], p = arc[rnd() < 0.5 ? 0 : 1];
        x = p[0] * R + gauss() * 0.024; y = p[1] * R + gauss() * 0.024; z = p[2] * R + gauss() * 0.024;
      } else if (r < 0.93) {                  // orbite équatoriale
        const an = rnd() * TAU, rad = 1.2 + gauss() * 0.01;
        x = Math.cos(an) * rad; y = gauss() * 0.008; z = Math.sin(an) * rad;
      } else { halo(a, i3); continue; }
      a[i3] = x; a[i3 + 1] = y; a[i3 + 2] = z;
    }
    return shuffle(a);
  }

  // Nœud de trèfle : un cycle continu à trois lobes
  function genKnot(n) {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      if (rnd() > 0.9) { halo(a, i3); continue; }
      const t = rnd() * TAU;
      const u = rnd() * 2 - 1, th = rnd() * TAU, s = Math.sqrt(1 - u * u);
      const rad = 0.09 * (rnd() < 0.78 ? 1 : rnd());
      a[i3] = (Math.sin(t) + 2 * Math.sin(2 * t)) / 3 + s * Math.cos(th) * rad;
      a[i3 + 1] = (Math.cos(t) - 2 * Math.cos(2 * t)) / 3 + u * rad;
      a[i3 + 2] = -Math.sin(3 * t) * 0.42 + s * Math.sin(th) * rad;
    }
    return shuffle(a);
  }

  // Tétraèdre filaire : le trigone, en volume
  function genTetra(n) {
    const a = new Float32Array(n * 3), k = 0.9428;
    const V = [[0, -1, 0]];
    for (let j = 0; j < 3; j++) {
      const an = Math.PI / 2 + j * TAU / 3;
      V.push([Math.cos(an) * k, 1 / 3, Math.sin(an) * k]);
    }
    const E = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]];
    const F = [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 2, 3]];
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, r = rnd();
      let x, y, z;
      if (r < 0.52 || (r >= 0.74 && r < 0.86)) {   // arêtes (extérieures puis noyau inversé)
        const e = E[Math.floor(rnd() * 6)], s = rnd(), p = V[e[0]], q = V[e[1]];
        x = lerp(p[0], q[0], s) + gauss() * 0.011;
        y = lerp(p[1], q[1], s) + gauss() * 0.011;
        z = lerp(p[2], q[2], s) + gauss() * 0.011;
        if (r >= 0.74) { x *= -0.4; y *= -0.4; z *= -0.4; }
      } else if (r < 0.60) {                  // sommets
        const p = V[Math.floor(rnd() * 4)];
        x = p[0] + gauss() * 0.035; y = p[1] + gauss() * 0.035; z = p[2] + gauss() * 0.035;
      } else if (r < 0.74) {                  // faces
        const fc = F[Math.floor(rnd() * 4)];
        let u = rnd(), v = rnd();
        if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const w = 1 - u - v, p = V[fc[0]], q = V[fc[1]], t = V[fc[2]];
        x = p[0] * u + q[0] * v + t[0] * w; y = p[1] * u + q[1] * v + t[1] * w; z = p[2] * u + q[2] * v + t[2] * w;
      } else { halo(a, i3); continue; }
      a[i3] = x; a[i3 + 1] = y + 0.26; a[i3 + 2] = z;
    }
    return shuffle(a);
  }

  // Nuage : disques réunis sur une base plate, flèche d'envoi, flux de données en dessous
  function genCloud(n) {
    const a = new Float32Array(n * 3);
    const D = [[-0.52, 0.16, 0.30], [-0.14, -0.14, 0.44], [0.34, 0, 0.38], [0.66, 0.22, 0.24]];   // x, y, rayon
    const BASE = 0.46, X0 = -0.52, X1 = 0.66;
    const inside = (x, y, skip) => {
      for (let k = 0; k < D.length; k++) {
        if (k === skip) continue;
        const dx = x - D[k][0], dy = y - D[k][1];
        if (dx * dx + dy * dy < D[k][2] * D[k][2]) return true;
      }
      return x > X0 && x < X1 && y > 0.1 && y < BASE - 0.002;
    };
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, r = rnd();
      let x, y, z;
      if (r < 0.37) {                         // contour : seuls les arcs visibles de chaque disque
        for (;;) {
          const pick = rnd() * 5.9;
          if (pick < 1.2) { x = lerp(X0, X1, rnd()); y = BASE; break; }
          const k = pick < 2.25 ? 0 : pick < 3.75 ? 1 : pick < 5.05 ? 2 : 3, an = rnd() * TAU;
          x = D[k][0] + Math.cos(an) * D[k][2]; y = D[k][1] + Math.sin(an) * D[k][2];
          if (!inside(x, y, k)) break;
        }
        x += gauss() * 0.01; y += gauss() * 0.01; z = gauss() * 0.07;
      } else if (r < 0.50) {                  // flèche d'envoi
        const s = rnd(), part = rnd();
        if (part < 0.44) { x = 0.06; y = lerp(0.3, -0.14, s); }
        else { x = 0.06 + (part < 0.72 ? -1 : 1) * 0.19 * s; y = -0.2 + 0.2 * s; }
        x += gauss() * 0.012; y += gauss() * 0.012; z = -0.13;
      } else if (r < 0.75) {                  // remplissage clairsemé
        do { x = lerp(-0.85, 0.92, rnd()); y = lerp(-0.6, 0.47, rnd()); } while (!inside(x, y, -1));
        z = (rnd() * 2 - 1) * 0.16;
      } else if (r < 0.87) {                  // flux de données
        const col = Math.floor(rnd() * 5), len = 0.26 + ((col * 37) % 5) * 0.045;
        x = -0.36 + col * 0.21 + gauss() * 0.006;
        y = 0.58 + (Math.floor(rnd() * 9) / 9) * len + gauss() * 0.008;
        z = gauss() * 0.04;
      } else { halo(a, i3); continue; }
      a[i3] = x - 0.04; a[i3 + 1] = y - 0.17; a[i3 + 2] = z;
    }
    return shuffle(a);
  }

  // Réseau : un cœur, un anneau de six nœuds, six nœuds périphériques, tous reliés
  function genNetwork(n) {
    const a = new Float32Array(n * 3);
    const nodes = [[0, 0, 0, 0.1]];           // x, y, z, rayon
    for (let k = 0; k < 6; k++) {
      const an = k * TAU / 6;
      nodes.push([Math.cos(an) * 0.56, Math.sin(an) * 0.56, k % 2 ? 0.16 : -0.16, 0.06]);
    }
    for (let k = 0; k < 6; k++) {
      const an = (k + 0.5) * TAU / 6;
      nodes.push([Math.cos(an) * 0.98, Math.sin(an) * 0.98, k % 2 ? -0.24 : 0.24, 0.05]);
    }
    const links = [];
    for (let k = 0; k < 6; k++) {
      const next = 1 + (k + 1) % 6;
      links.push([0, 1 + k], [1 + k, next], [1 + k, 7 + k], [next, 7 + k]);
    }
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, r = rnd();
      if (r < 0.32) {                         // nœuds : petites sphères creuses
        const nd = nodes[rnd() < 0.18 ? 0 : 1 + Math.floor(rnd() * 12)];
        const u = rnd() * 2 - 1, th = rnd() * TAU, s = Math.sqrt(1 - u * u), rad = nd[3] * (rnd() < 0.7 ? 1 : rnd());
        a[i3] = nd[0] + s * Math.cos(th) * rad; a[i3 + 1] = nd[1] + u * rad; a[i3 + 2] = nd[2] + s * Math.sin(th) * rad;
      } else if (r < 0.88) {                  // liaisons
        const lk = links[Math.floor(rnd() * links.length)], p = nodes[lk[0]], q = nodes[lk[1]], s = rnd();
        a[i3] = lerp(p[0], q[0], s) + gauss() * 0.007;
        a[i3 + 1] = lerp(p[1], q[1], s) + gauss() * 0.007;
        a[i3 + 2] = lerp(p[2], q[2], s) + gauss() * 0.007;
      } else { halo(a, i3); }
    }
    return shuffle(a);
  }

  // Tête de profil (visage tourné vers la gauche) avec une puce « IA » au cerveau
  const HEAD = [[-0.05, -0.98], [0.3, -0.92], [0.58, -0.72], [0.72, -0.42], [0.74, -0.1], [0.66, 0.18], [0.5, 0.38],
    [0.42, 0.62], [0.44, 1.0], [-0.18, 1.0], [-0.2, 0.72], [-0.3, 0.58], [-0.48, 0.52], [-0.56, 0.43], [-0.54, 0.34],
    [-0.61, 0.28], [-0.56, 0.22], [-0.62, 0.16], [-0.6, 0.09], [-0.73, 0.03], [-0.66, -0.09], [-0.58, -0.2],
    [-0.61, -0.33], [-0.56, -0.52], [-0.42, -0.77], [-0.25, -0.92]];
  const CHIP = { x: 0.06, y: -0.32, h: 0.19 };            // centre et demi-côté de la puce
  function inHead(x, y) {
    let c = false;
    for (let i = 0, j = HEAD.length - 1; i < HEAD.length; j = i++) {
      const [xi, yi] = HEAD[i], [xj, yj] = HEAD[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  // Tracés de la puce : pattes, pistes vers la tête, lettres I et A (jamais en miroir)
  function chipLines(m) {
    const { x: cx, y: cy, h } = CHIP, L = [];
    const X = (x) => cx * m + x;
    L.push([[X(-h), cy - h], [X(h), cy - h], [X(h), cy + h], [X(-h), cy + h], [X(-h), cy - h]]);
    const pins = [-0.12, -0.04, 0.04, 0.12];
    for (const t of pins) {
      L.push([[X(t), cy - h], [X(t), cy - h - 0.07]], [[X(t), cy + h], [X(t), cy + h + 0.07]]);
      L.push([[X(-h), cy + t], [X(-h - 0.07), cy + t]], [[X(h), cy + t], [X(h + 0.07), cy + t]]);
    }
    // pistes qui partent dans la tête
    const tr = [[[-0.04, -h - 0.07], [-0.04, -h - 0.2], [-0.16, -h - 0.3]], [[0.12, -h - 0.07], [0.12, -h - 0.18], [0.26, -h - 0.3]],
      [[h + 0.07, -0.04], [h + 0.22, -0.04], [h + 0.32, 0.06]], [[h + 0.07, 0.12], [h + 0.18, 0.12], [h + 0.18, 0.3]],
      [[0.04, h + 0.07], [0.04, h + 0.24], [-0.08, h + 0.36]], [[-h - 0.07, -0.12], [-h - 0.2, -0.12], [-h - 0.3, -0.22]],
      [[-h - 0.07, 0.12], [-h - 0.24, 0.12], [-h - 0.3, 0.2]]];
    for (const t of tr) L.push(t.map(([x, y]) => [X(x * m), cy + y]));
    // lettres
    L.push([[X(-0.085), cy - 0.085], [X(-0.085), cy + 0.085]]);
    L.push([[X(-0.01), cy + 0.085], [X(0.045), cy - 0.085], [X(0.1), cy + 0.085]], [[X(0.012), cy + 0.03], [X(0.078), cy + 0.03]]);
    return L;
  }
  function genHead(n, m) {
    const a = new Float32Array(n * 3);
    const per = [];                                   // périmètre de la silhouette (sans la base du cou)
    for (let i = 0; i < HEAD.length; i++) { if (i === 8) continue; per.push([HEAD[i], HEAD[(i + 1) % HEAD.length]]); }
    const chip = chipLines(m);
    const zOf = (x, y) => -0.22 * Math.max(0, 1 - ((x - 0.05 * m) / 0.78) ** 2) * (y < 0.5 ? 1 : 0.5);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, r = rnd();
      let x, y, z;
      if (r < 0.3) {                                  // silhouette
        const [p, q] = per[Math.floor(rnd() * per.length)], t = rnd();
        x = lerp(p[0], q[0], t) * m + gauss() * 0.008; y = lerp(p[1], q[1], t) + gauss() * 0.008;
        z = zOf(x, y) * 0.3 + gauss() * 0.04;
      } else if (r < 0.64) {                          // maillage intérieur
        do { x = rnd() * 1.5 - 0.75; y = rnd() * 2 - 1; } while (!inHead(x, y));
        x *= m;
        if (Math.abs(x - CHIP.x * m) < CHIP.h + 0.05 && Math.abs(y - CHIP.y) < CHIP.h + 0.05) { i--; continue; }
        z = zOf(x, y) + gauss() * 0.05;
      } else if (r < 0.8) {                           // puce et pistes
        const l = chip[Math.floor(rnd() * chip.length)], k = Math.floor(rnd() * (l.length - 1)), t = rnd();
        x = lerp(l[k][0], l[k + 1][0], t) + gauss() * 0.005; y = lerp(l[k][1], l[k + 1][1], t) + gauss() * 0.005;
        z = -0.24;
      } else if (r < 0.92) {                          // la tête se dissout en particules vers l'arrière
        const t = Math.pow(rnd(), 1.7);
        y = -0.85 + rnd() * 1.2;
        x = (0.5 + 0.25 * Math.cos(y * 1.6) + t * 0.75) * m;
        y += gauss() * 0.04; z = gauss() * 0.15;
      } else { halo(a, i3); continue; }
      a[i3] = x; a[i3 + 1] = y; a[i3 + 2] = z;
    }
    return shuffle(a);
  }

  // Champ dispersé : remplit la fenêtre, régénéré au redimensionnement
  function genScatter(n, halfW, halfH) {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (rnd() * 2 - 1) * halfW;
      a[i * 3 + 1] = (rnd() * 2 - 1) * halfH;
      a[i * 3 + 2] = (rnd() * 2 - 1) * 1.5;
    }
    return a;
  }

  // Métiers illustrés (le bouclier reste celui du site) : chaque neurone se pose sur un point de lumière de l'image (voir formes.js)
  const IMAGES = { network: 'reseau', head: 'ia', cloud: 'nuage', globe: 'commerce', dashboard: 'tableau', books: 'livres' };
  for (const k in IMAGES) if (!window.FORMES[IMAGES[k]]) delete IMAGES[k];   // tableau et livres : chargées sur leur page seulement (metier/image-*.js)
  function genImage(n, nom) {
    const a = new Float32Array(n * 3), p = window.FORMES[nom].p, m = p.length / 2;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      if (i % 16 === 15) { halo(a, i3); continue; }
      const j = (i % m) * 2, r = i < m ? 0 : 0.012;
      a[i3] = p[j] + gauss() * r; a[i3 + 1] = p[j + 1] + gauss() * r; a[i3 + 2] = 0;
    }
    return a;
  }

  // Mot du pied de page, échantillonné dans un rendu de texte (largeur ≈ 4,3 unités)
  function genWord(n) {
    const a = new Float32Array(n * 3);
    const c = document.createElement('canvas');
    c.width = 1100; c.height = 260;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 200px "Inter Tight", Inter, system-ui, sans-serif';
    const w = g.measureText('TechnoTrade').width;
    const k = Math.min(1, 1040 / w);
    g.font = '700 ' + Math.floor(200 * k) + 'px "Inter Tight", Inter, system-ui, sans-serif';
    g.fillText('TechnoTrade', 550, 140);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const pts = [];
    for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) if (data[(y * c.width + x) * 4 + 3] > 128) pts.push(x, y);
    const m = pts.length / 2, sc = 4.3 / g.measureText('TechnoTrade').width;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      if (!m || rnd() < 0.07) { halo(a, i3); a[i3] *= 1.6; a[i3 + 1] *= 0.5; continue; }
      const j = Math.floor(rnd() * m) * 2;
      a[i3] = (pts[j] + (rnd() - 0.5) * 3 - 550) * sc;
      a[i3 + 1] = (pts[j + 1] + (rnd() - 0.5) * 3 - 130) * sc;
      a[i3 + 2] = (rnd() - 0.5) * 0.12;
    }
    return shuffle(a);
  }

  /* ---------- Contours lumineux : le dessin net de chaque symbole ---------- */

  const arc = (cx, cy, rx, ry, a0, a1, z, n) => {
    const out = [];
    for (let k = 0; k <= n; k++) { const t = lerp(a0, a1, k / n); out.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, z]); }
    return out;
  };
  const seg = (pts, n) => {             // ligne brisée rééchantillonnée
    const out = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k], q = pts[k + 1];
      for (let j = 0; j < n; j++) { const t = j / n; out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2] || 0, q[2] || 0, t)]); }
    }
    const e = pts[pts.length - 1]; out.push([e[0], e[1], e[2] || 0]);
    return out;
  };
  const wavy = (x0, y0, x1, y1, amp, waves, z) => {
    const out = [], n = 40, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (let k = 0; k <= n; k++) {
      const t = k / n, w = Math.sin(t * Math.PI * waves) * amp * Math.sin(t * Math.PI);
      out.push([x0 + dx * t + nx * w, y0 + dy * t + ny * w, z]);
    }
    return out;
  };

  function genOutlines() {
    const O = {};

    // Bouclier : double contour et serrure
    const shieldLine = (k) => {
      const pts = [];
      const put = (x, y) => {
        if (k) { x *= 0.8; y = -0.08 + (y + 0.08) * 0.8; }
        pts.push([x, y + 0.02, shieldZ(x, y)]);
      };
      for (let j = 0; j <= 16; j++) put(lerp(-SHW, SHW, j / 16), -1);
      for (let j = 1; j <= 50; j++) { const y = -1 + 2 * j / 50; put(shieldW(y), y); }
      for (let j = 49; j >= 0; j--) { const y = -1 + 2 * j / 50; put(-shieldW(y), y); }
      return pts;
    };
    const kh = Math.asin(0.07 / 0.19), ky = -0.26 + 0.19 * Math.cos(kh);
    const key = arc(0, -0.24, 0.19, 0.19, Math.PI / 2 + kh, Math.PI / 2 - kh + TAU, -0.2, 40)
      .concat(seg([[0.07, ky + 0.02, -0.2], [0.14, 0.38, -0.2], [-0.14, 0.38, -0.2], [-0.07, ky + 0.02, -0.2]], 8));
    O.shield = [shieldLine(0), shieldLine(1), key];

    // Cerveau vu de profil : hémisphère, lobe temporal, cervelet, tronc et circonvolutions
    const B = [];
    const s0 = Math.asin(0.53);
    B.push(arc(0, -0.2, 1.03, 0.75, s0, -Math.PI - s0, 0, 90)
      .concat(seg([[-0.88, 0.2, 0], [-0.62, 0.17, 0], [-0.3, 0.2, 0]], 6)));
    B.push(seg([[0.88, 0.2, 0], [0.74, 0.16, 0], [0.52, 0.1, 0], [0.18, 0.06, 0], [-0.08, 0.04, 0]], 6));   // scissure latérale
    B.push(arc(0.24, 0.27, 0.52, 0.22, -0.55, Math.PI + 0.1, 0, 50));                                 // lobe temporal
    B.push(arc(-0.6, 0.41, 0.34, 0.24, -Math.PI * 0.95, Math.PI * 0.6, 0, 50));                       // cervelet
    for (let f = 0; f < 3; f++) B.push(arc(-0.6, 0.3 + f * 0.08, 0.24 - f * 0.05, 0.09, Math.PI * 0.2, Math.PI * 0.85, 0, 16));
    B.push(seg([[-0.16, 0.47, 0], [-0.2, 0.68, 0], [-0.26, 0.86, 0]], 8), seg([[-0.36, 0.52, 0], [-0.38, 0.7, 0], [-0.4, 0.84, 0]], 8)); // tronc
    B.push(wavy(0.02, -0.93, 0.26, 0.06, 0.06, 6, 0));                                                // sillon central
    B.push(wavy(-0.42, -0.83, -0.28, 0.02, 0.05, 4, 0));
    B.push(wavy(0.48, -0.78, 0.6, -0.1, 0.05, 4, 0));
    B.push(wavy(-0.82, -0.45, -0.46, 0.1, 0.045, 3, 0));
    B.push(wavy(0.74, -0.5, 0.86, -0.02, 0.04, 3, 0));
    B.push(wavy(-0.2, -0.55, 0.36, -0.42, 0.04, 5, 0), wavy(-0.6, -0.3, 0.1, -0.12, 0.04, 6, 0));
    O.brain = B.map((l) => l.map((q) => [q[0], q[1] - 0.06, q[2]]));

    // Nuage : arcs visibles des disques, base, flèche, flux de données
    const D = [[-0.52, 0.16, 0.30], [-0.14, -0.14, 0.44], [0.34, 0, 0.38], [0.66, 0.22, 0.24]];
    const BASE = 0.46, X0 = -0.52, X1 = 0.66;
    const inside = (x, y, skip) => {
      for (let k = 0; k < D.length; k++) {
        if (k === skip) continue;
        const dx = x - D[k][0], dy = y - D[k][1];
        if (dx * dx + dy * dy < D[k][2] * D[k][2]) return true;
      }
      return y > BASE || (x > X0 && x < X1 && y > 0.1);
    };
    const C = [];
    D.forEach((d, k) => {
      let cur = [];
      for (let j = 0; j <= 90; j++) {
        const t = j / 90 * TAU, x = d[0] + Math.cos(t) * d[2], y = d[1] + Math.sin(t) * d[2];
        if (inside(x, y, k)) { if (cur.length > 1) C.push(cur); cur = []; } else cur.push([x, y, 0]);
      }
      if (cur.length > 1) C.push(cur);
    });
    C.push(seg([[X0, BASE, 0], [X1, BASE, 0]], 30));
    C.push(seg([[0.06, 0.32, -0.13], [0.06, -0.18, -0.13]], 14), seg([[-0.13, 0.01, -0.13], [0.06, -0.2, -0.13], [0.25, 0.01, -0.13]], 8));
    for (let col = 0; col < 5; col++) {
      const len = 0.26 + ((col * 37) % 5) * 0.045, x = -0.36 + col * 0.21;
      C.push(seg([[x, 0.58, 0], [x, 0.58 + len, 0]], 6));
    }
    O.cloud = C.map((l) => l.map((q) => [q[0] - 0.04, q[1] - 0.17, q[2]]));

    // Réseau : liaisons et nœuds
    const nodes = [[0, 0, 0, 0.1]];
    for (let k = 0; k < 6; k++) { const an = k * TAU / 6; nodes.push([Math.cos(an) * 0.56, Math.sin(an) * 0.56, k % 2 ? 0.16 : -0.16, 0.06]); }
    for (let k = 0; k < 6; k++) { const an = (k + 0.5) * TAU / 6; nodes.push([Math.cos(an) * 0.98, Math.sin(an) * 0.98, k % 2 ? -0.24 : 0.24, 0.05]); }
    const R = [];
    for (let k = 0; k < 6; k++) {
      const next = 1 + (k + 1) % 6;
      for (const [i, j] of [[0, 1 + k], [1 + k, next], [1 + k, 7 + k], [next, 7 + k]]) {
        const p = nodes[i], q = nodes[j], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
        R.push(seg([[p[0] + ux * p[3] * 1.3, p[1] + uy * p[3] * 1.3, p[2]], [q[0] - ux * q[3] * 1.3, q[1] - uy * q[3] * 1.3, q[2]]], 10));
      }
    }
    for (const nd of nodes) R.push(arc(nd[0], nd[1], nd[3] * 1.3, nd[3] * 1.3, 0, TAU, nd[2], 24));
    O.network = R;

    // Globe : méridiens, parallèles, orbite (le contour est tracé à l'écran)
    const G = [], RG = 0.9;
    for (let m = 0; m < 8; m++) {
      const lon = m / 8 * TAU, l = [];
      for (let j = 0; j <= 40; j++) { const lat = (j / 40 - 0.5) * Math.PI; l.push([Math.cos(lat) * Math.cos(lon) * RG, Math.sin(lat) * RG, Math.cos(lat) * Math.sin(lon) * RG]); }
      G.push(l);
    }
    for (let j = 0; j < 5; j++) {
      const lat = ((j + 1) / 6 - 0.5) * Math.PI, l = [];
      for (let k = 0; k <= 60; k++) { const lon = k / 60 * TAU; l.push([Math.cos(lat) * Math.cos(lon) * RG, Math.sin(lat) * RG, Math.cos(lat) * Math.sin(lon) * RG]); }
      G.push(l);
    }
    const orb = [];
    for (let k = 0; k <= 80; k++) { const an = k / 80 * TAU; orb.push([Math.cos(an) * 1.2, 0, Math.sin(an) * 1.2]); }
    G.push(orb);
    O.globe = G; O.globe.rim = RG;

    // Tétraèdre et nœud
    const kk = 0.9428, V = [[0, -1, 0]];
    for (let j = 0; j < 3; j++) { const an = Math.PI / 2 + j * TAU / 3; V.push([Math.cos(an) * kk, 1 / 3, Math.sin(an) * kk]); }
    const T = [];
    for (const [i, j] of [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]]) {
      T.push(seg([V[i], V[j]], 16).map((q) => [q[0], q[1] + 0.26, q[2]]));
      T.push(seg([V[i], V[j]], 8).map((q) => [q[0] * -0.4, q[1] * -0.4 + 0.26, q[2] * -0.4]));
    }
    O.tetra = T;
    const kn = [];
    for (let k = 0; k <= 160; k++) { const t = k / 160 * TAU; kn.push([(Math.sin(t) + 2 * Math.sin(2 * t)) / 3, (Math.cos(t) - 2 * Math.cos(2 * t)) / 3, -Math.sin(3 * t) * 0.42]); }
    O.knot = [kn];

    // Tête IA : silhouette, oreille, puce
    for (const [name, m] of [['head', 1], ['headR', -1]]) {
      const H = [];
      const sil = [];
      for (let i = 9; i <= HEAD.length + 8; i++) sil.push(HEAD[i % HEAD.length]);
      H.push(seg(sil.map(([x, y]) => [x * m, y, 0]), 6));
      H.push(arc(0.27 * m, 0.0, 0.08, 0.14, -Math.PI / 2, Math.PI / 2, 0, 20).map((q) => [0.27 * m + (q[0] - 0.27 * m) * m, q[1], 0]));
      for (const l of chipLines(m)) H.push(seg(l.map(([x, y]) => [x, y, -0.24]), 4));
      O[name] = H;
    }

    for (const key in O) {
      const rim = O[key].rim;
      O[key] = O[key].map((l) => { const f = new Float32Array(l.length * 3); l.forEach((q, i) => { f[i * 3] = q[0]; f[i * 3 + 1] = q[1]; f[i * 3 + 2] = q[2]; }); return f; });
      O[key].rim = rim;
    }
    return O;
  }
  let outlines = {};

  /* ---------- État ---------- */

  let W = 0, H = 0, DPR = 1, mobile = false;
  let N = 0;
  let px, py, pz, vx, vy, vz, tx, ty, tz, dirx, diry, dirz, delay, stiff, size, wsp, wph, scrX, scrY, scrR, hub, nb, nd;
  let cellHead = new Int32Array(1), cellNext;
  const shapes = {};
  const ambient = [];
  const signals = [];
  let traces = [];
  let scenes = [];
  let darks = [];         // zones bleu nuit { top, bottom }, en coordonnées de page
  let onDark = null;
  let lit, birth = 0;     // allumage des neurones à l'arrivée
  let focusIdx = -1, focusAmt = 0, focusTarget = 0;
  // Zones du cerveau allumées au survol du menu (unités de forme)
  const ZONES = [[0.62, -0.22], [0.2, -0.55], [-0.28, -0.5], [-0.66, -0.12], [0.1, 0.05], [-0.55, 0.42], [0.3, 0.32], [-0.1, -0.2]];
  const textes = Array.from(document.querySelectorAll('.metiers h2, .metiers .actes, .metiers .pas'));
  const sceneEls = Array.from(document.querySelectorAll('[data-scene]'));

  let time = 0, last = 0, smooth = window.scrollY || 0, prevSy = smooth, vel = 0;
  let heroIdx = 0, energy = 0, energyTarget = 0, surge = 0, scatterKey = '';
  const mouse = { x: -9999, y: -9999, nx: 0, ny: 0, sx: 0, sy: 0, active: false };
  const near = new Int32Array(8);

  // Halo pré-rendu pour les neurones « carrefours »
  const glowSprite = document.createElement('canvas');
  (function () {
    glowSprite.width = glowSprite.height = 64;
    const g = glowSprite.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.18, 'rgba(190,232,255,.85)');
    r.addColorStop(0.45, 'rgba(90,180,255,.25)');
    r.addColorStop(1, 'rgba(60,140,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  })();

  // Pistes de circuit imprimé qui partent du cerveau vers les bords (unités de forme)
  function genTraces() {
    const out = [];
    const count = mobile ? 22 : 46;
    for (let k = 0; k < count; k++) {
      const side = k % 2 ? 1 : -1;
      let y = (rnd() * 2 - 1) * 0.78;
      let x = side * (0.72 + rnd() * 0.3 + (1 - Math.abs(y)) * 0.18);
      const pts = [x, y];
      const end = side * (3.2 + rnd() * 1.6);
      while (Math.abs(x) < Math.abs(end)) {
        const run = 0.12 + rnd() * 0.42;
        x += side * run; pts.push(x, y);
        if (rnd() < 0.55) {
          const j = (rnd() < 0.5 ? -1 : 1) * (0.05 + rnd() * 0.16);
          x += side * Math.abs(j); y += j; pts.push(x, y);
        }
      }
      let len = 0;
      const seg = [0];
      for (let i = 2; i < pts.length; i += 2) {
        len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
        seg.push(len);
      }
      out.push({ pts, seg, len, t: rnd(), sp: 0.05 + rnd() * 0.09, pad: rnd() < 0.6 });
    }
    return out;
  }

  function traceAt(tr, d) {
    const s = tr.seg, p = tr.pts;
    let i = 1;
    while (i < s.length - 1 && s[i] < d) i++;
    const u = (d - s[i - 1]) / Math.max(s[i] - s[i - 1], 1e-6);
    return [lerp(p[(i - 1) * 2], p[i * 2], u), lerp(p[(i - 1) * 2 + 1], p[i * 2 + 1], u)];
  }

  function init() {
    W = document.documentElement.clientWidth; H = window.innerHeight;
    mobile = W < 900;
    N = Math.round(clamp((W * H) / 1150, mobile ? 380 : 560, 1100));

    const f32 = () => new Float32Array(N);
    px = f32(); py = f32(); pz = f32(); vx = f32(); vy = f32(); vz = f32();
    tx = f32(); ty = f32(); tz = f32();
    dirx = f32(); diry = f32(); dirz = f32(); delay = f32(); stiff = f32();
    size = f32(); wsp = f32(); wph = f32();
    scrX = f32(); scrY = f32(); scrR = f32(); hub = new Uint8Array(N); lit = f32();
    nb = new Int32Array(N * K); nd = new Float32Array(N * K);
    cellNext = new Int32Array(N);

    shapes.cloud = { pts: genCloud(N), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0 };
    shapes.shield = { pts: genShield(N), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0 };
    shapes.brain = { pts: genBrain(N), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0 };
    shapes.network = { pts: genNetwork(N), turn: 0.1, spin: 0, lean: 0.55, tilt: 0, roll: 0 };
    shapes.globe = { pts: genGlobe(N), turn: 0, spin: 0.16, lean: 0.34, tilt: 0.3, roll: 0 };
    shapes.knot = { pts: genKnot(N), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0.1 };
    shapes.tetra = { pts: genTetra(N), turn: 0, spin: 0.22, lean: 0.2, tilt: 0.1, roll: 0 };
    shapes.scatter = { pts: new Float32Array(N * 3), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0.01 };
    shapes.word = { pts: genWord(N), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0 };
    shapes.head = { pts: genHead(N, 1), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0 };
    shapes.headR = { pts: genHead(N, -1), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0 };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { shapes.word.pts = genWord(N); });
    outlines = genOutlines();
    for (const key in IMAGES) { shapes[key] = { pts: genImage(N, IMAGES[key]), turn: 0, spin: 0, lean: 0, tilt: 0, roll: 0, image: IMAGES[key] }; delete outlines[key]; }
    for (const key in shapes) shapes[key].name = key;
    // Ordre d'allumage : les neurones du bord d'abord, le cœur en dernier
    const bp = shapes.brain.pts;
    for (let i = 0; i < N; i++) {
      const r = Math.hypot(bp[i * 3], bp[i * 3 + 1]);
      lit[i] = 0.25 + Math.max(0, 1.15 - r) * 1.25 + rnd() * 0.45;
    }
    surge = 1;

    for (let i = 0; i < N; i++) {
      const u = rnd() * 2 - 1, th = rnd() * TAU, s = Math.sqrt(1 - u * u);
      dirx[i] = s * Math.cos(th); diry[i] = u; dirz[i] = s * Math.sin(th);
      delay[i] = rnd();
      stiff[i] = 0.022 + rnd() * 0.05;
      hub[i] = rnd() < 0.07 ? (rnd() < 0.18 ? 2 : 1) : 0;    // 2 : neurone doré
      size[i] = hub[i] ? 2.2 + rnd() * 1.4 : 0.9 + rnd() * 1.1;
      wsp[i] = 0.5 + rnd() * 1.3;
      wph[i] = rnd() * TAU;
      const d = 2.5 + rnd() * 4;
      px[i] = dirx[i] * d * 1.4; py[i] = diry[i] * d; pz[i] = Math.abs(dirz[i]) * d * 1.6;
    }

    const M = mobile ? 26 : 60;
    for (let i = 0; i < M; i++) {
      ambient.push({ x: rnd(), y: rnd(), depth: 0.2 + rnd() * 0.8, size: 0.8 + rnd() * 1.6, ph: rnd() * TAU, alpha: 0.25 + rnd() * 0.45 });
    }
    const S = mobile ? 34 : 90;
    for (let i = 0; i < S; i++) signals.push({ a: Math.floor(rnd() * N), b: -1, t: rnd(), sp: 0.9 + rnd() * 1.6 });

    resize();
  }

  function resize() {
    W = document.documentElement.clientWidth; H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const wasMobile = mobile;
    mobile = W < 900;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    if (!traces.length || wasMobile !== mobile) traces = genTraces();

    const key = W + 'x' + Math.round(H / 160);
    if (key !== scatterKey) {
      scatterKey = key;
      const S = 0.4 * sceneBase();
      shapes.scatter.pts = genScatter(N, (W / 2 / S) * 1.2, (H / 2 / S) * 1.25);
    }
    readScenes();
    if (REDUCED) schedule();
  }

  const sceneBase = () => Math.min(H, W * (mobile ? 1 : 0.6));

  function readScenes() {
    const base = sceneBase();
    const num = (v, d) => (v === undefined || v === '' || isNaN(+v) ? d : +v);
    const sy = window.scrollY || 0;
    darks = [];
    scenes = sceneEls.map((el) => {
      const d = el.dataset, r = el.getBoundingClientRect();
      const top = r.top + sy;
      if (d.dark !== undefined) darks.push({ top: d.dark === 'top' ? -1 : top, bottom: top + r.height, first: d.dark === 'top' || top < 4 });
      const scatter = d.scene === 'scatter';
      return {
        shape: d.scene,
        top,
        mid: top + r.height / 2,
        x: mobile ? 0.5 : num(d.x, 0.5),
        y: mobile ? num(d.my, 0.5) : num(d.y, 0.5),
        S: (scatter ? 0.4 : mobile ? num(d.mscale, 0.4) : num(d.scale, 0.4)) * base,
        alpha: mobile ? num(d.malpha, 0.3) : num(d.alpha, 1),
        par: num(d.par, 0.05),
        glow: scatter ? 0 : 1,
        circuit: d.circuit === undefined ? 0 : d.circuit === '' ? 1 : num(d.circuit, 1),
        follow: d.follow ? el.querySelector(d.follow) : null,
      };
    });
    darks.sort((p, q) => p.top - q.top);
    const merged = [];
    for (const z of darks) {
      const prev = merged[merged.length - 1];
      if (prev && z.top - prev.bottom < 60) prev.bottom = Math.max(prev.bottom, z.bottom);
      else merged.push(z);
    }
    const docH = document.documentElement.scrollHeight;
    for (const z of merged) z.last = z.bottom >= docH - 4;
    darks = merged;
  }

  const shapeFor = (scene) => (scene.shape === 'hero' ? shapes[HERO_SHAPES[heroIdx]] : shapes[scene.shape]) || shapes.scatter;

  function kick(amount) {
    for (let i = 0; i < N; i++) {
      const k = amount * (0.3 + delay[i]);
      vx[i] += dirx[i] * k; vy[i] += diry[i] * k; vz[i] += dirz[i] * k;
    }
  }

  /* ---------- Fond bleu nuit du haut de l'accueil ---------- */

  const WAVE = () => Math.min(46, H * 0.05);
  function waveY(x, base, dir) {
    return base + dir * WAVE() * (0.55 * Math.sin((x / W) * TAU * 0.9 + time * 0.25) + 0.45 * Math.sin((x / W) * TAU * 2.1 - time * 0.18 + 1.3));
  }
  // Tout le site est en bleu nuit : le fond vient de la page, le réseau est lumineux partout
  const ALL_NIGHT = true;
  function drawNight(sy) {
    if (ALL_NIGHT) {
      if (onDark !== true) { onDark = true; document.documentElement.classList.add('on-dark'); }
      return;
    }
    for (const z of darks) {
      const y0 = z.top - sy, y1 = z.bottom - sy;
      if (y1 < -60 || y0 > H + 60) continue;
      const top = z.top < 0 || z.first;
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, top ? NIGHT_TOP : NIGHT_LOW);
      g.addColorStop(0.5, NIGHT_MID);
      g.addColorStop(1, top ? NIGHT_LOW : NIGHT_TOP);
      ctx.fillStyle = g;
      const step = Math.max(12, W / 60);
      ctx.beginPath();
      if (top) { ctx.moveTo(W, Math.min(y0, 0) - 2); ctx.lineTo(0, Math.min(y0, 0) - 2); }
      else { ctx.moveTo(W, waveY(W, y0, 1)); for (let x = W; x >= 0; x -= step) ctx.lineTo(x, waveY(x, y0, 1)); ctx.lineTo(0, waveY(0, y0, 1)); }
      if (z.last) { ctx.lineTo(0, Math.max(y1, H) + 2); ctx.lineTo(W, Math.max(y1, H) + 2); }
      else for (let x = 0; x <= W + step; x += step) ctx.lineTo(Math.min(x, W), waveY(Math.min(x, W), y1, -1));
      ctx.closePath();
      ctx.fill();
      // liseré lumineux le long des vagues
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(124,196,245,.55)';
      ctx.beginPath();
      if (!z.last) for (let x = 0; x <= W + step; x += step) { const X = Math.min(x, W); x ? ctx.lineTo(X, waveY(X, y1, -1)) : ctx.moveTo(X, waveY(X, y1, -1)); }
      if (!top) for (let x = 0; x <= W + step; x += step) { const X = Math.min(x, W); x ? ctx.lineTo(X, waveY(X, y0, 1)) : ctx.moveTo(X, waveY(X, y0, 1)); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(200,236,255,.9)';
      ctx.beginPath();
      for (let k = 0; k < 9; k++) {
        const X = ((k + 0.5) / 9) * W + Math.sin(time * 0.3 + k) * 20, Y = z.last ? waveY(X, y0, 1) : waveY(X, y1, -1);
        ctx.moveTo(X + 2.2, Y); ctx.arc(X, Y, 2.2, 0, TAU);
      }
      ctx.fill();
    }
    // navigation claire tant qu'elle survole une zone sombre
    const over = darks.some((z) => z.top - sy <= 0 && z.bottom - sy > 72);
    if (over !== onDark) { onDark = over; document.documentElement.classList.toggle('on-dark', over); }
  }
  function darkAt(y, sy) {
    if (ALL_NIGHT) return 1;
    let v = 0;
    for (const z of darks) {
      const y0 = z.top < 0 ? -1e9 : z.top - sy, y1 = z.bottom - sy, m = H * 0.18;
      v = Math.max(v, clamp(Math.min(y - y0 + m, y1 - y + m) / (m * 2), 0, 1));
    }
    return v;
  }

  /* ---------- Boucle ---------- */

  function step(now) {
    const reel = clamp((now - last) / 1000 || 0.016, 0.001, 0.15);   // temps réel : la formation dure autant sur un appareil lent
    const dt = Math.min(reel, 0.05);
    last = now;
    const f = dt * 60;
    if (!REDUCED) time += dt;

    const sy = window.scrollY || 0;
    smooth += (sy - smooth) * (REDUCED ? 1 : 1 - Math.pow(0.0008, dt));
    vel += ((sy - prevSy) / dt - vel) * 0.14;
    prevSy = sy;
    mouse.sx += (mouse.nx - mouse.sx) * 0.05;
    mouse.sy += (mouse.ny - mouse.sy) * 0.05;
    energy += (energyTarget - energy) * 0.08;
    surge *= Math.pow(0.4, dt);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawNight(sy);
    if (!scenes.length) return;
    if (!REDUCED && !document.documentElement.classList.contains('en-ouverture')) birth += dt;   // le cerveau s'éveille après l'ouverture
    focusAmt += ((focusIdx >= 0 ? focusTarget : 0) - focusAmt) * 0.1;

    const c = smooth + H * 0.5;
    let sf = 0;
    for (let i = 1; i < scenes.length; i++) sf += clamp((c - scenes[i].top) / (H * BLEND) + 0.5, 0, 1);
    const ia = Math.min(Math.floor(sf), scenes.length - 1);
    const ib = Math.min(ia + 1, scenes.length - 1);
    const u = sf - ia;
    const a = scenes[ia], b = scenes[ib];
    const e = u * u * (3 - 2 * u);

    const geo = (sc) => {
      if (sc.follow) {
        const r = sc.follow.getBoundingClientRect(), k = sc.follow.children;
        let L = r.left, R = r.right;
        if (k.length) { L = k[0].getBoundingClientRect().left; R = k[k.length - 1].getBoundingClientRect().right; }
        return [(L + R) / 2, r.top + r.height * 0.55, Math.max((R - L) / 4.3, 20)];
      }
      return [sc.x * W, sc.y * H - clamp((c - sc.mid) / H, -1.5, 1.5) * sc.par * H, sc.S];
    };
    const ga = geo(a), gb = ia === ib ? ga : geo(b);
    let cx = lerp(ga[0], gb[0], e);
    let cy = lerp(ga[1], gb[1], e);
    const S = Math.max(lerp(ga[2], gb[2], e), 1);
    const alpha = lerp(a.alpha, b.alpha, e);
    const glow = lerp(a.glow, b.glow, e);
    const circuit = lerp(a.circuit, b.circuit, e);

    // dk : 1 quand le réseau se trouve sur le fond bleu nuit, 0 sur le bleu ciel
    const dk = darkAt(cy, sy);
    const P = {};
    for (const key in DARK) P[key] = mix(LIGHT[key], DARK[key], dk);
    const additive = dk > 0.5;

    drawAmbient(dk, P);

    // Réseaux, IA, cloud et commerce sont formés par les constellations du ciel (formation.js) : les neurones leur laissent la place
    const nA = IMAGES[a.shape], nB = ib !== ia ? IMAGES[b.shape] : undefined, FO = window.Formation;
    const kn = REDUCED ? 1 : 1 - clamp(((nA ? 1 - e : 0) + (nB ? e : 0)) * 1.7 - 0.2, 0, 1);
    window.Ciel.semer(W, H);
    let presence = 1;
    for (const n in FO) { FO[n].avancer(n === nA ? 1 - e > 0.5 : n === nB && e >= 0.5, reel, W, H, sy, time); presence = Math.min(presence, FO[n].ciel()); }

    // Derrière les métiers, le fond devient un ciel de constellations
    const ciel = clamp(sf * 1.6 - 0.5, 0, 1);
    let calmeCiel = () => 1, calmeTexte = calmeCiel;
    if (ciel > 0.01) {
      const zt = textes.map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.bottom > 0 && r.top < H);
      calmeCiel = (X, Y) => {
        return Math.min(calmeTexte(X, Y), clamp((Math.hypot(X - cx, Y - cy) / S - 0.75) / 0.5, 0.12, 1));
      };
      calmeTexte = (X, Y) => {
        let k = 1;
        for (const r of zt) k = Math.min(k, 0.15 + 0.85 * Math.min(1, Math.hypot(Math.max(r.left - X, 0, X - r.right), Math.max(r.top - Y, 0, Y - r.bottom)) / 70));
        return k;
      };
      window.Ciel.dessiner(ctx, 'nuit', sy, time, calmeCiel, mouse.active && !REDUCED ? [mouse.x, mouse.y] : null, ciel, presence);
    }

    // Halo central
    if (glow > 0.01) {
      const R = S * (1.7 + dk * 0.5);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      if (additive) {
        g.addColorStop(0, 'rgba(110,190,255,' + (0.42 * alpha * glow * (1 + surge * 0.6)).toFixed(3) + ')');
        g.addColorStop(0.35, 'rgba(40,110,220,' + (0.2 * alpha * glow).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(5,26,58,0)');
      } else {
        g.addColorStop(0, 'rgba(124,196,245,' + (0.4 * alpha * glow).toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(186,226,252,' + (0.16 * alpha * glow).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(238,247,255,0)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    if (circuit > 0.01) drawTraces(cx, cy, S, circuit * dk * alpha, P, dt);

    const A = shapeFor(a), B = shapeFor(b), single = A === B || u <= 0;
    const Ap = A.pts, Bp = B.pts;
    const aY = A.spin * time, aZ = A.tilt + A.roll * time;
    const bY = B.spin * time, bZ = B.tilt + B.roll * time;
    const caY = Math.cos(aY), saY = Math.sin(aY), caX = Math.cos(A.lean), saX = Math.sin(A.lean), caZ = Math.cos(aZ), saZ = Math.sin(aZ);
    const cbY = Math.cos(bY), sbY = Math.sin(bY), cbX = Math.cos(B.lean), sbX = Math.sin(B.lean), cbZ = Math.cos(bZ), sbZ = Math.sin(bZ);
    const caT = Math.cos(A.turn * time), saT = Math.sin(A.turn * time), cbT = Math.cos(B.turn * time), sbT = Math.sin(B.turn * time);
    // plat : 1 quand la forme est une image (vue de face, elle glisse un peu avec la souris au lieu de tourner)
    const plat = lerp(A.image ? 1 : 0, B.image ? 1 : 0, single ? 0 : e);
    const yaw = (Math.sin(time * 0.21) * 0.26 + mouse.sx * 0.3) * (1 - plat);
    const pitch = (Math.sin(time * 0.17) * 0.06 + mouse.sy * 0.16) * (1 - plat);
    const wa = single ? 1 : Math.pow(1 - e, 3), wb = single ? 0 : Math.pow(e, 3);
    const net = (A.image ? wa : 0) + (B.image ? wb : 0);         // netteté de l'image formée
    cx += plat * (mouse.sx * 16); cy += plat * (mouse.sy * 10 + (REDUCED ? 0 : Math.sin(time * 0.6) * 5));
    if (plat) {
      const tt = REDUCED ? null : time;
      if (REDUCED && A.image) window.Metiers.dessiner(ctx, A.image, cx, cy, S, wa * a.alpha, tt, glowSprite);
      if (REDUCED && !single && B.image) window.Metiers.dessiner(ctx, B.image, cx, cy, S, wb * b.alpha, tt, glowSprite);
    }
    if (!REDUCED) for (const n in FO) {
      const F = FO[n]; if (!F.etat) continue;
      // en repartant, une image reste à sa place pendant que la suivante se compose
      const T = n === nA ? a : n === nB ? b : null; if (T) F.lieu = [T.x * W, T.y * H, T.S, T.alpha];
      const [hx, hy, hs, ha] = F.lieu, X = hx + mouse.sx * 16, Y = hy + mouse.sy * 10 + Math.sin(time * 0.6) * 5;
      window.Metiers.dessiner(ctx, n, X, Y, hs, F.image() * ha, time, glowSprite);
      F.dessiner(ctx, X, Y, hs, ha, time, calmeTexte);
    }
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cpt = Math.cos(pitch), spt = Math.sin(pitch);

    const damp = Math.pow(0.8, f);
    const wAmp = 0.012 + energy * 0.05;
    const drag = vel * 4e-6 * f;
    const RAD = mobile ? 90 : 160, RAD2 = RAD * RAD;
    const push = (3 * f) / S;
    const sizeK = clamp(S / 300, 0.75, 1.35);
    const mouseOn = mouse.active && !REDUCED;
    let nearN = 0;

    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      let x = Ap[i3], y = Ap[i3 + 1], z = Ap[i3 + 2], t;
      t = x * caT - y * saT; y = x * saT + y * caT; x = t;
      t = x * caY + z * saY; z = -x * saY + z * caY; x = t;
      t = y * caX - z * saX; z = y * saX + z * caX; y = t;
      t = x * caZ - y * saZ; y = x * saZ + y * caZ; x = t;

      if (!single) {
        let ui = u * (1 + SPREAD) - delay[i] * SPREAD;
        if (ui > 0) {
          if (ui > 1) ui = 1;
          const ei = ui * ui * (3 - 2 * ui);
          let bx = Bp[i3], by = Bp[i3 + 1], bz = Bp[i3 + 2];
          t = bx * cbT - by * sbT; by = bx * sbT + by * cbT; bx = t;
          t = bx * cbY + bz * sbY; bz = -bx * sbY + bz * cbY; bx = t;
          t = by * cbX - bz * sbX; bz = by * sbX + bz * cbX; by = t;
          t = bx * cbZ - by * sbZ; by = bx * sbZ + by * cbZ; bx = t;
          const bu = Math.sin(ui * Math.PI) * BURST;
          x += (bx - x) * ei + dirx[i] * bu;
          y += (by - y) * ei + diry[i] * bu;
          z += (bz - z) * ei + dirz[i] * bu;
        }
      }

      const wv = Math.sin(time * wsp[i] + wph[i]);
      x += dirx[i] * wv * wAmp; y += diry[i] * wv * wAmp; z += dirz[i] * wv * wAmp;

      t = x * cyw + z * syw; z = -x * syw + z * cyw; x = t;
      t = y * cpt - z * spt; z = y * spt + z * cpt; y = t;

      if (REDUCED) {
        px[i] = x; py[i] = y; pz[i] = z;
      } else {
        let fx = x - tx[i], fy = y - ty[i], fz = z - tz[i];
        tx[i] = x; ty[i] = y; tz[i] = z;
        if (fx * fx + fy * fy + fz * fz > FF_MAX) { fx = 0; fy = 0; fz = 0; }
        else { fx /= f; fy /= f; fz /= f; }
        const s = stiff[i] * f;
        vx[i] = fx + (vx[i] - fx + (x - px[i]) * s) * damp;
        vy[i] = fy + (vy[i] - fy + (y - py[i]) * s - drag * (0.4 + delay[i] * 1.2)) * damp;
        vz[i] = fz + (vz[i] - fz + (z - pz[i]) * s) * damp;
        px[i] += vx[i] * f; py[i] += vy[i] * f; pz[i] += vz[i] * f;
      }

      const p = Math.min(CAM / Math.max(CAM + pz[i], 0.8), 1.9);
      const X = cx + px[i] * S * p, Y = cy + py[i] * S * p;

      if (mouseOn) {
        const dx = X - mouse.x, dy = Y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < RAD2) {
          const d = Math.sqrt(d2) + 0.01, fo = 1 - d / RAD, k = fo * fo * push;
          vx[i] += (dx / d) * k * 0.4; vy[i] += (dy / d) * k * 0.4;
          if (nearN < near.length && d2 < RAD2 * 0.6) near[nearN++] = i;
        }
      }

      if (!REDUCED && lit[i] > birth) { scrX[i] = -9999; scrY[i] = -9999; scrR[i] = 0; continue; }
      scrX[i] = X; scrY[i] = Y;
      scrR[i] = size[i] * p * sizeK * (1 + 0.22 * wv) * (pz[i] > 0.3 ? 0.7 : 1);
    }

    const al = alpha * kn;
    // Liaisons : les K plus proches voisins à l'écran, via une grille
    const LINK = clamp(S * (0.155 + energy * 0.08), 24, 110);
    linkNeighbours(LINK);

    ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
    const linkBase = (1 - net) * al * (additive ? 0.62 : 0.42) * (1 + energy * 0.6);
    ctx.lineWidth = additive ? 0.7 : 0.8;
    const L2 = LINK * LINK;
    for (let bucket = 0; bucket < 3; bucket++) {
      const lo = [0, 0.3, 0.6][bucket] * L2, hi = [0.3, 0.6, 1.01][bucket] * L2;
      ctx.strokeStyle = rgba(P.link, linkBase * [0.95, 0.55, 0.25][bucket]);
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const X = scrX[i], Y = scrY[i];
        if (X < -LINK || X > W + LINK || Y < -LINK || Y > H + LINK) continue;
        for (let k = 0; k < K; k++) {
          const j = nb[i * K + k];
          if (j < 0) break;
          const d2 = nd[i * K + k];
          if (d2 < lo || d2 >= hi) continue;
          if (j < i && (nb[j * K] === i || nb[j * K + 1] === i || nb[j * K + 2] === i)) continue;
          ctx.moveTo(X, Y); ctx.lineTo(scrX[j], scrY[j]);
        }
      }
      ctx.stroke();
    }

    // Synapse vers le curseur
    if (nearN) {
      ctx.strokeStyle = rgba(P.link, al * (additive ? 0.6 : 0.5));
      ctx.beginPath();
      for (let n = 0; n < nearN; n++) { ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(scrX[near[n]], scrY[near[n]]); }
      ctx.stroke();
    }

    // Neurones
    ctx.fillStyle = rgba(P.node, (1 - 0.8 * net) * al * (additive ? 0.95 : 0.8));
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      if (hub[i]) continue;
      const X = scrX[i], Y = scrY[i];
      if (X < -8 || X > W + 8 || Y < -8 || Y > H + 8) continue;
      const r = scrR[i];
      ctx.moveTo(X + r, Y); ctx.arc(X, Y, r, 0, TAU);
    }
    ctx.fill();
    for (let pass = 1; pass <= 2; pass++) {
      const col = pass === 2 ? P.gold : P.core;
      ctx.fillStyle = rgba(col, al);
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        if (hub[i] !== pass) continue;
        const X = scrX[i], Y = scrY[i];
        if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
        const r = scrR[i] * (additive ? 0.75 : 1);
        ctx.moveTo(X + r, Y); ctx.arc(X, Y, r, 0, TAU);
      }
      ctx.fill();
    }
    if (additive) {
      ctx.globalAlpha = al * dk * 0.75 * (1 - 0.72 * net);
      for (let i = 0; i < N; i++) {
        if (!hub[i]) continue;
        const X = scrX[i], Y = scrY[i];
        if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) continue;
        const R = scrR[i] * 7 * (1 + 0.35 * Math.sin(time * 2.1 + wph[i]));
        ctx.drawImage(glowSprite, X - R, Y - R, R * 2, R * 2);
      }
      ctx.globalAlpha = 1;
    }

    // Contours nets des symboles (fondu croisé pendant le morphing)
    if (additive) {
      const show = REDUCED ? 1 : clamp((birth - 1.2) / 1.4, 0, 1);
      const base = show * dk * OUTLINE;
      drawOutline(A, wa * base * a.alpha, cx, cy, S, P, [caT, saT, caY, saY, caX, saX, caZ, saZ, cyw, syw, cpt, spt], sizeK);
      if (!single) drawOutline(B, wb * base * b.alpha, cx, cy, S, P, [cbT, sbT, cbY, sbY, cbX, sbX, cbZ, sbZ, cyw, syw, cpt, spt], sizeK);
    }

    if (focusAmt > 0.02 && focusIdx >= 0) drawFocus(cx, cy, S, alpha, additive, P, LINK);

    if (al > 0.01) drawSignals(dt, al, additive, P, LINK);

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  // Trace le contour net d'une forme, avec la même rotation que ses neurones
  function drawOutline(sh, w, cx, cy, S, P, rot, sizeK) {
    const O = outlines[sh.name];
    if (!O || w < 0.01) return;
    const [cT, sT, cY, sY, cX, sX, cZ, sZ, cyw, syw, cpt, spt] = rot;
    const pulse = 0.82 + 0.18 * Math.sin(time * 1.4);
    const paths = [];
    for (const l of O) {
      const n = l.length / 3, pts = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) {
        let x = l[k * 3], y = l[k * 3 + 1], z = l[k * 3 + 2], t;
        t = x * cT - y * sT; y = x * sT + y * cT; x = t;
        t = x * cY + z * sY; z = -x * sY + z * cY; x = t;
        t = y * cX - z * sX; z = y * sX + z * cX; y = t;
        t = x * cZ - y * sZ; y = x * sZ + y * cZ; x = t;
        t = x * cyw + z * syw; z = -x * syw + z * cyw; x = t;
        t = y * cpt - z * spt; z = y * spt + z * cpt; y = t;
        const p = Math.min(CAM / Math.max(CAM + z, 0.8), 1.9);
        pts[k * 2] = cx + x * S * p; pts[k * 2 + 1] = cy + y * S * p;
      }
      paths.push(pts);
    }
    const trace = () => {
      ctx.beginPath();
      for (const pts of paths) {
        ctx.moveTo(pts[0], pts[1]);
        for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
      }
      if (O.rim) { ctx.moveTo(cx + O.rim * S, cy); ctx.arc(cx, cy, O.rim * S, 0, TAU); }
    };
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    trace();
    ctx.strokeStyle = rgba(P.link, 0.1 * w); ctx.lineWidth = 9 * sizeK; ctx.stroke();
    ctx.strokeStyle = rgba(P.link, 0.26 * w * pulse); ctx.lineWidth = 3.4 * sizeK; ctx.stroke();
    ctx.strokeStyle = rgba(P.core, 0.85 * w); ctx.lineWidth = 1.3 * sizeK; ctx.stroke();
    // une impulsion lumineuse parcourt chaque tracé
    ctx.globalAlpha = clamp(w, 0, 1);
    for (let i = 0; i < paths.length; i++) {
      const pts = paths[i], n = pts.length / 2;
      if (n < 6) continue;
      const k = Math.floor((((time * 0.22 + i * 0.37) % 1) + 1) % 1 * (n - 1));
      const R = 9 * sizeK;
      ctx.drawImage(glowSprite, pts[k * 2] - R, pts[k * 2 + 1] - R, R * 2, R * 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawFocus(cx, cy, S, alpha, additive, P, LINK) {
    const z = ZONES[focusIdx % ZONES.length];
    const zx = cx + z[0] * S, zy = cy + z[1] * S, R = S * 0.42, R2 = R * R;
    const col = additive ? [255, 214, 120] : [224, 161, 0];
    ctx.strokeStyle = rgba(col, alpha * focusAmt * 0.85);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const dx = scrX[i] - zx, dy = scrY[i] - zy;
      if (dx * dx + dy * dy > R2) continue;
      for (let k = 0; k < K; k++) {
        const j = nb[i * K + k];
        if (j < 0) break;
        ctx.moveTo(scrX[i], scrY[i]); ctx.lineTo(scrX[j], scrY[j]);
      }
    }
    ctx.stroke();
    ctx.globalAlpha = alpha * focusAmt * (additive ? 0.9 : 0.5);
    for (let i = 0; i < N; i++) {
      const dx = scrX[i] - zx, dy = scrY[i] - zy;
      if (dx * dx + dy * dy > R2) continue;
      const r = 5 + scrR[i] * 3;
      ctx.drawImage(glowSprite, scrX[i] - r, scrY[i] - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  function linkNeighbours(LINK) {
    const cols = Math.ceil(W / LINK) + 2, rows = Math.ceil(H / LINK) + 2;
    const size = cols * rows;
    if (cellHead.length < size) cellHead = new Int32Array(size);
    cellHead.fill(-1, 0, size);
    for (let i = 0; i < N; i++) {
      const X = scrX[i], Y = scrY[i];
      cellNext[i] = -1;
      if (X < -LINK || X > W + LINK || Y < -LINK || Y > H + LINK) continue;
      const cxi = Math.floor(X / LINK) + 1, cyi = Math.floor(Y / LINK) + 1;
      if (cxi < 0 || cyi < 0 || cxi >= cols || cyi >= rows) continue;
      const c = cyi * cols + cxi;
      cellNext[i] = cellHead[c]; cellHead[c] = i;
    }
    const L2 = LINK * LINK;
    nb.fill(-1);
    for (let i = 0; i < N; i++) {
      const X = scrX[i], Y = scrY[i];
      if (X < -LINK || X > W + LINK || Y < -LINK || Y > H + LINK) continue;
      const cxi = Math.floor(X / LINK) + 1, cyi = Math.floor(Y / LINK) + 1;
      const o = i * K;
      let found = 0;
      for (let gy = cyi - 1; gy <= cyi + 1; gy++) {
        if (gy < 0 || gy >= rows) continue;
        for (let gx = cxi - 1; gx <= cxi + 1; gx++) {
          if (gx < 0 || gx >= cols) continue;
          for (let j = cellHead[gy * cols + gx]; j >= 0; j = cellNext[j]) {
            if (j === i) continue;
            const dx = scrX[j] - X, dy = scrY[j] - Y, d2 = dx * dx + dy * dy;
            if (d2 > L2 || d2 < 4) continue;
            // insertion dans la liste triée des K plus proches
            let k = found < K ? found++ : K;
            if (k === K) { if (d2 >= nd[o + K - 1]) continue; k = K - 1; }
            while (k > 0 && nd[o + k - 1] > d2) { nd[o + k] = nd[o + k - 1]; nb[o + k] = nb[o + k - 1]; k--; }
            nd[o + k] = d2; nb[o + k] = j;
          }
        }
      }
    }
  }

  // Influx : des points lumineux qui sautent de neurone en neurone
  function drawSignals(dt, alpha, additive, P, LINK) {
    const rate = 1 + energy * 2.5 + surge * 2;
    const col = additive ? [255, 255, 255] : P.link;
    ctx.fillStyle = rgba(col, alpha);
    ctx.strokeStyle = rgba(P.node, alpha * 0.85);
    ctx.lineWidth = additive ? 1.4 : 1.6;
    ctx.beginPath();
    const heads = [];
    for (let s = 0; s < signals.length; s++) {
      const g = signals[s];
      if (g.b < 0 || nb[g.a * K] < 0) {
        g.a = Math.floor(rnd() * N); g.b = nb[g.a * K + Math.floor(rnd() * K)]; g.t = 0;
        if (g.b < 0) continue;
      }
      if (!REDUCED) g.t += dt * g.sp * rate * (60 / Math.max(LINK, 30));
      if (g.t >= 1) {
        g.a = g.b; g.t = 0;
        const nxt = nb[g.a * K + Math.floor(rnd() * K)];
        g.b = nxt;
        if (nxt < 0) continue;
      }
      const ax = scrX[g.a], ay = scrY[g.a], bx = scrX[g.b], by = scrY[g.b];
      if (ax < -40 || ax > W + 40 || ay < -40 || ay > H + 40) { g.b = -1; continue; }
      const X = lerp(ax, bx, g.t), Y = lerp(ay, by, g.t);
      const tt = Math.max(0, g.t - 0.35);
      ctx.moveTo(lerp(ax, bx, tt), lerp(ay, by, tt)); ctx.lineTo(X, Y);
      heads.push(X, Y);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let h = 0; h < heads.length; h += 2) { ctx.moveTo(heads[h] + 1.8, heads[h + 1]); ctx.arc(heads[h], heads[h + 1], 1.8, 0, TAU); }
    ctx.fill();
    if (additive) {
      ctx.globalAlpha = alpha * 0.5;
      for (let h = 0; h < heads.length; h += 2) ctx.drawImage(glowSprite, heads[h] - 9, heads[h + 1] - 9, 18, 18);
      ctx.globalAlpha = 1;
    }
  }

  // Pistes de circuit et influx qui remontent vers le cerveau
  function drawTraces(cx, cy, S, k, P, dt) {
    if (k < 0.01) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(P.trace, 0.34 * k);
    ctx.beginPath();
    for (const tr of traces) {
      const p = tr.pts;
      ctx.moveTo(cx + p[0] * S, cy + p[1] * S);
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(cx + p[i] * S, cy + p[i + 1] * S);
    }
    ctx.stroke();
    // pastilles de soudure
    ctx.fillStyle = rgba(P.node, 0.5 * k);
    ctx.beginPath();
    for (const tr of traces) {
      if (!tr.pad) continue;
      const p = tr.pts, n = p.length;
      const X = cx + p[n - 2] * S, Y = cy + p[n - 1] * S;
      ctx.moveTo(X + 2.4, Y); ctx.arc(X, Y, 2.4, 0, TAU);
      const X0 = cx + p[0] * S, Y0 = cy + p[1] * S;
      ctx.moveTo(X0 + 1.6, Y0); ctx.arc(X0, Y0, 1.6, 0, TAU);
    }
    ctx.fill();
    // influx : du bord vers le cerveau
    const rate = 1 + energy * 2 + surge * 3;
    ctx.globalAlpha = k;
    for (const tr of traces) {
      if (!REDUCED) tr.t += dt * tr.sp * rate;
      if (tr.t > 1) tr.t -= 1;
      const d = tr.len * (1 - tr.t);
      const [x1, y1] = traceAt(tr, d);
      const [x0, y0] = traceAt(tr, Math.min(tr.len, d + 0.35));
      const X = cx + x1 * S, Y = cy + y1 * S;
      const gr = ctx.createLinearGradient(cx + x0 * S, cy + y0 * S, X, Y);
      gr.addColorStop(0, 'rgba(90,180,255,0)');
      gr.addColorStop(1, 'rgba(200,240,255,.95)');
      ctx.strokeStyle = gr;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + x0 * S, cy + y0 * S);
      // suit la piste entre les deux points
      for (let i = tr.seg.length - 1; i >= 0; i--) {
        if (tr.seg[i] < d || tr.seg[i] > Math.min(tr.len, d + 0.35)) continue;
        ctx.lineTo(cx + tr.pts[i * 2] * S, cy + tr.pts[i * 2 + 1] * S);
      }
      ctx.lineTo(X, Y);
      ctx.stroke();
      ctx.drawImage(glowSprite, X - 7, Y - 7, 14, 14);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // Poussière de neurones d'ambiance, en parallaxe
  function drawAmbient(dk, P) {
    const span = H * 1.3;
    ctx.fillStyle = rgba(P.node, 1);
    for (let i = 0; i < ambient.length; i++) {
      const p = ambient[i];
      let y = (p.y * span - smooth * p.depth * 0.32) % span;
      if (y < 0) y += span;
      y -= H * 0.15;
      const x = p.x * W + Math.sin(time * 0.12 + p.ph) * 26 * p.depth - mouse.sx * 24 * p.depth;
      ctx.globalAlpha = p.alpha * (0.5 + 0.5 * Math.sin(time * 0.9 + p.ph)) * (0.55 + dk * 0.45);
      ctx.beginPath();
      ctx.arc(x, y, p.size * (0.6 + p.depth * 0.6), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  let rafId = 0;
  function loop(now) {
    rafId = 0;
    if (document.hidden || canvas.getBoundingClientRect().bottom < 0) return;   // hors de l'écran : au repos
    step(now);
    if (!REDUCED) schedule();
  }
  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  /* ---------- Événements ---------- */

  window.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    mouse.x = ev.clientX; mouse.y = ev.clientY;
    mouse.nx = (ev.clientX / W) * 2 - 1;
    mouse.ny = (ev.clientY / H) * 2 - 1;
    mouse.active = true;
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { mouse.active = false; });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });
  window.addEventListener('load', readScenes);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(readScenes);
  if ('ResizeObserver' in window) new ResizeObserver(readScenes).observe(document.body);
  window.addEventListener('scroll', schedule, { passive: true });
  document.addEventListener('visibilitychange', schedule);
  if (REDUCED) window.addEventListener('metier', schedule);   // l'image du métier vient de se charger

  init();
  schedule();

  /* ---------- API (même interface que l'ancienne constellation) ---------- */

  window.Constellation = {
    // Changement de légende dans le haut de page : une vague d'influx
    setHeroShape(i) {
      if (i === heroIdx) return;
      heroIdx = clamp(i | 0, 0, HERO_SHAPES.length - 1);
      surge = 1;
      if (!REDUCED) kick(0.012);
      schedule();
    },
    pulse(amount) { surge = 1; if (!REDUCED) kick(amount || 0.012); },
    // Niveau d'activité continu, 0 à 1 (bouton « Maintenir pour relier »)
    excite(level) { energyTarget = clamp(level || 0, 0, 1); },
    // Allume une zone du réseau (survol du menu) ; -1 éteint
    focus(i) { if (i >= 0) { focusIdx = i; focusTarget = 1; } else focusTarget = 0; },
  };
})();
