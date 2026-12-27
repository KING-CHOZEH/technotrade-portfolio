// Finitions : boutons aimantés, cartes et téléphone en relief, prix qui défilent, heure de Cotonou, formulaire vivant, son en option
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], racine = document.documentElement;
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches, SOURIS = matchMedia('(hover: hover) and (pointer: fine)').matches;
const borne = (v, a, b) => Math.min(b, Math.max(a, v));

if (SOURIS && !CALME) {
  // Boutons : ils s'inclinent vers la souris, puis reprennent leur place
  for (const b of $$('.btn')) {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transition = 'translate .12s ease-out,background-color .2s,transform .25s'; b.style.translate = `${borne((e.clientX - r.left - r.width / 2) * .22, -12, 12)}px ${borne((e.clientY - r.top - r.height / 2) * .3, -8, 8)}px`; });
    b.addEventListener('pointerleave', () => { b.style.transition = 'translate .7s cubic-bezier(.2,1.6,.35,1),background-color .2s,transform .25s'; b.style.translate = ''; });
  }
  // Cartes et téléphone : relief et reflet qui suivent la souris
  for (const [q, f] of [['.carte', 7], ['.tel', 12]]) for (const c of $$(q)) {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--ry', (x - .5) * f + 'deg'); c.style.setProperty('--rx', (.5 - y) * f + 'deg'); c.style.setProperty('--lx', x * 100 + '%'); c.style.setProperty('--ly', y * 100 + '%'); });
    c.addEventListener('pointerleave', () => ['--rx', '--ry'].forEach(n => c.style.removeProperty(n)));
  }
  // Film : le bouton de lecture accompagne la souris
  const figure = $('.film figure'), lire = $('#reelPlay');
  if (figure) figure.addEventListener('pointermove', e => { const r = figure.getBoundingClientRect(); lire.style.setProperty('--px', borne(e.clientX - r.left - r.width * .5, -r.width * .4, r.width * .4) + 'px'); lire.style.setProperty('--py', borne(e.clientY - r.top - r.height * .44, -r.height * .32, r.height * .34) + 'px'); });
  if (figure) figure.addEventListener('pointerleave', () => ['--px', '--py'].forEach(n => lire.style.removeProperty(n)));
}

// Prix : les chiffres défilent comme un compteur ; le vrai texte reste lisible par tous
if (!CALME) {
  const vus = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('compte'); vus.unobserve(e.target); } }), { threshold: .9 });
  for (const s of $$('.carte strong,.rapport .bas strong')) {
    const n = s.firstChild; if (n.nodeType !== 3 || !/\d/.test(n.data)) continue;
    const vrai = document.createElement('span'), vue = document.createElement('span'); vrai.className = 'lu'; vrai.textContent = n.data; vue.setAttribute('aria-hidden', 'true'); let i = 0;
    for (const c of n.data) if (/\d/.test(c)) { const r = document.createElement('span'), t = document.createElement('span'); r.className = 'roue'; t.textContent = [...'0123456789'].join('\n'); t.style.setProperty('--n', c); t.style.setProperty('--i', i++); r.append(t); vue.append(r); } else vue.append(c === ' ' ? '\u00a0' : c);
    n.replaceWith(vrai, vue); vus.observe(s);
  }
}

// Tableau de bord : à son arrivée, chaque contrôle est lu puis passe au vert, et la note monte avec eux. Sans script, le rapport est déjà complet.
if ($('.rapport')) {
  const rapport = $('.rapport'), note = $('.rapport .jauge b'), lignes = $$('.rapport dd');
  for (const d of lignes) {
    const v = document.createElement('span'); v.className = 'verdict'; v.append(...d.childNodes);
    v.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" stroke-width="1.2"/><path pathLength="1" d="${d.classList.contains('ok') ? 'm6 10.4 2.7 2.7L14 7.4' : 'M10 5.6v5M10 14v.2'}"/></svg>`); d.append(v);
  }
  if (!CALME) {
    const ETAPES = [['E', 7, '#FF7A5C'], ['D', 26, '#FF9A4D'], ['C', 48, '#FFB648'], ['C', 60, '#FFC04A'], ['B', 80, '#F5B301']];
    let part = 0, but = ETAPES[0][1], anime = 0, avant = 0;
    const avancer = n => { const d = Math.min(120, n - (avant || n)); avant = n; part += (but - part) * (1 - Math.exp(-d / 150)); if (Math.abs(but - part) < .1) part = but; note.style.setProperty('--part', part.toFixed(2) + '%'); if (part === but) anime = avant = 0; else anime = requestAnimationFrame(avancer); };
    const noter = i => { const [l, p, c] = ETAPES[i]; if (note.dataset.n !== l) { note.dataset.n = l; note.classList.remove('monte'); void note.offsetWidth; note.classList.add('monte'); } note.style.setProperty('--teinte', c); but = p; if (!anime) anime = requestAnimationFrame(avancer); };
    const attendre = ms => new Promise(r => setTimeout(r, ms));
    let parti = false;
    async function construire() {
      if (parti) return; parti = true; vus.disconnect(); await attendre(260);
      for (const [i, d] of lignes.entries()) { d.classList.add('lit'); await attendre(430); d.classList.replace('lit', 'passe'); noter(i + 1); await attendre(170); }
      note.classList.add('sacre'); await attendre(1200); rapport.classList.remove('vivant'); note.classList.remove('monte', 'sacre'); delete note.dataset.n; note.style.removeProperty('--teinte');
    }
    // il part dès que les premiers contrôles se voient, ou un instant après la note si l'on s'arrête dessus
    const vus = new IntersectionObserver(L => L.forEach(e => { if (!e.isIntersecting) return; if (e.target === note) setTimeout(construire, 900); else construire(); }), { threshold: .95 });
    if (rapport.getBoundingClientRect().bottom > 0) { rapport.classList.add('vivant'); noter(0); vus.observe(note); lignes.forEach(d => vus.observe(d)); }
  }
}

