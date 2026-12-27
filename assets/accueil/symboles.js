// Symboles du site (bouclier, cerveau, nuage, réseau, globe), repris du réseau de neurones actuel : lignes de points 3D.
window.SYMBOLES = (() => {
  const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, SHW = 0.8;
  function shieldW(y) {
    if (y < -1 || y > 1) return 0;
    if (y < -0.1) return SHW;
    return SHW * Math.pow(Math.cos(((y + 0.1) / 1.1) * Math.PI / 2), 0.7);
  }
  const shieldZ = (x, y) => -0.3 * Math.max(0, 1 - (x * x) / (SHW * SHW)) * (0.55 + 0.45 * (1 - y * y));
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

    return O;
  }
  return genOutlines();
})();
