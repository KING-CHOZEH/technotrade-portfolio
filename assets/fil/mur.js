// Un fil de laiton en 3D, tendu le long de murs peints. La page défile vers le bas, les murs passent de droite à gauche,
// et chaque dessin se forme pendant que son mur entre. Une seule géométrie par mur, dessinée seulement quand quelque chose bouge.
import * as T from './three-fil.js?v=20261231d';

const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
const H = 10, DIST = H / 2 / Math.tan(12 * Math.PI / 180), COTES = 12;
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); }; // a > b : descend
const ecart = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0));

// Points à pas égal, puis arrondis : le fil n'a jamais d'angle vif. Un fil plus fin a un pas plus court.
// Un point = [x, y, z, épaisseur, axe de la roue ou rien, longueur de fil depuis le départ]
function lisser(P, long) {
  let Q = [[...P[0], 0]], reste = 0, fait = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = ecart(a, b), pas = long * Math.min(a[3], b[3]);
    let t = Math.max(0, pas - reste);
    for (; t < d; t += pas) { const k = t / d; Q.push([...[0, 1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k), k < .5 ? a[4] : b[4], fait + t]); }
    reste = d - (t - pas); fait += d;
  }
  Q.push([...P.at(-1), fait]);
  for (let n = 0; n < 5; n++) Q = Q.map((p, i) => i && i < Q.length - 1 ? [...[0, 1, 2, 3].map(j => (Q[i - 1][j] + 2 * p[j] + Q[i + 1][j]) / 4), p[4], p[5]] : p);
  return Q;
}

// Enduit : trois bruits superposés, raccordés bord à bord, pour un mur jamais tout à fait plat
function enduit() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), d = x.createImageData(n, n);
  let g = 11; const alea = () => (g = g * 16807 % 2147483647) / 2147483647;
  const grilles = [[8, 90], [16, 60], [64, 40]].map(([k, force]) => ({ k, force, v: Array.from({ length: k * k }, alea) }));
  const bruit = ({ k, v }, X, Y) => {
    const u = X / n * k, w = Y / n * k, i = u | 0, j = w | 0, f = u - i, h = w - j, s = t => t * t * (3 - 2 * t), a = (p, q) => v[(q % k) * k + p % k];
    return (a(i, j) * (1 - s(f)) + a(i + 1, j) * s(f)) * (1 - s(h)) + (a(i, j + 1) * (1 - s(f)) + a(i + 1, j + 1) * s(f)) * s(h);
  };
  for (let i = 0; i < n * n; i++) {
    const v = grilles.reduce((t, gr) => t + bruit(gr, i % n, i / n | 0) * gr.force, alea() * 40);
    d.data.set([v, v, v, 255], i * 4);
  }
  x.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.16, .16); t.anisotropy = 8;
  return t;
}

// Reflets du laiton : quatre panneaux de lumière dans une pièce chaude
function reflets(rendu) {
  const e = new T.Scene(); e.background = new T.Color(.62, .51, .29);
  const panneau = (x, y, z, l, h, v, c = '#fff') => {
    const m = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
  };
  panneau(-5, 6, 5, 7, 3, 9, '#fff3df'); panneau(7, 1, 4, 1.2, 9, 6); panneau(0, -7, 3, 9, 2, 1.4, '#ffcf8a'); panneau(-8, -1, 1, 1, 7, 3);
  const g = new T.PMREMGenerator(rendu), t = g.fromScene(e, .02).texture; g.dispose();
  return t;
}

/* zone : l'élément haut qui donne la course ; dedans, .fixe > canvas + .piste ; une <section data-mur="#couleur"> par mur.
   dessins : un tracé par mur ; prologue : avant le deuxième mur, le premier dessin se démêle (en nombre de murs de défilement) ; entree : le fil arrive par le bord gauche du premier mur ; prise : le fil finit branché ; ton(gauche, droite, x) : murs de part et d'autre de la couture, et place de la couture à l'écran en pixels. */
