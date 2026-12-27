// Passages : d'une section à l'autre, la couleur suivante arrive en cristaux, en horizon, en étoiles ou en circuit.
// Un seul moteur WebGL dessine tous les passages ; chacun est recopié à sa jonction, dans la page, donc il défile avec elle.
// Les liens du menu traversent la page derrière un voile de cristaux. Sans WebGL ou avec les animations réduites, les fondus restent.
{
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches, racine = document.documentElement;
const $$ = s => [...document.querySelectorAll(s)];
const verre = document.createElement('canvas');
const gl = CALME ? null : verre.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
const BORD = 48; // recouvrement sous la jonction : une marge vide de la section suivante

const COMMUN = `#version 300 es
precision highp float;
uniform vec2 uT; uniform float uP, uAmp, uTemps, uPx, uMode; uniform vec3 uA, uB; uniform vec2 uO;
float hasard(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float clarte(vec3 c){return dot(c,vec3(.3,.59,.11));}
float bas(float y){return smoothstep(-${BORD}.,-4.,y);} // sous la jonction, le passage s'efface dans la section
`;
// Cristaux : de vrais triangles en 3D, qui arrivent en tournant et se verrouillent
const CRISTAL_V = COMMUN + `
layout(location=0) in vec2 aC; layout(location=1) in vec2 aL; layout(location=2) in vec3 aB; layout(location=3) in vec3 aR; layout(location=4) in float aH;
out float vY; out vec3 vB; out vec3 vN; out float vQ; out float vH; out vec3 vR;
mat3 tour(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}
void main(){
 float q; vec2 fuite;
 if(uMode<.5){q=clamp((uAmp*uP-aC.y+(aR.x-.5)*aH*2.2)/(aH*3.4)+uP*.4,0.,1.);fuite=vec2((aR.y-.5)*1.6,.5+aR.x*1.5);}
 else{float R=length(max(uO,uT-uO))+aH*5.,d=distance(aC,uO)+(aR.x-.5)*aH*3.;q=clamp((uP*(R+aH*5.)-d)/(aH*5.),0.,1.);if(uMode>1.5)q=1.-q;fuite=normalize(aC-uO+.01)*(uMode>1.5?1.8:-1.2)+vec2(aR.y-.5,aR.z-.5);}
 float e=1.-pow(1.-q,3.),r=1.-e;
 vec3 axe=normalize(vec3(aR.x-.5,aR.y-.5,(aR.z-.5)*.5)+.001);mat3 m=tour(axe,r*(2.+aR.z*2.6)+r*sin(uTemps*.7+aR.x*6.28)*.35);
 vec3 p=m*vec3(aL*mix(.32,1.,e),0.);vN=m*vec3(0.,0.,1.);
 vec2 c=aC+fuite*r*aH*1.9+r*vec2(sin(uTemps*.6+aR.y*6.28),cos(uTemps*.5+aR.z*6.28))*aH*.12;
 float z=p.z+r*aH*(aR.z*2.4-.6),k=900./(900.-z);
 vec2 x=c+p.xy*k; if(q<=0.)x=vec2(-9999.);
 gl_Position=vec4(x/uT*2.-1.,0.,1.);
 if(uMode<.5)gl_Position.y=(x.y+${BORD}.)/uT.y*2.-1.;
 vY=uMode<.5?x.y:1.;vB=aB;vQ=q;vH=aH;vR=aR;
}`;
const CRISTAL_F = COMMUN + `
in float vY; in vec3 vB; in vec3 vN; in float vQ; in float vH; in vec3 vR; out vec4 o;
void main(){
 vec3 n=normalize(vN); if(n.z<0.)n=-n; float libre=1.-smoothstep(.72,1.,vQ), cl=clarte(uB);
 vec3 l=normalize(vec3(-.45,.7,.62)); float d=max(dot(n,l),0.), s=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),22.), f=pow(1.-n.z,2.2);
 vec3 ciel=mix(vec3(.10,.36,.78),vec3(.62,.86,1.),cl), verre=mix(uB,ciel,.62)*(.42+.85*d);
 vec3 iris=.5+.5*cos(6.283*(n.x*.9+n.y*.7+vec3(0.,.33,.67)));
 if(vR.z>.9)verre=mix(vec3(.62,.40,.05),vec3(1.,.80,.30),d)+s*.5; else verre+=iris*f*.55+s;
 vec3 b=vB/fwidth(vB); float m=min(b.x,min(b.y,b.z)), trait=1.-smoothstep(.6,1.9,m);
 vec3 c=mix(uB,verre,libre); c+=trait*libre*mix(vec3(.45,.8,1.),vec3(.2,.55,1.)-.25,cl*step(clarte(uA),.4)*.4);
 float a=mix(1.,.86,libre)*smoothstep(0.,.18,vQ)*bas(vY);
 o=vec4(min(c,1.)*a,a);
}`;
const PLEIN_V = COMMUN + `layout(location=0) in vec2 aC; out vec2 v; void main(){v=(aC*.5+.5)*uT-vec2(0.,${BORD}.);gl_Position=vec4(aC,0.,1.);}`;
// Horizon : une planète se lève, avec son atmosphère, son soleil et ses villes allumées
const HORIZON_F = COMMUN + `in vec2 v; out vec4 o;
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hasard(i),hasard(i+vec2(1,0)),f.x),mix(hasard(i+vec2(0,1)),hasard(i+vec2(1,1)),f.x),f.y);}
void main(){
 float w=uT.x*.5,u=v.x-w,h=uAmp*.66*uP,cb=clarte(uB),ca=clarte(uA),bombe=min(h*.92+uAmp*.05,uT.x*.3);
 float y=h-bombe*(u*u)/(w*w), pente=2.*bombe*u/(w*w), d=(v.y-y)/sqrt(1.+pente*pente);
 float sx=mix(-.55,.42,uP)*w, g=exp(-pow((u-sx)/(w*.34),2.)), vie=smoothstep(0.,.12,uP);
 float dedans=1.-smoothstep(-.7,.7,d);
 float e=uAmp/420.;
 float lueur=exp(-max(d,0.)/(7.*e))*(.55+1.1*g)+exp(-max(d,0.)/(34.*e))*(.34+.6*g)+exp(-max(d,0.)/(110.*e))*(.12+.34*g);
 vec3 bleu=vec3(.16,.52,1.), blanc=vec3(.86,.95,1.), or=vec3(1.,.78,.34);
 vec3 halo=mix(bleu,blanc,clamp(exp(-max(d,0.)/(9.*e))*(.5+g),0.,1.)); halo=mix(halo,or,g*.55*exp(-abs(d-20.*e)/(46.*e)));
 float rayon=exp(-abs(v.y-(h-bombe*sx*sx/(w*w)))/(2.4*e))*exp(-abs(u-sx)/(w*.42))*.75;
 lueur=(lueur+rayon)*vie;
 vec3 c=uB; float prof=-d/(uAmp*.5);
 float bord=exp(d/(26.*e))*(.5+.9*g); c+=mix(bleu,blanc,.25+.4*g)*bord*(1.-cb*.8)*vie*step(d,0.);
 c=mix(c,mix(uB,bleu,.55),cb*exp(d/(20.*e))*.75*step(d,0.));
 if(cb<.35&&d<0.){ // villes
  vec2 q=vec2((u+uTemps*5.)/(1.+max(0.,1.-prof)*.0),v.y*1.7+u*u/(w*w)*bombe*1.5); float zone=smoothstep(.5,.78,bruit(q/120.)*.65+bruit(q/38.)*.45);
  vec2 k=floor(q/6.5),r=fract(q/6.5)-.5; float t=hasard(k),pt=smoothstep(.36,.05,length(r-(vec2(hasard(k+7.),hasard(k+3.))-.5)*.5))*step(.42,t);
  float loin=smoothstep(0.,.10,prof)*smoothstep(0.,uAmp*.3,v.y);
  c+=(mix(vec3(1.,.62,.2),vec3(1.,.9,.66),t)*pt*(.55+.45*sin(uTemps*2.+t*40.))+vec3(.5,.28,.06)*.35)*zone*loin*vie; }
 float dehors=1.-dedans, voile=clamp(lueur,0.,1.)*mix(.25,.95,smoothstep(.3,.7,ca));
 vec3 H=halo*mix(1.,.9,ca)*min(lueur,1.35); if(ca>.4)H=mix(bleu,halo,.45)*voile;
 o=vec4(min(c,1.)*dedans+min(H,1.)*dehors,dedans+voile*dehors)*bas(v.y);
}`;
// Étoiles : des points de lumière naissent, grandissent et se rejoignent jusqu'à former la couleur suivante
const ETOILES_F = COMMUN + `in vec2 v; out vec4 o;
void main(){
 float T=uT.x<700.?20.:27.,cb=clarte(uB),ca=clarte(uA),s=1e3,ha=0.,orr=0.; vec2 g=floor(v/T);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 k=g+vec2(i,j);float r=hasard(k+3.),r2=hasard(k+17.);vec2 c=(k+.5+(vec2(r,r2)-.5)*.62)*T;
  float vague=sin(c.x*.0052+1.3+uTemps*.12)*.5+sin(c.x*.0131-uTemps*.17)*.3+sin(c.x*.0277+c.y*.01)*.2;
  float q=clamp((uAmp*uP*(.78+.24*vague)-c.y+(r-.5)*T*4.)/(uAmp*.55)+uP*.12,0.,1.);
  c.y+=(1.-q)*sin(uTemps*.8+r*6.28)*4.; float R=T*1.42*pow(q,1.55),d=length(v-c)-R; s=min(s,d);
  float b=(.5+.5*sin(uTemps*2.6+r2*40.))*smoothstep(0.,.05,q)*(1.-smoothstep(.2,.62,q));
  float l=exp(-max(d,0.)/(T*.16))*b; ha+=l; orr+=l*step(.82,r2);
 }
 float a=1.-smoothstep(-.6,.7,s); vec3 bleu=mix(vec3(.55,.85,1.),vec3(.05,.42,.9),smoothstep(.35,.7,ca)),lum=mix(bleu,vec3(1.,.75,.2),clamp(orr/max(ha,.001),0.,1.));
 float h=clamp(ha,0.,1.)*(1.-a), cerne=exp(-abs(s)/2.4)*clamp(ha*2.,0.,1.);
 vec3 c=mix(uB,lum,cerne*.55); o=vec4(c*a+lum*h*.85,a+h*mix(.35,.8,ca))*bas(v.y);
}`;
// Circuit : des modules s'allument un à un, avec leurs pistes et leurs influx
const CIRCUIT_F = COMMUN + `in vec2 v; out vec4 o;
void main(){
 float T=uT.x<700.?72.:104.,cb=clarte(uB),ca=clarte(uA); vec2 q=v+vec2(0.,T*8.); vec2 k=floor(q/T);
 for(int i=0;i<2;i++){ if(hasard(k+float(i)*31.)>(i==0?.42:.5)){T*=.5;k=floor(q/T);} else break; }
 vec2 c=(k+.5)*T-vec2(0.,(uT.x<700.?72.:104.)*8.), f=(fract(q/T)-.5)*T; float r=hasard(k+T),r2=hasard(k*1.7+5.);
 float t=(uAmp*uP*1.18-c.y-r*uAmp*.62)/(uAmp*.3)+uP*.35, on=smoothstep(0.,.10,t);
 float cote=T*.5*mix(.55,1.02,smoothstep(0.,.22,t)), b=max(abs(f.x),abs(f.y)), plein=(1.-smoothstep(cote-.7,cote+.7,b))*on;
 vec3 vif=mix(vec3(.35,.78,1.),vec3(.03,.40,.86),smoothstep(.35,.7,ca)); if(r2>.86)vif=vec3(1.,.74,.16);
 float eclair=exp(-max(t,0.)*(r2>.86?7.:3.6))*on*(.55+.45*r2);
 float attente=smoothstep(-.55,-.05,t)*(1.-on), cadre=(1.-smoothstep(.5,1.5,abs(b-T*.5+1.5)))*attente*.5;
 float noeud=(1.-smoothstep(2.2,3.4,length(f)))*attente;
 vec2 p=vec2(mod(v.x,52.)-26.,v.y); float col=floor(v.x/52.),h=hasard(vec2(col,9.)),haut=uAmp*uP*(.45+.75*h);
 float piste=(1.-smoothstep(.4,1.4,abs(p.x)))*step(.45,h)*smoothstep(haut+90.,haut,v.y), m=mod(v.y-uTemps*(60.+90.*h)-h*400.,260.);
 float influx=piste*exp(-m/26.)*1.4, l=clamp(cadre+noeud*.8+piste*.16+influx,0.,1.)*(1.-plein)*smoothstep(0.,.1,uP);
 vec3 cc=mix(uB,vif,eclair*.8); cc+=(1.-smoothstep(.5,1.6,abs(b-cote+1.)))*eclair*.5;
 o=vec4(min(cc,1.)*plein+vif*l,plein+l*mix(.5,1.,ca))*bas(v.y);
}`;

let P = null;
function preparer() {
  const f = (v, s) => { const p = gl.createProgram(); for (const [t, c] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, s]]) { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return { p, u: Object.fromEntries(['uT', 'uP', 'uAmp', 'uTemps', 'uPx', 'uMode', 'uA', 'uB', 'uO'].map(n => [n, gl.getUniformLocation(p, n)])) }; };
  P = { cristal: f(CRISTAL_V, CRISTAL_F), horizon: f(PLEIN_V, HORIZON_F), etoiles: f(PLEIN_V, ETOILES_F), circuit: f(PLEIN_V, CIRCUIT_F) };
  P.plein = gl.createVertexArray(); gl.bindVertexArray(P.plein); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
// Grille de triangles irréguliers ; les plus éloignés de la jonction sont dessinés d'abord
const mailles = {};
function maille(nom, w, bas, haut, t) {
  const cle = [w, bas, haut, t].join(); if (mailles[nom]?.cle === cle) return mailles[nom];
  let g = 20261227; const h = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const nx = Math.ceil(w / t) + 3, ny = Math.ceil((haut - bas) / (t * .84)) + 3, S = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S.push([(i - 1 + (j % 2) * .5 + (h() - .5) * .52) * t, bas + (j - 1 + (h() - .5) * .5) * t * .84]);
  const T = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; for (const m of j % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]) { const s = m.map(n => S[n]); T.push({ s, c: [(s[0][0] + s[1][0] + s[2][0]) / 3, (s[0][1] + s[1][1] + s[2][1]) / 3], r: [h(), h(), h()] }); } }
  T.sort((a, b) => b.c[1] - a.c[1]);
  const D = new Float32Array(T.length * 33); let n = 0;
  for (const { s, c, r } of T) s.forEach((p, i) => { D.set([c[0], c[1], p[0] - c[0], p[1] - c[1], +(i === 0), +(i === 1), +(i === 2), ...r, t], n); n += 11; });
  const M = mailles[nom] || { v: gl.createVertexArray(), b: gl.createBuffer() }; M.cle = cle; M.n = T.length * 3;
  gl.bindVertexArray(M.v); gl.bindBuffer(gl.ARRAY_BUFFER, M.b); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
  [[2, 0], [2, 2], [3, 4], [3, 7], [1, 10]].forEach(([k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 44, o * 4); });
  return mailles[nom] = M;
}
const rvb = c => (c.match(/[\d.]+/g) || [4, 20, 46]).slice(0, 3).map(v => v / 255);
const t0 = performance.now();
// Dessine un passage dans la toile « cible » (repère : pixels de la page, y vers le haut)
function rendre(effet, cible, w, h, k, o) {
  const pw = Math.round(w * k), ph = Math.round(h * k);
  if (verre.width < pw || verre.height < ph) { verre.width = Math.max(verre.width, pw); verre.height = Math.max(verre.height, ph); }
  if (cible.width !== pw || cible.height !== ph) { cible.width = pw; cible.height = ph; }
  gl.viewport(0, 0, pw, ph); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const { p, u } = P[effet]; gl.useProgram(p);
  gl.uniform2f(u.uT, w, h); gl.uniform1f(u.uP, o.p); gl.uniform1f(u.uAmp, o.amp || 0); gl.uniform1f(u.uTemps, (performance.now() - t0) / 1000); gl.uniform1f(u.uPx, k); gl.uniform1f(u.uMode, o.mode || 0); gl.uniform3fv(u.uA, o.a); gl.uniform3fv(u.uB, o.b); gl.uniform2f(u.uO, ...(o.o || [0, 0]));
  if (effet === 'cristal') { const petit = w < 700, M = o.mode ? maille('voile', w, 0, h, petit ? 92 : 150) : maille('bande', w, -BORD, h - BORD, petit ? 58 : 92); gl.bindVertexArray(M.v); gl.drawArrays(gl.TRIANGLES, 0, M.n); }
  else { gl.bindVertexArray(P.plein); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  const x = cible._x ||= cible.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(verre, 0, verre.height - ph, pw, ph, 0, 0, pw, ph);
}

// Les passages conseillés, dans l'ordre de la page : ceux de l'accueil, ou l'attribut data-passage des sections d'une page de métier
const propres = $$('[data-passage]');
const CONSEIL = propres.length ? Object.fromEntries(propres.map(s => [s.id, s.dataset.passage])) : { film: 'horizon', offres: 'cristal', preuve: 'etoiles', methode: 'cristal', akwe: 'circuit', questions: 'etoiles', devis: 'horizon' };
let choix = 'conseil', joints = [], raf = 0;
const fond = e => rvb(getComputedStyle(e).backgroundColor);
function installer() {
  joints = Object.keys(CONSEIL).map(id => { const s = document.getElementById(id), j = document.createElement('div'), c = document.createElement('canvas'); j.className = 'joint'; j.setAttribute('aria-hidden', 'true'); j.append(c); const avant = s.previousElementSibling; s.before(j); return { id, s, avant, c, j, vu: false }; });
  racine.classList.add('passages');
}
// La finesse baisse d'elle-même sur un appareil lent : la fluidité passe avant le détail
let allege = 1, lents = 0, precedent = 0;
const finesse = () => Math.min(devicePixelRatio || 1, 1.25) * allege;
function mesurer(n) { const d = n - precedent; precedent = n; if (d > 300) return; lents = d > 30 ? lents + 1 : Math.max(0, lents - .5); if (lents > 10 && allege > .5) { allege = Math.max(.5, allege - .25); lents = 0; } }
function image(n) {
  raf = 0; mesurer(n); let encore = false; const H = innerHeight, W = racine.clientWidth, amp = Math.round(Math.min(560, Math.max(230, H * .58)));
  const vus = joints.map(j => [j, j.j.getBoundingClientRect().top]);
  for (const [j, y] of vus) {
    const vu = y < H + 2 && y > -BORD;
    if (!vu) { if (j.vu) { j.vu = false; j.c.width = j.c.height = 0; j.c.style.height = 0; } continue; }
    encore = true; j.vu = true; const p = Math.min(1, Math.max(0, (H - y) / (H * .72)));
    if (p > .3 && !j.passe) { j.passe = true; dispatchEvent(new CustomEvent('passage', { detail: joints.indexOf(j) })); } else if (p < .05) j.passe = false;
    j.c.style.height = amp + BORD + 'px';
    // la première section est transparente au-dessus du ciel : sa couleur est celle de la nuit
    rendre(choix === 'conseil' ? CONSEIL[j.id] : choix, j.c, W, amp + BORD, finesse(), { p: 1 - (1 - p) ** 1.7, amp, a: fond(j.avant), b: fond(j.s) });
  }
  if (encore && !document.hidden) demande();
}
function demande() { if (!raf && P) raf = requestAnimationFrame(image); }

// Voile de cristaux pour traverser la page depuis le menu
const voile = document.createElement('canvas'), nom = document.createElement('p'); voile.className = 'voile'; nom.className = 'voile-nom'; nom.setAttribute('aria-hidden', 'true');
let enRoute = false;
function traverser(cible, titre, o) {
  enRoute = true; const W = innerWidth, H = innerHeight, k = Math.min(finesse(), 1), b = fond(cible.closest('section,.stage') || cible), a = [.016, .078, .18], debut = performance.now(), ALLER = 560, PAUSE = 190, RETOUR = 680; let saute = false;
  nom.textContent = titre; nom.style.color = b[0] * .3 + b[1] * .59 + b[2] * .11 > .5 ? '#0B2545' : '#F2F8FF'; document.body.append(voile, nom); requestAnimationFrame(() => nom.classList.add('ici'));
  const pas = n => {
    const t = n - debut;
    if (t > ALLER && !saute) { saute = true; const r = racine.style.scrollBehavior; racine.style.scrollBehavior = 'auto'; scrollTo(0, cible.id === 'top' ? 0 : cible.getBoundingClientRect().top + scrollY); racine.style.scrollBehavior = r; }
    if (t > ALLER + PAUSE) nom.classList.remove('ici');
    if (t >= ALLER + PAUSE + RETOUR) { voile.remove(); nom.remove(); enRoute = false; if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1'); cible.focus({ preventScroll: true }); return; }
    const aller = t <= ALLER + PAUSE, p = aller ? Math.min(1, t / ALLER) : (t - ALLER - PAUSE) / RETOUR;
    rendre('cristal', voile, W, H, k, { p: aller ? 1 - (1 - p) ** 1.6 : p * p * (3 - 2 * p), mode: aller ? 1 : 2, a, b, o }); requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}
function clic(e) {
  const l = e.target.closest('a[href^="#"]'); if (!l || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  const cible = document.getElementById(l.getAttribute('href').slice(1)); if (!cible) return; if (enRoute) { e.preventDefault(); return; }
  if (Math.abs(cible.getBoundingClientRect().top) < innerHeight * 1.6) return; // tout près : simple défilement
  e.preventDefault(); history.pushState(null, '', l.getAttribute('href')); const r = l.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2, noms = { top: 'TechnoTrade Alliance', metiers: 'Services', film: 'Film', offres: 'Offres', preuve: 'Confiance', methode: 'Méthode', akwe: 'Akwe', kreno: 'Kreno', questions: 'Questions', devis: 'Devis' };
  traverser(cible, cible.dataset.nom || noms[cible.id] || '', [x, innerHeight - y]);
}

// Titres : chaque mot monte de derrière sa ligne
function titres() {
  const vus = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('leve'); vus.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px', threshold: .2 });
  for (const h of $$('.bande h2,.preuve h2')) { const mots = h.textContent.trim().split(/ +/); h.textContent = ''; mots.forEach((m, i) => { const a = document.createElement('span'), b = document.createElement('span'); a.className = 'mo'; b.textContent = m; b.style.setProperty('--i', i); a.append(b); h.append(a, i < mots.length - 1 ? ' ' : ''); }); h.classList.add('monte'); vus.observe(h); }
}

window.Passages = { choisir(n) { choix = n; demande(); }, get choix() { return choix; }, actif: false };
if (gl) try {
  preparer(); installer(); titres(); Passages.actif = true;
  addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande); document.addEventListener('visibilitychange', demande); document.addEventListener('click', clic);
  verre.addEventListener('webglcontextlost', () => { P = null; joints.forEach(j => j.j.remove()); racine.classList.remove('passages'); document.removeEventListener('click', clic); });
  demande();
} catch (e) { console.warn('Passages désactivés :', e.message); joints.forEach(j => j.j.remove()); racine.classList.remove('passages'); }
}