// Certifications : un reflet traverse chaque badge, découpé à sa forme
{
  const badges = [...document.querySelectorAll('.badges img')].map((im, i) => { const b = document.createElement('span'); b.className = 'bdg'; b.style.setProperty('--i', i); b.style.setProperty('--badge', `url("${im.src}")`); im.replaceWith(b); b.append(im); return b; });
  const briller = (b, d) => { b.style.setProperty('--i', d); b.classList.remove('brille'); void b.offsetWidth; b.classList.add('brille'); };
  const vus = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { briller(e.target, badges.indexOf(e.target)); vus.unobserve(e.target); } }), { threshold: .8 });
  for (const b of badges) { vus.observe(b); b.addEventListener('pointerenter', () => briller(b, 0)); }
}

// Heure de Cotonou et délai de réponse, celui du site : en semaine avant 18 h, réponse le soir même avant 21 h
if ($('.mot-devis[data-heure]')) {
  const p = document.createElement('p'); p.className = 'heure'; $('.mot-devis').append(p);
  const f = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Porto-Novo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const dire = () => { const o = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value])), soir = !/^(sam|dim)/.test(o.weekday) && +o.hour < 18; p.classList.toggle('soir', soir); p.textContent = `À Cotonou, il est ${+o.hour} h ${o.minute}. ` + (soir ? 'Écrivez maintenant : réponse ce soir, avant 21 h.' : 'Vous pouvez écrire à toute heure.'); };
  dire(); setInterval(dire, 20000);
}

// Formulaire : la ligne avance avec les champs remplis (l'envoi est dans assets/site.js)
if ($('#quoteForm')) {
  const f = $('#quoteForm'), C = [...f.querySelectorAll('.qfield input,.qfield textarea')];
  const avance = () => { C.forEach(c => c.closest('label').classList.toggle('bon', c.value.trim().length > 1)); f.style.setProperty('--fait', C.filter(c => c.value.trim().length > 1).length / C.length); };
  f.addEventListener('input', avance); f.addEventListener('reset', () => setTimeout(avance)); avance();
  new MutationObserver(() => { if ($('.quote-card').classList.contains('is-sent')) note([523, 659, 784], .09); }).observe($('.quote-card'), { attributes: true, attributeFilter: ['class'] });
}

// Téléphones : la barre du navigateur prend la couleur de la section
{
  const m = $('meta[name=theme-color]'); let dernier = '';
  const teinte = () => { let c = 'rgb(4, 20, 46)'; for (const s of $$('main>section')) if (s.getBoundingClientRect().top <= 8) c = getComputedStyle(s).backgroundColor; if (c !== dernier) m.content = dernier = c; };
  addEventListener('scroll', teinte, { passive: true }); teinte();
}

// Son : coupé par défaut, fabriqué sur place (aucun fichier à télécharger)
let son = null;
function note(F, v = .05) {
  if (!son) return; const t = son.c.currentTime;
  F.forEach((f, i) => { const o = son.c.createOscillator(), g = son.c.createGain(), d = t + i * .07; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, d); g.gain.linearRampToValueAtTime(v, d + .03); g.gain.exponentialRampToValueAtTime(.0001, d + 1.5); o.connect(g).connect(son.m); o.start(d); o.stop(d + 1.6); });
}
{
  const b = document.createElement('button'); b.type = 'button'; b.className = 'son'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Activer le son du site'); b.innerHTML = '<i></i><i></i><i></i><i></i>'; b.title = 'Son du site'; $('main').after(b);
  b.addEventListener('click', () => {
    if (son) { const c = son.c; son.m.gain.linearRampToValueAtTime(0, c.currentTime + .3); setTimeout(() => c.close(), 400); son = null; }
    else { const c = new AudioContext(), m = c.createGain(), e = c.createDelay(), r = c.createGain(); e.delayTime.value = .27; r.gain.value = .32; m.connect(c.destination); m.connect(e); e.connect(r).connect(e); r.connect(c.destination); son = { c, m }; note([392, 587, 784]); }
    b.setAttribute('aria-pressed', !!son); b.setAttribute('aria-label', son ? 'Couper le son du site' : 'Activer le son du site');
  });
  const G = [262, 294, 330, 392, 440, 523, 587];
  addEventListener('passage', e => { const g = G[e.detail % G.length]; note([g, g * 1.5, g * 2], .04); });
  addEventListener('metier', () => note([G[(window.metier || 0) + 1] * 2], .03));
}
}