export function mur(zone, { dessins, prise = false, entree = false, prologue = 0, ton }) {
  const toile = zone.querySelector('canvas'), piste = zone.querySelector('.piste'), pages = [...piste.children], N = pages.length;
  const couleurs = pages.map(p => p.dataset.mur);
  const rendu = new T.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
  rendu.toneMapping = T.NeutralToneMapping; rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .5, 80); scene.environment = reflets(rendu);
  const soleil = new T.DirectionalLight('#fffaf2', 3.2); soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.radius = 4; soleil.shadow.bias = -.0006;
  scene.add(soleil, soleil.target, new T.HemisphereLight('#eaf1ff', '#a9b2c2', 1.15));
  const laiton = new T.MeshPhysicalMaterial({ color: '#ffbd2b', side: T.DoubleSide, metalness: 1, roughness: .2, envMapIntensity: 1.2, clearcoat: .4, clearcoatRoughness: .2 });
  // Le courant : une lueur qui court dans le fil une fois le dessin formé (u : place, f : force, k : finesse)
  const courant = { u: { value: 0 }, f: { value: 0 }, k: { value: 1 } };
  // Le nœud se défait par le bout qui mène à la suite (demele, de 0 à 1). Les roues dentées : chaque point du fil tourne autour de son axe (x, y, tours par tour de manivelle), son ombre aussi
  const demele = { value: 0 }, TIRER = 'float t = rang < 0. ? 0. : smoothstep(0., 1., demele * 1.75 - (1. - rang) * .75);';
  const manivelle = { value: 0 }, TOURNER = 'float g = axe.z * manivelle; mat2 rot = mat2(cos(g), sin(g), -sin(g), cos(g));\n';
  // Le doigt : la souris (ou le toucher) accroche le fil, qui s'écarte puis vibre comme une corde (doigt : place, pousse : écart)
  const doigt = { value: new T.Vector3() }, pousse = { value: new T.Vector3() }, elanDoigt = new T.Vector3();
  const VIBRER = 'vec2 dm = transformed.xy - doigt.xy; float pm = exp(-dot(dm, dm) * .55); transformed.xy += pousse.xy * pm; transformed.z += length(pousse) * pm * .35;';
  const engrener = s => {
    s.uniforms.doigt = doigt; s.uniforms.pousse = pousse; s.uniforms.manivelle = manivelle; s.uniforms.demele = demele;
    s.vertexShader = 'attribute vec3 axe, tendu, tenduN; attribute float rang; uniform float manivelle, demele; uniform vec3 doigt, pousse;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ ${TIRER} transformed = mix(transformed, tendu, t); } { ${TOURNER} transformed.xy = axe.xy + rot * (transformed.xy - axe.xy); } { ${VIBRER} }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{ ${TIRER} objectNormal = normalize(mix(objectNormal, tenduN, t) + 1e-5); } { ${TOURNER} objectNormal.xy = rot * objectNormal.xy; }`);
  };
  const ombre = new T.MeshDepthMaterial({ depthPacking: 3201 }); ombre.onBeforeCompile = engrener; // 3201 : RGBADepthPacking
  laiton.onBeforeCompile = s => {
    engrener(s);
    s.uniforms.cU = courant.u; s.uniforms.cF = courant.f; s.uniforms.cK = courant.k;
    s.vertexShader = 'attribute float place; varying float vPlace;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = place;');
    s.fragmentShader = 'uniform float cU, cF, cK; varying float vPlace;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat e = (vPlace - cU) * cK; totalEmissiveRadiance += vec3(1., .6, .16) * cF * exp(-e * e);');
  };
  const relief = enduit(), murs = new T.Group(), objets = new T.Group(); scene.add(murs, objets);

  let L = 1, HT = 1, W = 1, etroit = false, fil, Q = [], bouts = [], segments = 0, fiche, voyant, tete, finesse = 1, roues = [], noeud = null;

  // Téléphone : le dessin tient entre l'en-tête et le texte, quelle que soit la hauteur d'écran
  const haut = () => 5 - 84 / HT * H, pied = () => HT <= 780 ? .7 : .3;
  const densite = () => rendu.setPixelRatio(Math.min(devicePixelRatio || 1, etroit ? 1.75 : 2) * finesse);
  const vider = groupe => { groupe.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== laiton) o.material.dispose(); }); groupe.clear(); };

  // Chaque mur est éclairé comme une pièce de musée : une nappe de lumière sur le dessin, plus douce vers les bords
  function batirMurs() {
    vider(murs);
    for (let i = -1; i <= N; i++) {
      const n = borne(i, 0, N - 1), sombre = pages[n].classList.contains('s'), fond = sombre ? .62 : .84, eclat = sombre ? 1.1 : .22;
      const g = new T.PlaneGeometry(W, H * 1.6, 40, 24), uv = g.attributes.uv, pos = g.attributes.position, teinte = new Float32Array(uv.count * 3);
      for (let k = 0; k < uv.count; k++) {
        const x = (pos.getX(k) - (etroit ? 0 : W * .235)) / (etroit ? 3.6 : W * .3), y = (pos.getY(k) - (etroit ? 2.2 : .3)) / (etroit ? 3.2 : 4.6);
        teinte.fill(fond + eclat * Math.exp(-x * x - y * y), k * 3, k * 3 + 3);
        uv.setXY(k, (uv.getX(k) + i) * W, uv.getY(k) * H * 1.6);
      }
      g.setAttribute('color', new T.BufferAttribute(teinte, 3));
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: couleurs[n], vertexColors: true, roughness: .9, bumpMap: relief, bumpScale: 1.7, envMapIntensity: 0 }));
      m.position.x = i * W; m.receiveShadow = true; m.userData = { teinte: m.material.color.clone(), nuit: sombre ? .72 : .3 }; murs.add(m);
    }
  }

  // Tous les dessins bout à bout, reliés par un fil qui passe sous le texte
  function batirFil(ech) {
    const dx = etroit ? 0 : W * .235, dy = etroit ? (haut() + pied()) / 2 : .1, bas = etroit ? -.42 : -4.2, z = .3, tout = []; bouts = []; roues = dessins.map(() => false);
    dessins.forEach((dessin, i) => {
      const k = i ? ech : ech * (etroit ? .9 : .95), y = i ? dy : dy - (etroit ? .12 : .2); // le nœud reste sous le menu
      const axes = new Map(), axe = a => { if (!a) return; if (!axes.has(a)) axes.set(a, [i * W + dx + a.x * k, y + a.y * k, a.v]); roues[i] = true; return axes.get(a); };
      const P = dessin().map((p, n) => [i * W + dx + p[0] * k, y + p[1] * k, p[2] === undefined ? (.34 + .1 * Math.sin(n * .13)) * Math.min(1, ech / 1.3) : p[2] * k * .8 + .1, p[3] ?? 1, axe(p[4])]);
      if ((i || entree) && etroit) tout.push([(i - .5 - (i ? 0 : .12)) * W, P[0][1], z, 1]);
      if ((i || entree) && !etroit) tout.push([(i - (i ? .4 : .62)) * W, bas, z, 1], [P[0][0] - .9, bas, z, 1], [P[0][0] - .15, bas + .5, z, 1]);
      const debut = tout.length; tout.push(...P);
      if (i < N - 1 && !etroit) { const e = P.at(-1); tout.push([e[0] + .15, bas + .5, z, 1], [e[0] + .9, bas, z, 1]); }
      bouts.push([debut, tout.length - 1]);
    });
    const long = [0]; for (let i = 1; i < tout.length; i++) long.push(long[i - 1] + ecart(tout[i - 1], tout[i]));
    // Démêlé, le fil se tend sous le dessin, jusqu’au pied du deuxième dessin
    const fin = bouts[0][1] + (etroit ? 1 : 2), jeu = etroit ? 0 : -.4;
    noeud = prologue ? { bout: (long[fin] + jeu + W * .12) / long.at(-1), long: long[fin] + jeu, x0: etroit ? -W * .62 : dx - W * .26, x1: tout[fin][0] + jeu, y: tout[fin][1], z } : null;
    // [début, fin, fin prolongée jusqu'au-delà du bord de l'écran]
    bouts = bouts.map(([a, b], i) => [long[a], long[b], i < N - 1 ? Math.min(long[b] + W * .32, long[bouts[i + 1][0]]) : long[b]].map(l => l / long.at(-1)));

    Q = lisser(tout, .034 * Math.min(1.5, ech)); // arrondis à l'échelle du dessin
    segments = Q.length - 1;
    const rayon = (etroit ? .062 : .074) * Math.max(.75, ech / 1.5);
    const pos = new Float32Array(Q.length * COTES * 3), nor = new Float32Array(Q.length * COTES * 3), idx = new Uint32Array(segments * COTES * 6), place = new Float32Array(Q.length * COTES), axe = new Float32Array(Q.length * COTES * 3), tendu = new Float32Array(axe.length), tenduN = new Float32Array(axe.length), rang = new Float32Array(place.length).fill(-1);
    const t = new T.Vector3(), n = new T.Vector3(0, 0, 1), b = new T.Vector3();
    for (let i = 0; i < Q.length; i++) {
      const p = Q[Math.max(0, i - 1)], q = Q[Math.min(segments, i + 1)];
      t.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
      place.fill(Q[i][5] / Q[segments][5], i * COTES, (i + 1) * COTES);
      for (let k = 0; k < COTES; k++) {
        const a = k / COTES * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = (i * COTES + k) * 3;
        for (let j = 0; j < 3; j++) { const v = n.getComponent(j) * c + b.getComponent(j) * s; nor[o + j] = v; pos[o + j] = Q[i][j] + v * rayon * Q[i][3]; }
        if (noeud && Q[i][5] <= noeud.long) {
          const u = Q[i][5] / noeud.long, y = rayon * c, z = rayon * s; rang[i * COTES + k] = u;
          tendu.set([noeud.x0 + (noeud.x1 - noeud.x0) * u, noeud.y + y, noeud.z + z], o); tenduN.set([0, c, s], o);
        }
        if (Q[i][4]) axe.set(Q[i][4], o);
        if (i < segments) { const e = i * COTES + k, f = i * COTES + (k + 1) % COTES; idx.set([e, e + COTES, f, f, e + COTES, f + COTES], e * 6); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('place', new T.BufferAttribute(place, 1)); for (const [nom, v, n] of [['axe', axe, 3], ['tendu', tendu, 3], ['tenduN', tenduN, 3], ['rang', rang, 1]]) g.setAttribute(nom, new T.BufferAttribute(v, n));
    g.setIndex(new T.BufferAttribute(idx, 1));
    if (fil) { fil.geometry.dispose(); fil.geometry = g; } else { fil = new T.Mesh(g, laiton); fil.customDepthMaterial = ombre; fil.castShadow = fil.receiveShadow = true; fil.frustumCulled = false; scene.add(fil); }
    return rayon;
  }

  // Le bout du fil et, sur le dernier mur, la prise où il se branche
  function batirObjets(ech, rayon) {
    vider(objets); fiche = voyant = null;
    tete = new T.Mesh(new T.SphereGeometry(rayon, 16, 12), laiton); tete.castShadow = true; objets.add(tete);
    if (!prise) return;
    const g = new T.Group(), e = Q.at(-1);
    const bloc = (x, y, z, c, X, Y, Z) => {
      const m = new T.Mesh(new T.BoxGeometry(x, y, z), new T.MeshPhysicalMaterial({ color: c, roughness: .5, clearcoat: .4 }));
      m.position.set(X, Y, Z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
    };
    bloc(1.5, 1.5, .14, '#f3efe6', .95, 0, -.2); bloc(.72, .62, .16, '#d9d4c8', .72, 0, -.1); fiche = bloc(.62, .34, .3, '#f8f6f0', .22, 0, .02);
    voyant = new T.Mesh(new T.SphereGeometry(.06, 16, 12), new T.MeshStandardMaterial({ color: '#10381f', emissive: '#56e08b', emissiveIntensity: 0 }));
    voyant.position.set(1.42, .5, -.1); g.add(voyant); g.position.set(...e); g.scale.setScalar(ech); objets.add(g);
  }

  function batir() {
    L = innerWidth; HT = toile.clientHeight; etroit = L < 860;
    cam.aspect = L / HT; cam.updateProjectionMatrix(); W = H * cam.aspect; densite(); rendu.setSize(L, HT, false);
    const ech = etroit ? Math.min(W * .84 / 5.2, (haut() - pied()) / 4.4) : Math.min(W * .44 / 5, 7.2 / 4.8);
    batirMurs(); batirObjets(ech, batirFil(ech));
    const c = soleil.shadow.camera, q = W * .62 + 3; Object.assign(c, { left: -q, right: q, top: 9, bottom: -9, near: 1, far: 40 }); c.updateProjectionMatrix();
    zone.style.height = (N - 1 + PRO) * (etroit ? 95 : 105) + 100 + POSE + 'svh'; lire();
  }

  // POSE : en fin de suite, le dernier mur reste entier avant que la section suivante ne monte (en svh)
  const POSE = 36, course = () => zone.offsetHeight - innerHeight - innerHeight * POSE / 100;
  const PRO = CALME ? 0 : prologue; let tire = 0;
  let but = 0, ici = 0, bx = 0, by = 0, sx = 0, sy = 0, depart = 0, avance = CALME ? 1 : 0, trame = 0, avant = 0, vis = false, actif = -1, lentes = 0, mesures = 0, elan = null, rappel = 0, pAvant = 0;
  function lire() {
    const r = zone.getBoundingClientRect(); but = borne(-r.top / course()) * (N - 1 + PRO);
    if (PRO) { tire = borne((but - .04) / PRO); but = Math.max(0, but - PRO); }
    const mur = Math.floor(but); but = mur + lisse(.14, .86, but - mur); // chaque mur marque un temps d'arrêt, texte entier
    if (CALME) but = Math.round(but); // animations réduites : on change de mur sans glisser
    demander();
  }
  function image(n) {
    trame = 0; const dt = avant ? n - avant : 16; avant = n;
    // Appareil lent : la finesse baisse par paliers, le mouvement reste
    if (dt < 200 && ++mesures) { if (dt > 30) lentes++; if (mesures === 40) { if (lentes > 24 && finesse > .5) { finesse -= .25; densite(); rendu.setSize(L, HT, false); } mesures = lentes = 0; } }
    const k = CALME ? 1 : 1 - Math.exp(-Math.min(50, dt) / 130);
    depart ||= n; if (avance < 1) avance = Math.min(1, (n - depart) / 3200);
    ici += (but - ici) * k; if (Math.abs(but - ici) < .0004) ici = but;
    demele.value += (tire - demele.value) * k; if (Math.abs(tire - demele.value) < .0006) demele.value = tire;
    sx += (bx - sx) * k * .5; sy += (by - sy) * k * .5;
    // D'un mur à l'autre, la caméra prend du recul puis se rapproche ; le texte suit la même échelle
    const p = ici, x = p * W, entre = p - Math.floor(p), recul = 1 + (CALME ? 0 : etroit ? .07 : .17) * 4 * entre * (1 - entre);
    piste.style.transform = `scale(${1 / recul}) translate3d(${-p * L}px,0,0)`;
    cam.position.set(x + sx * 1.1, -sy * .7, DIST * recul * (1 - .03 * Math.abs(sx))); cam.lookAt(x, -sy * .35, 0); // on tourne autour du mur sans jamais découvrir le voisin
    // La lumière baisse sur le mur qu'on quitte et monte sur celui qui arrive ; elle suit aussi un peu la souris
    const aube = CALME ? 1 : lisse(0, .5, avance);
    murs.children.forEach((m, i) => { const l = lisse(1, .25, Math.abs(p - borne(i - 1, 0, N - 1))) * aube; m.material.color.copy(m.userData.teinte).multiplyScalar(1 - m.userData.nuit * (1 - l)); });
    soleil.position.set(x - 7 + sx * 7, 9 - sy * 5, 9); soleil.target.position.set(x, 0, 0);
    // Le fil devance le regard : chaque dessin se forme pendant qu'il entre
    let f = bouts[0][1] * (1 - (1 - avance) ** 2.2);
    for (let i = 1; i < N; i++) { const a = lisse(i - .82, i - .12, p); if (a > 0) f = bouts[i - 1][2] + (bouts[i][2] - bouts[i - 1][2]) * a; }
    if (demele.value > 0) f = Math.max(f, bouts[0][1] + (noeud.bout - bouts[0][1]) * lisse(0, .3, demele.value));
    if (CALME) f = 1;
    let s = 1; for (let bas = 1, h = segments; bas <= h;) { const m = bas + h >> 1; if (Q[m][5] <= f * Q[segments][5] + 1e-4) { s = m; bas = m + 1; } else h = m - 1; } // le point du fil à cette longueur
    fil.geometry.setDrawRange(0, s * COTES * 6);
    // Les roues tournent tant que leur mur est en vue, et plus vite quand on défile
    const tourne = !CALME && roues.some((r, i) => r && Math.abs(p - i) < .9);
    if (tourne) manivelle.value += Math.min(50, dt) * .0042 + (p - pAvant) * 9;
    pAvant = p;
    const [tx, ty, tz, te, ta] = Q[s], g = ta ? ta[2] * manivelle.value : 0, [ax, ay] = ta || [tx, ty];
    tete.position.set(ax + (tx - ax) * Math.cos(g) - (ty - ay) * Math.sin(g), ay + (tx - ax) * Math.sin(g) + (ty - ay) * Math.cos(g), tz); tete.scale.setScalar(te);
    if (fiche) { const fin = f > .995; fiche.visible = f > .96; fiche.position.x = fin ? .22 : -.3; voyant.material.emissiveIntensity = fin ? 2.4 : 0; }
    // Arrivé devant un mur, le courant passe dans le dessin, puis de temps en temps
    const c = Math.round(p); if (!CALME) {
      if (c !== actif) { elan = null; clearTimeout(rappel); rappel = 0; courant.f.value = 0; }
      if (elan === null && !rappel && avance === 1 && Math.abs(p - c) < .02) elan = n;
      if (elan !== null) {
        const [u, v] = bouts[c], k = (n - elan) / 1500; courant.u.value = u + (v - u) * (k * 1.2 - .1); courant.k.value = 14 / (v - u); courant.f.value = 5 * lisse(0, .15, k) * lisse(1, .85, k);
        if (k >= 1) { elan = null; courant.f.value = 0; rappel = setTimeout(() => { rappel = 0; demander(); }, 900); }
      }
    }
    if (c !== actif) { actif = c; pages.forEach((e, i) => e.classList.toggle('la', i <= c)); }
    const m = borne(Math.floor(p), 0, N - 1); ton(pages[m], pages[borne(m + 1, 0, N - 1)], L * (.5 + (m + .5 - p) / recul));
    // La corde : rappel vers sa place, amorti en une seconde environ
    const q = Math.min(32, dt) / 1000, P = pousse.value; for (let j = 0; j < 4; j++) { elanDoigt.addScaledVector(P, -900 * q / 4).multiplyScalar(Math.exp(-6.5 * q / 4)); P.addScaledVector(elanDoigt, q / 4); }
    const corde = P.length() + elanDoigt.length() / 30 > .004; if (!corde) { P.set(0, 0, 0); elanDoigt.set(0, 0, 0); }
    rendu.render(scene, cam); toile.classList.add('prete');
    if (tourne || corde || avance < 1 || elan !== null || ici !== but || demele.value !== tire || Math.abs(bx - sx) + Math.abs(by - sy) > .003) demander(); else avant = 0;
  }
  function demander() { if (!trame && vis && !document.hidden && fil) trame = requestAnimationFrame(image); }

  new IntersectionObserver(([e]) => { vis = e.isIntersecting; avant = 0; demander(); }, { rootMargin: '20%' }).observe(zone);
  addEventListener('scroll', lire, { passive: true }); document.addEventListener('visibilitychange', () => { avant = 0; demander(); });
  let largeur = 0; new ResizeObserver(() => { if (innerWidth !== largeur || Math.abs(toile.clientHeight - HT) > 90) { largeur = innerWidth; batir(); } }).observe(toile);
  if (!CALME) addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !vis) return; bx = e.clientX / innerWidth - .5; by = e.clientY / innerHeight - .5; demander(); }, { passive: true });

  // Le fil répond au passage de la souris et au toucher
  const toucher = (e, dx, dy) => {
    const r = toile.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) return;
    const u = H / HT; doigt.value.set(ici * W + (e.clientX - L / 2) * u, (HT / 2 - (e.clientY - r.top)) * u - sy * .35, 0);
    elanDoigt.x = borne(elanDoigt.x + dx * u * 12, -13, 13); elanDoigt.y = borne(elanDoigt.y - dy * u * 12, -13, 13); demander();
  };
  if (!CALME) {
    let X = null, Y = 0;
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (X !== null && vis) toucher(e, e.clientX - X, e.clientY - Y); X = e.clientX; Y = e.clientY; }, { passive: true });
    zone.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) toucher(e, 14, -26); }, { passive: true });
  }

  const aller = i => scrollTo({ top: zone.offsetTop + (i && i + PRO) / (N - 1 + PRO) * course(), behavior: 'auto' });
  // Au clavier, un lien visé amène son mur
  piste.addEventListener('focusin', e => { const i = pages.indexOf(e.target.closest('section')); piste.parentElement.scrollLeft = 0; if (Math.abs(but - i) > .4) aller(i); });
  return { aller };
}
