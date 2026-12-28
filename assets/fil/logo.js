// Le logo de l'en-tête : le globe de verre et ses trois orbites, en 3D. Mêmes matières que l'ancien accueil (accueil/scene.js),
// mais les orbites ont leur propre opacité, pour rester visibles sur un mur clair.
import * as T from './three-fil.js?v=20261231d';

const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NORMALE = `varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec3 vD;
void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);
vD=normalize(position-(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz);gl_Position=projectionMatrix*m;}`;
const TEINTE = `vec3 bord(vec2 n){float o=smoothstep(-.25,.55,dot(normalize(n+1e-4),normalize(vec2(-.35,.9))));float b=smoothstep(.55,.95,dot(normalize(n+1e-4),normalize(vec2(-.15,-1.))));
return mix(vec3(.08,.48,1.),vec3(1.,.68,.24),max(o,b));}`;

export function logo(toile, visible) {
  const rendu = new T.WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'low-power' });
  rendu.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60), tout = new T.Group(); cam.position.z = 11; tout.scale.setScalar(1.62); scene.add(tout);
  const terres = new T.TextureLoader().load('assets/fil/terres.webp', () => { pret = true; dessiner(); });
  terres.minFilter = terres.magFilter = T.LinearFilter; terres.generateMipmaps = false;
  const matGlobe = new T.ShaderMaterial({
    uniforms: { carte: { value: terres }, t: { value: 0 } }, vertexShader: NORMALE,
    fragmentShader: `uniform sampler2D carte;uniform float t;varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec3 vD;${TEINTE}
    vec2 geo(vec3 p){return vec2(atan(p.x,p.z)/6.28318+.5,asin(clamp(p.y,-1.,1.))/3.14159+.5);}
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float carre(vec2 p,vec2 c,vec2 s){vec2 q=p-c;q.y-=q.x*-.9;vec2 d=smoothstep(s,s*.82,abs(q));return d.x*d.y;}
    void main(){
      vec3 p=normalize(vP),N=normalize(vN);float f=1.-max(dot(N,vV),0.);
      vec2 u=geo(p);float s=texture2D(carte,u).r;
      float terre=smoothstep(.47,.53,s),cote=exp(-pow((s-.5)*5.5,2.));
      // relief : la pente du trait de côte et un grain fin
      vec2 e=vec2(.0012,0.);vec2 pente=vec2(texture2D(carte,u+e.xy).r-texture2D(carte,u-e.xy).r,texture2D(carte,u+e.yx*1.6).r-texture2D(carte,u-e.yx*1.6).r);
      float grain=br(u*vec2(420.,210.))*.55+br(u*vec2(1100.,550.))*.45;
      float lum=clamp(.52+dot(pente,vec2(-1.1,-1.6))+(grain-.5)*.75+N.y*.18,0.,1.5);
      vec3 or=mix(vec3(.2,.1,.025),vec3(1.,.7,.26),lum*lum*1.35);
      // lumières des villes
      vec2 g=u*vec2(560.,280.);float v=smoothstep(.34,.08,length(fract(g)-.5))*step(.35,br(floor(g)*.17+3.));
      or+=vec3(1.,.72,.3)*v*.55;
      // océan : verre sombre, quadrillage et données bleues
      vec3 mer=mix(vec3(.004,.016,.045),vec3(.01,.07,.17),f);
      vec2 q=abs(fract(u*vec2(24.,12.))-.5);vec2 w=fwidth(u*vec2(24.,12.));w.x=min(w.x,.2);
      float grille=max(smoothstep(w.x*1.4,0.,.5-q.x),smoothstep(w.y*1.4,0.,.5-q.y));
      mer+=vec3(.12,.42,.85)*grille*.3;
      vec2 k=u*vec2(300.,170.);float bloc=step(.8,br(vec2(floor(u.x*34.),floor(u.y*22.))*1.7));
      mer+=vec3(.05,.5,1.)*bloc*step(.45,h(vec2(floor(k.x*.5),floor(k.y))))*smoothstep(.32,.18,abs(fract(k.y)-.5))*(.35+.25*sin(t*1.3+floor(k.y)));
      // la face arrière se devine à travers le verre
      vec3 a=p-2.*dot(p,vD)*vD;float sa=texture2D(carte,geo(normalize(a))).r;
      mer+=vec3(.55,.33,.1)*(smoothstep(.47,.53,sa)*.16+exp(-pow((sa-.5)*6.,2.))*.22);
      vec3 c=mix(mer,or,terre*.94)+vec3(1.,.74,.32)*cote*.62;
      // reflets de fenêtre et liseré
      c+=vec3(.16,.55,1.)*(carre(N.xy,vec2(.3,.42),vec2(.05,.15))+carre(N.xy,vec2(.43,.33),vec2(.045,.13)))*.42;
      c+=bord(N.xy)*(pow(f,3.2)*1.5+pow(f,9.)*1.6);
      gl_FragColor=vec4(c,1.);}`,
  });
  const globe = new T.Mesh(new T.SphereGeometry(1, 64, 48), matGlobe); tout.add(globe);

  const brin = (r, ep, c, force, coeur) => {
    const m = new T.ShaderMaterial({
      uniforms: { c: { value: new T.Vector3(...c) }, t: { value: 0 }, d: { value: r * 7 } }, transparent: true, depthWrite: false, premultipliedAlpha: true,
      vertexShader: 'varying vec3 n;varying vec3 v;varying float a;void main(){a=uv.x*6.28318;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: `uniform vec3 c;uniform float t,d;varying vec3 n;varying vec3 v;varying float a;
      void main(){float q=max(dot(normalize(n),v),0.);float file=.5+.5*sin(a+d-t);file=.6+.55*file*file+.12*sin(a*5.+d+t*.7);
      vec3 l=(c*pow(q,2.2)*${force.toFixed(2)}+vec3(1.)*pow(q,9.)*${coeur ? '.45' : '0.'})*file*1.35;gl_FragColor=vec4(min(l,1.),clamp(max(l.r,max(l.g,l.b))*1.7,0.,1.));}`,
    });
    const g = new T.Mesh(new T.TorusGeometry(r, ep, 12, 140), m); g.rotation.x = Math.PI / 2; g.scale.z = .5; return g;
  };
  const quat = (...e) => new T.Quaternion().setFromEuler(new T.Euler(...e)), RANGE = quat(.34, 0, .3), CROISE = quat(.5, 0, -.75);
  const orbites = [[1, .62, .1], [.05, .5, 1], [1, .72, .25]].map((c, i) => {
    const r = 1.27 + i * .17, g = new T.Group(), brins = [brin(r, .085, c, 1, true), brin(r + .095, .02, i % 2 ? [1, .66, .25] : [.12, .55, 1], 1, false)];
    g.add(...brins); tout.add(g); return { g, brins };
  });

  let pret = false, trame = 0, avant = 0, t = 3;
  function taille() { const l = toile.clientWidth; if (l) { rendu.setSize(l, l, false); dessiner(); } }
  function dessiner() {
    if (!pret) return;
    globe.rotation.set(.14, (24 - t * 10) * Math.PI / 180, -.12); matGlobe.uniforms.t.value = t;
    orbites.forEach((o, i) => { o.g.quaternion.copy(i === 1 ? CROISE : RANGE); o.g.rotateX(Math.sin(t * .6 + i) * .06); o.brins.forEach(b => { b.material.uniforms.t.value = t * 1.6; }); });
    rendu.render(scene, cam); toile.classList.add('prete');
  }
  // Trente images par seconde suffisent ; rien ne tourne quand l'en-tête est caché
  function boucle(n) {
    trame = requestAnimationFrame(boucle); const d = n - avant; if (d < 32) return; avant = n; if (!visible()) return;
    t += Math.min(d, 60) / 1000; dessiner();
  }
  new ResizeObserver(taille).observe(toile);
  const veille = () => { cancelAnimationFrame(trame); if (!CALME && !document.hidden) trame = requestAnimationFrame(boucle); };
  document.addEventListener('visibilitychange', veille); veille();
}
