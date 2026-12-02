/* L'universo di Dante — il modello in 3D, da esplorare.
   La struttura segue le tavole di Caetani:
   - la Terra e i cieli dalla Figura universale (raggi dei cieli divisi per il raggio della Terra);
   - l'Inferno dalla Veduta interna (tav. IV): gradoni concentrici alla Terra sotto la volta di Gerusalemme,
     con l'apertura dell'imbuto ristretta (STRINGI) perché in 3D si legga meglio;
   - il Purgatorio dalla tav. V (altezze e larghezze delle cornici).
   La superficie è scolpita come roccia (scaglie, creste, frane, ponti), sull'esempio delle incisioni di Doré.
   I personaggi sono in pausa: il cammino con le figure è conservato in archivio/tre-con-personaggi.js.
   Unità: il raggio della Terra. Il Purgatorio sta verso +y, Gerusalemme verso −y. */
import * as THREE from "../lib/three/three.module.js";
import { OrbitControls } from "../lib/three/OrbitControls.js";
import { Rotaia, tieniPremuto, guida, schermoFilm } from "./film.js?v=20261207b";

const U = window.UNIVERSO;
const RAD = Math.PI / 180;
const RIDOTTO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = s => document.querySelector(s);
const { clamp, smoothstep } = THREE.MathUtils;

/* ---------- Colori: le tinte delle tavole, stemperate nella pietra ---------- */
const C = {
  terraDentro: "#7a6e62", terra: "#93a873", mare: "#a7c6c6",
  gialla: "#e1c77e", gialla2: "#cbb16f", fiume: "#79b4c2", rosa: "#d9a08a", dite: "#c98b74",
  sangue: "#b5453a", selva: "#5d6b45", sabbia: "#e3b77a", bolgia: "#b08a76", bolgia2: "#9c7a68",
  pozzo: "#8a7a6a", ghiaccio: "#cfe2e8",
  pietra: "#6f665c", pietraChiara: "#b2a796", pietraScura: "#2f2925",
  roccia: "#9a8057", cornice: "#b3996a", valletta: "#8a9a52", prato: "#89883b", spiaggia: "#d8c79a",
  cielo: "#a6baa8", aria: "#cfe3e6", fuoco: "#e8b0a0", empireo: "#f3e5b5"
};

/* ---------- Inferno (tav. IV): [luogo, raggio dal centro, angolo esterno, angolo interno, colore] ---------- */
const INF = [
  ["inf-antinferno", .95, 62, 58, C.gialla], ["inf-acheronte", .935, 58, 56, C.fiume],
  ["inf-c1", .88, 56, 52, C.gialla2], ["inf-c2", .81, 52, 49, C.rosa], ["inf-c3", .78, 49, 46, C.gialla2],
  ["inf-c4", .745, 46, 43, C.rosa], ["inf-c5", .70, 43, 40, C.fiume], ["inf-c6", .65, 40, 36, C.dite],
  ["inf-c7-g1", .57, 36, 32, C.sangue], ["inf-c7-g2", .545, 32, 29, C.selva], ["inf-c7-g3", .515, 29, 25, C.sabbia]
];
const VOLTA = .975, BOCCA = 62;
/* In 3D l'apertura dell'imbuto di Caetani (62° all'orlo) risulta confusa: gli angoli si stringono
   di questo fattore, lasciando intatte le profondità dei cerchi. 1 = proporzioni di Caetani. */
const STRINGI = .5;
const MALEB = { rho0: .30, rho1: .14, t0: 25, t1: 10.5 };        // Malebolge: piano inclinato con dieci fossi
const COCITO = { rho: .05, zone: [["inf-caina", 10.5, 7], ["inf-antenora", 7, 4.5], ["inf-tolomea", 4.5, 2.2], ["inf-giudecca", 2.2, 0]] };
// i fiumi: [colore, ruvidezza, bagliore]
const ACQUE = { "inf-acheronte": ["#33454c", .2, null], "inf-c5": ["#2b3327", .3, null], "inf-c7-g1": ["#4e100b", .3, "#3a0803"] };

/* ---------- Purgatorio (tav. V): [luogo, y basso, y alto, semilarghezza] in pixel della tavola ---------- */
const PUR = [
  ["pur-scomunicati", 3846, 3760, 2048, C.roccia], ["pur-pigri", 3760, 3680, 1971, C.roccia],
  ["pur-violenti", 3680, 3480, 1900, C.roccia], ["pur-valletta", 3480, 3250, 1722, C.valletta],
  ["pur-porta", 3250, 3092, 1518, C.roccia], ["pur-c1", 3092, 2820, 1163, C.cornice],
  ["pur-c2", 2820, 2603, 1018, C.cornice], ["pur-c3", 2603, 2385, 852, C.cornice],
  ["pur-c4", 2385, 2186, 703, C.cornice], ["pur-c5", 2186, 1853, 542, C.cornice],
  ["pur-c6", 1853, 1515, 380, C.cornice], ["pur-c7", 1515, 1316, 235, C.cornice],
  ["pur-eden", 1316, 1170, 200, C.prato]
];
const KP = 0.57 / 2827, Y0 = 0.91;             // altezza del monte come nella Figura universale
const py = px => Y0 + (3846 - px) * KP;
const PHI_SPIAGGIA = Math.PI / 2;

/* ---------- Cieli (Figura universale, raggio della Terra = 950 px) ---------- */
const CIELI = [
  ["par-luna", 1.705, 1.826, "#e9e6dc", .05], ["par-mercurio", 1.826, 2.074, "#b9b2a6", .045],
  ["par-venere", 2.074, 2.326, "#f6f1e4", .05], ["par-sole", 2.326, 2.558, "#f2c94c", .075],
  ["par-marte", 2.558, 2.80, "#c0392b", .05], ["par-giove", 2.80, 3.026, "#e2c27a", .06],
  ["par-saturno", 3.026, 3.283, "#cdbd92", .055], ["par-stelle", 3.283, 3.531, "#f3d77e", .04],
  ["par-primo-mobile", 3.531, 3.738, "#eaf4f4", .045]
];
const ROSA_Y = 3.97;

/* ---------- Stato ---------- */
let renderer, scena, camera, controlli, mondo, aperto = false, pronto = false;
const PIANI = [new THREE.Plane(), new THREE.Plane()];
const taglio = { ampiezza: 0, centro: PHI_SPIAGGIA };      // si comincia con l'Inferno chiuso da ogni lato
let tappi = [], solidi = [], sceglibili = [], animati = [], rivolti = [], animCamera = null, tempo = 0;
let MAT_PIETRA, MAT_SASSO, MAT_CALOTTA, MAT_SAGOMA, TEX_MACCHIA, GEO_TAPPO, PADRE, calotta, scoperchiato = false;
const orologio = new THREE.Clock();
// sul telefono la roccia si scolpisce un po' meno fitta: si carica prima e gira più sciolta
const TOCCO = matchMedia("(pointer: coarse)").matches;
const LEGGERO = TOCCO || Math.min(innerWidth, innerHeight) < 600;
const FITTO = LEGGERO ? .66 : 1;
// il fondo dell'Inferno, da vicino: una scena a parte (cocito.js), che nel 3D prende il posto degli ultimi quattro canti
let cocito = null, inCocito = false, entrando = false;
const LUOGHI_COCITO = ["inf-giganti", "inf-caina", "inf-antenora", "inf-tolomea", "inf-giudecca", "inf-burella"];
// la salita dal Purgatorio ai cieli, anch'essa come un film
let salita = null, inSalita = false;

/* ---------- Geometria di base ---------- */
const sfera = (rho, tdeg, phi) => { const t = tdeg * STRINGI * RAD; return new THREE.Vector3(rho * Math.sin(t) * Math.cos(phi), -rho * Math.cos(t), rho * Math.sin(t) * Math.sin(phi)); };
const uv = (rho, tdeg) => new THREE.Vector2(rho * Math.sin(tdeg * STRINGI * RAD), -rho * Math.cos(tdeg * STRINGI * RAD));
const arco = (rho, t0, t1, n = 8) => Array.from({ length: n + 1 }, (_, i) => uv(rho, t0 + (t1 - t0) * i / n));
const verso = p => p.clone().normalize();
const SU = new THREE.Vector3(0, 1, 0);

// numeri a caso, ma sempre gli stessi: il paesaggio non cambia da una volta all'altra
let seme = 1300;
const caso = () => { seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Rumore per scolpire la roccia ---------- */
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function rumore(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
}
function fbm(x, y, z, ottave = 4) {
  let s = 0, a = .5, f = 1;
  for (let o = 0; o < ottave; o++) { s += a * rumore(x * f, y * f, z * f); f *= 2.03; a *= .5; }
  return s / (1 - Math.pow(.5, ottave));
}

/* ---------- Materiali ---------- */
function materiale(colore, extra = {}) {
  return new THREE.MeshStandardMaterial({ color: colore, roughness: .92, metalness: 0, side: THREE.DoubleSide,
    clippingPlanes: PIANI, clipIntersection: true, ...extra });
}
// la grana della pietra, disegnata punto per punto: venature e strati concentrici al centro della Terra
const GRANA = `
varying vec3 vPietra;
float hashP(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rumoreP(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hashP(i), hashP(i + vec3(1,0,0)), f.x), mix(hashP(i + vec3(0,1,0)), hashP(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hashP(i + vec3(0,0,1)), hashP(i + vec3(1,0,1)), f.x), mix(hashP(i + vec3(0,1,1)), hashP(i + vec3(1,1,1)), f.x), f.y), f.z); }
float grana(vec3 p) {
  float n = rumoreP(p * 90.) * .5 + rumoreP(p * 260.) * .32 + rumoreP(p * 720.) * .18;
  float s = sin(length(p) * 900. + n * 6.);
  return .7 + .42 * n + .06 * s;
}`;
function pietra(colore, extra = {}) {
  const m = materiale(colore, { vertexColors: true, flatShading: true, ...extra });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPietra;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPietra = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + GRANA)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= grana(vPietra);");
  };
  m.customProgramCacheKey = () => "pietra";
  return m;
}

/* ---------- La roccia: profili torniti, poi scolpiti ---------- */
// come si scolpisce: ampiezza, finezza, periodo delle scaglie, dove sono i ripiani, verso delle pareti
const PIANI_INF = [VOLTA, ...INF.map(x => x[1]), COCITO.rho];
const SCOGLIO_INF = {
  amp: .0065, freq: 26, periodo: 1 / 150, buio: true,
  piano: (v, r) => { let d = 1; for (const q of PIANI_INF) d = Math.min(d, Math.abs(r - q)); return Math.exp(-((d / .0035) ** 2)); },
  // le scaglie si sfogliano perpendicolari alle pareti, che corrono lungo i meridiani
  strato: (v, r) => { const h = Math.hypot(v.x, v.z) || 1e-6, ct = -v.y / r, st = h / r; return [r, new THREE.Vector3(ct * v.x / h, st, ct * v.z / h)]; },
  rastrema: r => smoothstep(r, .052, .075)       // il ghiaccio di Cocito resta liscio
};
const LIV_PUR = PUR.map(x => py(x[2]));
const SCOGLIO_PUR = {
  amp: .0038, freq: 30, periodo: 1 / 170, buio: false,
  piano: v => { let d = 1; for (const q of LIV_PUR) d = Math.min(d, Math.abs(v.y - q)); return Math.exp(-((d / .003) ** 2)); },
  strato: v => { const h = Math.hypot(v.x, v.z) || 1e-6; return [v.y, new THREE.Vector3(v.x / h, 0, v.z / h)]; },
  rastrema: () => 1
};

function fitta(punti, passo = .0048 / FITTO) {
  const out = [punti[0]];
  for (let i = 1; i < punti.length; i++) {
    const a = punti[i - 1], b = punti[i], n = Math.max(1, Math.ceil(a.distanceTo(b) / passo));
    for (let k = 1; k <= n; k++) out.push(a.clone().lerp(b, k / n));
  }
  return out;
}
function scolpisci(geo, cfg, tinta, misto = .2) {
  const pos = geo.attributes.position, n = pos.count, col = new Float32Array(n * 3);
  const v = new THREE.Vector3(), d = new THREE.Vector3(), c = new THREE.Color();
  const base = new THREE.Color(C.pietra), chiaro = new THREE.Color(C.pietraChiara), scuro = new THREE.Color(C.pietraScura);
  const t = tinta ? new THREE.Color(tinta) : null, F = cfg.freq;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i);
    const r = v.length() || 1e-6, x = v.x * F, y = v.y * F, z = v.z * F;
    const n1 = fbm(x, y, z), n2 = fbm(x + 5.2, y + 1.3, z + 7.7), n3 = fbm(x + 9.1, y + 4.4, z + 2.8);
    const cresta = 1 - Math.abs(2 * fbm(x * 2.3 + 3.3, y * 2.3, z * 2.3, 3) - 1);
    const k = cfg.rastrema(r), kp = k * (1 - .8 * cfg.piano(v, r));
    const [s, dir] = cfg.strato(v, r);
    const st = s / cfg.periodo + n1 * 2.2, scaglia = st - Math.floor(st);     // dente di sega: le scaglie
    d.set(n1 - .5, n2 - .5, n3 - .5).multiplyScalar(2 * cfg.amp * kp);
    d.addScaledVector(dir, (scaglia - .5 + (cresta - .5) * .8) * cfg.amp * 1.1 * k);
    v.add(d); pos.setXYZ(i, v.x, v.y, v.z);
    c.copy(scuro).lerp(base, clamp(.3 + scaglia * .9, 0, 1)).lerp(chiaro, clamp((n2 - .45) * 1.6 + cresta * .22, 0, 1));
    if (t) c.lerp(t, misto);
    const buio = cfg.buio ? .45 + .55 * smoothstep(r, .06, .97) : 1;   // più giù, più buio
    col[3 * i] = c.r * buio; col[3 * i + 1] = c.g * buio; col[3 * i + 2] = c.b * buio;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}
// aggiunge un oggetto al modello; "scegli" = lo si può indicare col cursore
function registra(m, luogo, taglia = true, scegli = true) {
  m.userData = { luogo, solido: true, taglia, calotta: PADRE === calotta };
  PADRE.add(m); if (scegli) { solidi.push(m); if (luogo) sceglibili.push(m); }
  return m;
}
function roccia(punti, tinta, luogo, cfg = SCOGLIO_INF, misto, mat = MAT_PIETRA) {
  const base = punti.map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), pts = fitta(base);
  const giri = Math.round(clamp(Math.max(...pts.map(p => p.x)) * 520 * FITTO, 40, 300));
  const m = registra(new THREE.Mesh(scolpisci(new THREE.LatheGeometry(pts, giri), cfg, tinta, misto), mat), luogo, true, false);
  // per il cursore basta una sagoma leggera e invisibile: la roccia scolpita ha centinaia di migliaia di triangoli
  const sagoma = new THREE.Mesh(new THREE.LatheGeometry(base, 48), MAT_SAGOMA);
  sagoma.visible = false; sagoma.userData = { luogo, taglia: true, calotta: PADRE === calotta };
  PADRE.add(sagoma); solidi.push(sagoma);
  return m;
}
// tanti piccoli oggetti uguali in un solo oggetto; posa(o, i) li dispone e può restituire un colore
function sparsi(geo, mat, n, posa, luogo = null) {
  const im = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    const col = posa(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (col) im.setColorAt(i, c.set(col));
  }
  return registra(im, luogo, true, false);
}
// una macchia di luce tonda e sfumata, per fumo, pioggia, faville e lumi
function macchia() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 64;
  const x = cv.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.65)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function nuvola(pos, { colore, size, opacita = .9, additivo = false, taglia = true }) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: colore, size, map: TEX_MACCHIA, transparent: true, opacity: opacita,
    blending: additivo ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, ...(taglia ? { clippingPlanes: PIANI, clipIntersection: true } : {}) }));
  p.frustumCulled = false; PADRE.add(p); return p;
}
/* Particelle che cadono su un ripiano dell'Inferno: nessun oggetto nuovo a ogni fotogramma,
   così il browser non deve fermarsi a fare pulizia della memoria */
function pioggia({ rho, t0, t1, alto, n, colore, size, v, additivo = false, opacita = .9 }) {
  const pos = new Float32Array(n * 3), st = new Float32Array(n), ct = new Float32Array(n), cp = new Float32Array(n), sp = new Float32Array(n);
  const h = new Float32Array(n), vel = new Float32Array(n);
  const nuovo = i => { const t = (t1 + (t0 - t1) * caso()) * STRINGI * RAD, f = caso() * Math.PI * 2; st[i] = Math.sin(t); ct[i] = Math.cos(t); cp[i] = Math.cos(f); sp[i] = Math.sin(f); };
  for (let i = 0; i < n; i++) { nuovo(i); h[i] = caso() * alto; vel[i] = v * (.7 + caso() * .6); }
  const punti = nuvola(pos, { colore, size, opacita, additivo }), attr = punti.geometry.attributes.position;
  const muovi = dt => {
    for (let i = 0; i < n; i++) {
      h[i] -= vel[i] * dt; if (h[i] < 0) { h[i] += alto; nuovo(i); }
      const r = rho + .001 + h[i]; pos[3 * i] = r * st[i] * cp[i]; pos[3 * i + 1] = -r * ct[i]; pos[3 * i + 2] = r * st[i] * sp[i];
    }
    attr.needsUpdate = true;
  };
  muovi(0); animati.push(muovi);
  return punti;
}
function tornio(punti, colore, luogo, extra) {
  const pts = punti.map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
  return registra(new THREE.Mesh(new THREE.LatheGeometry(pts, 200), materiale(colore, extra)), luogo);
}

/* Il profilo della voragine (dall'asse sotto la volta fino a Cocito), per le facce di taglio */
function profiloInferno() {
  const p = [...arco(VOLTA, 0, BOCCA, 24)];
  let rhoPrec = VOLTA;
  for (const [, rho, t0, t1] of INF) { p.push(uv(rhoPrec, t0), ...arco(rho, t0, t1, 4)); rhoPrec = rho; }
  p.push(uv(MALEB.rho0, MALEB.t0));
  for (let k = 0; k < 10; k++) for (const q of bolgia(k)) p.push(q);
  p.push(uv(COCITO.rho, MALEB.t1), uv(COCITO.rho, 0));
  return p;
}
function bolgia(k) {
  const d = (MALEB.t0 - MALEB.t1) / 10, to = MALEB.t0 - k * d, ti = to - d;
  const ro = MALEB.rho0 - (MALEB.rho0 - MALEB.rho1) * k / 10, ri = MALEB.rho0 - (MALEB.rho0 - MALEB.rho1) * (k + 1) / 10;
  const rm = (ro + ri) / 2 - .014;
  return [uv(ro, to), uv(rm, to - d * .3), uv(rm, to - d * .7), uv(ri, ti)];
}
function profiloMonte() {
  const p = [new THREE.Vector2(PUR[0][3] * KP, .86)];
  PUR.forEach(([, , alto, hw], k) => {
    const r = hw * KP, rn = PUR[k + 1] ? PUR[k + 1][3] * KP : 0;
    p.push(new THREE.Vector2(r, k ? py(PUR[k][1]) : Y0), new THREE.Vector2(r * .985, py(alto)), new THREE.Vector2(rn, py(alto)));
  });
  return p;
}
// l'azimut di un luogo sulla pianta dell'Inferno: così frane e castello stanno dove passa il cammino delle tavole
function azimutPianta(l) {
  const s = U.soste[l]?.["inferno-pianta"];
  return s ? Math.atan2(s[1] - 3345, s[0] - 2410) : 0;
}
// orienta un oggetto con l'asse y verso l'alto del luogo (lontano dal centro della Terra)
function eretto(o, p, giro = 0) { o.position.copy(p); o.quaternion.setFromUnitVectors(SU, verso(p)); o.rotateY(giro); }

/* ---------- Massi: frane e sassi sparsi, tutti in un solo oggetto ---------- */
const massi = [];
function frana(rhoAlto, rhoBasso, t0, t1, phi, larg, n) {
  // una ruina: un pendio di massi che dall'orlo della parete scivola sul ripiano di sotto
  const w = (t0 - t1) * .65;
  for (let i = 0; i < n; i++) {
    const u = Math.pow(caso(), .7), s = .002 + caso() * .0055 * (.4 + u);
    const r = rhoAlto + (rhoBasso - rhoAlto) * u + s * .5, t = t0 - w * u * (.5 + caso() * .6);
    massi.push([sfera(r, t, phi + (caso() - .5) * larg * (.35 + u)), s]);
  }
}
function sassi(rho, t0, t1, n) {
  for (let i = 0; i < n; i++) { const s = .0012 + caso() * .0025; massi.push([sfera(rho + s * .4, t1 + (t0 - t1) * caso(), caso() * Math.PI * 2), s]); }
}
function posaMassi() {
  const g = new THREE.IcosahedronGeometry(1, 1), pos = g.attributes.position, v = new THREE.Vector3(), col = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); const f = .7 + .6 * fbm(v.x * 1.6 + 2, v.y * 1.6, v.z * 1.6, 3);
    v.multiplyScalar(f); pos.setXYZ(i, v.x, v.y, v.z);
    const c = new THREE.Color(C.pietra).lerp(new THREE.Color(C.pietraChiara), f - .7); col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const im = new THREE.InstancedMesh(g, MAT_PIETRA, massi.length), o = new THREE.Object3D(), c = new THREE.Color();
  massi.forEach(([p, s], i) => {
    o.position.copy(p); o.rotation.set(caso() * 6.3, caso() * 6.3, caso() * 6.3);
    o.scale.set(s * (.8 + caso() * .5), s * (.55 + caso() * .4), s * (.8 + caso() * .5)); o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    const buio = .45 + .55 * smoothstep(p.length(), .06, .97); im.setColorAt(i, c.setScalar((.75 + caso() * .4) * buio));
  });
  im.userData = { solido: true, taglia: true }; mondo.add(im);
}

/* ---------- Costruzione ---------- */
function costruisci() {
  mondo = new THREE.Group(); scena.add(mondo);
  PADRE = mondo;
  MAT_PIETRA = pietra(0xffffff); MAT_CALOTTA = pietra(0xffffff);
  MAT_SAGOMA = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  TEX_MACCHIA = macchia();
  MAT_SASSO = pietra("#6a6058", { vertexColors: false });

  // La Terra: terraferma attorno a Gerusalemme, l'oceano nell'emisfero del Purgatorio
  const B = BOCCA * STRINGI * RAD;
  // la mappa vaga delle terre è girata e scalata in modo che la selva oscura cada in Italia
  { const v = sup(36, azimutPianta("inf-antinferno")); MAPPA.giro = Math.atan2(-22, 10) - Math.atan2(v.x, -v.z); MAPPA.scala = 36 / Math.hypot(22, 10); MAPPA.selva = sup(39, azimutPianta("inf-antinferno")).normalize(); }
  const g = mappamondo(new THREE.SphereGeometry(1, 192, 128, 0, Math.PI * 2, 0, Math.PI - B));
  registra(new THREE.Mesh(g, materiale(0xffffff, { vertexColors: true, side: THREE.FrontSide })), null);
  mondo.add(new THREE.Mesh(new THREE.SphereGeometry(.999, 64, 48, 0, Math.PI * 2, 0, Math.PI - B), materiale(C.terraDentro, { side: THREE.BackSide })));
  // il confine tra l'emisfero delle terre e quello delle acque, a 90° da Gerusalemme
  const confine = new THREE.Mesh(new THREE.TorusGeometry(1.0016, .0024, 6, 256), materiale("#7a5c34"));
  confine.rotation.x = Math.PI / 2; registra(confine, null, true, false);
  // l'orlo della voragine, dove la calotta si appoggia
  roccia([uv(VOLTA, BOCCA), uv(1.001, BOCCA)], C.terraDentro, null, SCOGLIO_INF, .5);

  // La calotta: la volta di roccia sopra l'Inferno, con Gerusalemme sul colmo; si può togliere
  gerusalemme();

  // Inferno: i cerchi, Malebolge, il pozzo
  let rhoPrec = VOLTA;
  for (const [l, rho, t0, t1, c] of INF) {
    // il terzo cerchio è fango sotto la piova (Inf., VI); il sabbione è arido e spesso (Inf., XIV)
    const [tinta, misto] = ACQUE[l] ? [null, .2] : l === "inf-c3" ? ["#4a3c2e", .45] : l === "inf-c7-g3" ? [c, .5] : [c, .2];
    roccia([uv(rhoPrec, t0), ...arco(rho, t0, t1, 6)], tinta, l, SCOGLIO_INF, misto);
    if (ACQUE[l]) {
      const [ca, ru, em] = ACQUE[l];
      tornio(arco(rho + .0022, t0 - .05, t1, 10), ca, l, { roughness: ru, metalness: .15, emissive: em || "#000", emissiveIntensity: em ? .7 : 0 });
    }
    // sassi sparsi sui ripiani e qualche piccola frana lungo le pareti
    sassi(rho, t0, t1, 26);
    for (let q = 0; q < 2; q++) frana(rhoPrec, rho, t0, t1, caso() * Math.PI * 2, .12, 22);
    rhoPrec = rho;
  }
  roccia([uv(rhoPrec, MALEB.t0), uv(MALEB.rho0, MALEB.t0)], C.pozzo, "inf-burrato");
  for (let k = 0; k < 10; k++) roccia(bolgia(k), k === 1 ? "#3a2716" : k % 2 ? C.bolgia2 : C.bolgia, "inf-b" + (k + 1), SCOGLIO_INF, k === 1 ? .5 : .2);
  roccia([uv(MALEB.rho1, MALEB.t1), uv(COCITO.rho, MALEB.t1)], C.pozzo, "inf-giganti");
  for (const [l, t0, t1] of COCITO.zone) tornio(arco(COCITO.rho, t0, t1, 6), C.ghiaccio, l, { roughness: .12, metalness: .05 });

  // le grandi ruine: tra il Limbo e i lussuriosi (Inf., V), tra Dite e il cerchio dei violenti (Inf., XII)
  frana(.88, .81, 52, 49, azimutPianta("inf-c2"), .22, 160);
  frana(.65, .57, 36, 32, azimutPianta("inf-c7-g1"), .3, 260);

  dite(); limbo(); selva(); ponti(); giganti(); lucifero(); paesaggiInferno(); personaggiInferno();
  posaMassi();

  // La natural burella: dal centro alla spiaggia del Purgatorio (non si taglia: la si vede nello spicchio aperto)
  const burella = Array.from({ length: 8 }, (_, i) => {
    const t = i / 7, u = .03 + (.42 - .03) * t + Math.sin(t * 10) * .03 * (1 - t);
    return new THREE.Vector3(Math.cos(PHI_SPIAGGIA) * u, .06 + (Math.sqrt(1 - .42 * .42) - .06) * t, Math.sin(PHI_SPIAGGIA) * u);
  });
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(burella), 120, .012, 8),
    new THREE.MeshStandardMaterial({ color: "#5e4b3c", roughness: 1 }));
  tubo.userData = { luogo: "inf-burella" }; mondo.add(tubo); sceglibili.push(tubo);

  // Il Purgatorio: la spiaggia e il monte di roccia a cornici, l'albero sulla cima
  tornio(Array.from({ length: 6 }, (_, i) => { const r = .47 - i * (.47 - PUR[0][3] * KP) / 5; return new THREE.Vector2(r, Math.sqrt(1 - r * r) + .004); }), C.spiaggia, "pur-spiaggia");
  const mp = profiloMonte();
  nocchiero();
  // il marmo candido della prima cornice (Purg., X), la pietra livida della seconda (Purg., XIII)
  const TINTE_PUR = { "pur-c1": ["#f1ebde", .7], "pur-c2": ["#75777f", .6] };
  PUR.forEach(([l, , , , c], k) => roccia(mp.slice(k === 0 ? 0 : 3 * k, 3 * k + 4), TINTE_PUR[l]?.[0] || c, l, SCOGLIO_PUR, TINTE_PUR[l]?.[1] || .45));
  // l'albero spogliato che si rinnova, di un colore «men che di rose e più che di viole» (Purg., XXXII)
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0018, .016, 8), materiale("#5b3d24"));
  tronco.position.y = py(1170) + .008; mondo.add(tronco);
  const chioma = new THREE.Mesh(new THREE.SphereGeometry(.0068, 14, 10), materiale("#a8708f", { flatShading: true }));
  chioma.position.y = py(1170) + .019; registra(chioma, "pur-eden");
  paesaggiPurgatorio();

  cieli();
  paesaggiParadiso();

  // Le facce di taglio: la sezione della Terra e del monte, con la voragine (la calotta sta a parte)
  const sezione = chiusa => {
    const forma = new THREE.Shape(), monte = profiloMonte().slice(1).reverse();
    forma.moveTo(0, monte[0].y);
    for (const q of monte) forma.lineTo(q.x, q.y);
    const aBase = Math.asin(Math.min(1, PUR[0][3] * KP)), aFine = chiusa ? Math.PI : Math.PI - B;
    for (let i = 0; i <= 64; i++) { const a = aBase + (aFine - aBase) * i / 64; forma.lineTo(Math.sin(a), Math.cos(a)); }
    for (const q of profiloInferno().slice(chiusa ? 0 : 24)) forma.lineTo(q.x, q.y);
    forma.lineTo(0, monte[0].y);
    return new THREE.ShapeGeometry(forma, 4);
  };
  GEO_TAPPO = sezione(false);
  const matTappo = pietra(C.terraDentro, { vertexColors: false, flatShading: false, clippingPlanes: [] });
  for (let i = 0; i < 2; i++) {
    const t = new THREE.Mesh(GEO_TAPPO, matTappo);
    t.userData = { solido: true, tappo: true }; mondo.add(t); tappi.push(t); solidi.push(t);
  }

  // luci dell'abisso: il fuoco delle tombe di Dite e del sabbione, il gelo di Cocito
  for (const [c, y, i, d] of [["#ff7a33", -.6, .09, .35], ["#ff9440", -.47, .07, .3], ["#bcd6ff", -.1, .03, .2]]) {
    const l = new THREE.PointLight(c, i, d, 1.2); l.position.set(0, y, 0); mondo.add(l);
  }
}

/* La città di Dite: mura merlate e torri con le fiammelle (Inf., VIII–IX), le arche infuocate (Inf., IX–X) */
function dite() {
  const tf = 40 * STRINGI * RAD, h = .70 * Math.sin(tf), yf = -.70 * Math.cos(tf);
  const mura = new THREE.Mesh(new THREE.CylinderGeometry(h, h, .03, 160, 1, true), MAT_SASSO);
  mura.position.y = yf - .012; registra(mura, "inf-dite");
  const merli = new THREE.InstancedMesh(new THREE.BoxGeometry(.006, .006, .004), MAT_SASSO, 110), o = new THREE.Object3D();
  for (let i = 0; i < 110; i++) { const a = i / 110 * Math.PI * 2; o.position.set(Math.cos(a) * h, yf - .028, Math.sin(a) * h); o.rotation.set(0, -a, 0); o.updateMatrix(); merli.setMatrixAt(i, o.matrix); }
  registra(merli, "inf-dite");
  const torre = new THREE.CylinderGeometry(.007, .008, .045, 8), fiamma = new THREE.ConeGeometry(.004, .01, 6);
  const matF = new THREE.MeshBasicMaterial({ color: "#ffb347", clippingPlanes: PIANI, clipIntersection: true });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + .2, t = new THREE.Mesh(torre, MAT_SASSO);
    t.position.set(Math.cos(a) * h, yf - .02, Math.sin(a) * h); registra(t, "inf-dite");
    const f = new THREE.Mesh(fiamma, matF); f.position.set(Math.cos(a) * h, yf - .048, Math.sin(a) * h); f.rotation.x = Math.PI; mondo.add(f);
  }
  // le arche, scoperchiate, con il fuoco dentro
  const n = 150, arche = new THREE.InstancedMesh(new THREE.BoxGeometry(.008, .0035, .0045), MAT_SASSO, n);
  const fuochi = new THREE.InstancedMesh(new THREE.BoxGeometry(.006, .0012, .003), new THREE.MeshBasicMaterial({ color: "#ff6a1f", clippingPlanes: PIANI, clipIntersection: true }), n);
  for (let i = 0; i < n; i++) {
    const p = sfera(.65 + .0018, 36.6 + caso() * 3, caso() * Math.PI * 2), g = caso() * 3;
    eretto(o, p, g); o.updateMatrix(); arche.setMatrixAt(i, o.matrix);
    eretto(o, p.clone().addScaledVector(verso(p), .0019), g); o.updateMatrix(); fuochi.setMatrixAt(i, o.matrix);
  }
  registra(arche, "inf-c6"); mondo.add(fuochi);
}
/* Il nobile castello del Limbo, cerchiato di mura (Inf., IV) */
function limbo() {
  const p = sfera(.88 + .001, 54, azimutPianta("inf-c1")), g = new THREE.Group(), m = materiale("#cfc4b0");
  for (let k = 0; k < 3; k++) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.018 - k * .005, .018 - k * .005, .006 + k * .003, 24, 1, true), m);
    w.position.y = (.006 + k * .003) / 2; g.add(w);
  }
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, .014, 8), m), a = i * Math.PI / 2;
    t.position.set(Math.cos(a) * .018, .007, Math.sin(a) * .018); g.add(t);
  }
  // il prato di fresca verdura e il bel fiumicello che cerchia il castello (Inf., IV)
  const prato = new THREE.Mesh(new THREE.CircleGeometry(.026, 32), materiale("#6f8a3c")); prato.rotation.x = -Math.PI / 2; prato.position.y = .0004;
  const fiumicello = new THREE.Mesh(new THREE.TorusGeometry(.0215, .0012, 6, 64), materiale("#6fa7b8", { roughness: .2 })); fiumicello.rotation.x = Math.PI / 2; fiumicello.position.y = .0006;
  g.add(prato, fiumicello);
  eretto(g, p); g.scale.setScalar(.6);
  g.traverse(o => { if (o.isMesh) { o.userData = { luogo: "inf-c1", solido: true, taglia: true }; sceglibili.push(o); } });
  mondo.add(g);
}
/* La selva dei suicidi: tronchi nodosi e storti (Inf., XIII) */
function selva() {
  const n = 220, mat = materiale("#2f241c", { flatShading: true });
  const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0006, .0013, .016, 5), mat, n);
  const ra = new THREE.InstancedMesh(new THREE.ConeGeometry(.0006, .009, 4), mat, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const p = sfera(.545, 29.4 + caso() * 2.4, caso() * Math.PI * 2);
    eretto(o, p.clone().addScaledVector(verso(p), .007), caso() * 6); o.rotateX((caso() - .5) * .6); o.rotateZ((caso() - .5) * .6);
    o.updateMatrix(); tr.setMatrixAt(i, o.matrix);
    o.translateY(.004); o.rotateZ(.9 + caso() * .6); o.translateY(.004); o.updateMatrix(); ra.setMatrixAt(i, o.matrix);
  }
  registra(tr, "inf-c7-g2"); registra(ra, "inf-c7-g2");
}
/* Malebolge: gli scogli che fanno da ponte sui fossi; sulla sesta bolgia sono rotti (Inf., XXI e XXIII) */
function ponti() {
  const phi0 = azimutPianta("inf-b1"), d = (MALEB.t0 - MALEB.t1) / 10;
  for (let j = 0; j < 5; j++) {
    const phi = phi0 + j * Math.PI * 2 / 5;
    for (let k = 0; k < 10; k++) {
      const to = MALEB.t0 - k * d, ti = to - d;
      const ro = MALEB.rho0 - (MALEB.rho0 - MALEB.rho1) * k / 10, ri = MALEB.rho0 - (MALEB.rho0 - MALEB.rho1) * (k + 1) / 10;
      if (k === 5) { frana(ro, (ro + ri) / 2 - .014, to, to - d * .5, phi, .05, 26); continue; }
      const curva = new THREE.CatmullRomCurve3([sfera(ro + .001, to + .15, phi), sfera((ro + ri) / 2 + .003, (to + ti) / 2, phi), sfera(ri + .001, ti - .15, phi)]);
      registra(new THREE.Mesh(new THREE.TubeGeometry(curva, 10, .0024, 5), MAT_SASSO), "inf-b" + (k + 1));
    }
  }
}
/* I Giganti, dall'ombelico in su fuori dal pozzo (Inf., XXXI) */
function giganti() {
  const corpo = new THREE.CylinderGeometry(.0016, .0024, .028, 7), testa = new THREE.SphereGeometry(.002, 8, 6), m = materiale("#5b5048", { flatShading: true });
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group(), c = new THREE.Mesh(corpo, m), t = new THREE.Mesh(testa, m);
    t.position.y = .0155; g.add(c, t);
    eretto(g, sfera(.125, 9.2, i / 8 * Math.PI * 2 + .3));
    g.traverse(o => { if (o.isMesh) { o.userData = { luogo: "inf-giganti", solido: true, taglia: true }; sceglibili.push(o); } });
    mondo.add(g);
  }
}
/* Lucifero, confitto nel ghiaccio: tre facce, sei ali di pipistrello (Inf., XXXIV) */
function lucifero() {
  const scuro = new THREE.MeshStandardMaterial({ color: "#2b2420", roughness: .75, side: THREE.DoubleSide, flatShading: true });
  const luc = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(.0045, .08, 6, 12), scuro); corpo.position.y = -.012;
  luc.add(corpo);
  [["#6e1f18", 0], ["#b5a36c", 2.09], ["#191512", 4.19]].forEach(([c, a]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(.0042, 14, 10), new THREE.MeshStandardMaterial({ color: c, roughness: .7, flatShading: true }));
    f.position.set(Math.cos(a) * .003, -.062, Math.sin(a) * .003); luc.add(f);
  });
  const forma = new THREE.Shape();
  forma.moveTo(0, 0); forma.lineTo(.11, .028);
  forma.quadraticCurveTo(.095, -.004, .088, -.03); forma.quadraticCurveTo(.07, -.012, .062, -.036);
  forma.quadraticCurveTo(.045, -.016, .036, -.036); forma.quadraticCurveTo(.022, -.014, 0, -.022);
  const geo = new THREE.ShapeGeometry(forma, 6);
  for (let i = 0; i < 6; i++) {
    const ala = new THREE.Mesh(geo, scuro), perno = new THREE.Group();
    ala.rotation.x = Math.PI / 2; ala.rotation.z = -.5; ala.scale.setScalar(.3); perno.add(ala);
    perno.position.y = -.054 + (i % 2) * .003; perno.rotation.y = i / 6 * Math.PI * 2 + .5;
    luc.add(perno);
  }
  luc.traverse(o => { if (o.isMesh) { o.userData = { luogo: "inf-giudecca" }; sceglibili.push(o); } });
  mondo.add(luc);
}

/* Le sfere dell'aria e del fuoco, i nove cieli, l'Empireo */
function cieli() {
  const velo = (r, c, op) => mondo.add(new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: PIANI, clipIntersection: true })));
  const orbita = (r, c) => {
    const pts = Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos(i / 128 * Math.PI * 2) * r, 0, Math.sin(i / 128 * Math.PI * 2) * r));
    mondo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .55 })));
  };
  velo(1.37, C.aria, .05); velo(1.62, C.fuoco, .05);
  for (const [l, r0, r1, c, rp] of CIELI) {
    velo(r1, C.cielo, .045); orbita(r1, "#7d9a86");
    const gp = new THREE.SphereGeometry(rp, 32, 24);
    if (l === "par-luna") {      // i «segni bui» della Luna (Par., II)
      const cc = [], v = new THREE.Vector3(), a = new THREE.Color("#ece8dc"), b = new THREE.Color("#a7a294"), t = new THREE.Color();
      for (let i = 0; i < gp.attributes.position.count; i++) { v.fromBufferAttribute(gp.attributes.position, i).multiplyScalar(40); t.copy(a).lerp(b, smoothstep(fbm(v.x, v.y, v.z, 3), .45, .62)); cc.push(t.r, t.g, t.b); }
      gp.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3));
    }
    const pianeta = new THREE.Mesh(gp, l === "par-primo-mobile" ? new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      : new THREE.MeshStandardMaterial({ color: l === "par-luna" ? "#ffffff" : c, vertexColors: l === "par-luna", roughness: .6, emissive: l === "par-sole" ? "#e0a020" : "#000000", emissiveIntensity: l === "par-sole" ? .9 : 0 }));
    pianeta.position.set(0, (r0 + r1) / 2, 0); pianeta.userData = { luogo: l }; mondo.add(pianeta); sceglibili.push(pianeta);
  }
  const st = [];
  for (let i = 0; i < 700; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(3.36 + Math.random() * .12); st.push(v.x, v.y, v.z); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(st, 3));
  mondo.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#d9b04c", size: .018, clippingPlanes: PIANI, clipIntersection: true })));
  mondo.add(new THREE.Mesh(new THREE.SphereGeometry(4.6, 64, 48), new THREE.MeshBasicMaterial({ color: C.empireo, transparent: true, opacity: .35, side: THREE.BackSide, depthWrite: false })));
  const rosa = new THREE.Group();
  const nPetali = Array.from({ length: 6 }, (_, k) => 18 + k * 4).reduce((a, b) => a + b);
  const petali = new THREE.InstancedMesh(new THREE.SphereGeometry(.018, 10, 8), new THREE.MeshStandardMaterial({ color: "#fbf6ea", roughness: .5, emissive: "#f3e3b0", emissiveIntensity: .25 }), nPetali);
  const o3 = new THREE.Object3D(); let n = 0;
  for (let k = 0; k < 6; k++) for (let i = 0; i < 18 + k * 4; i++) {
    const a = i / (18 + k * 4) * Math.PI * 2, r = .05 + k * .032;
    o3.scale.set(1, .45, 1.6); o3.position.set(Math.cos(a) * r, k * .025, Math.sin(a) * r); o3.rotation.set(0, -a, 0);
    o3.updateMatrix(); petali.setMatrixAt(n++, o3.matrix);
  }
  petali.userData = { luogo: "par-empireo" }; rosa.add(petali); sceglibili.push(petali);
  const punto = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff6cc" }));
  punto.position.y = .02; rosa.add(punto);
  rosa.position.y = ROSA_Y; mondo.add(rosa);
}

/* ---------- La calotta: la volta sopra l'Inferno, con Gerusalemme sul colmo ---------- */
const sup = (tdeg, phi, h = 0) => { const t = tdeg * RAD, r = 1 + h; return new THREE.Vector3(r * Math.sin(t) * Math.cos(phi), -r * Math.cos(t), r * Math.sin(t) * Math.sin(phi)); };
// il monte di Sion, un rilievo dolce sul colmo (a Gerusalemme «in alto» è verso −y)
const altoColle = r => -Math.sqrt(1 - r * r) - .028 * Math.pow(Math.max(0, 1 - (r / .085) ** 2), 1.5);
const SCOGLIO_TERRA = { amp: .0014, freq: 80, periodo: 1 / 600, buio: false, piano: () => 0,
  strato: v => { const h = Math.hypot(v.x, v.z) || 1e-6; return [v.y, new THREE.Vector3(v.x / h, 0, v.z / h)]; }, rastrema: () => 1 };

function gerusalemme() {
  const B = BOCCA * STRINGI * RAD;
  calotta = new THREE.Group(); mondo.add(calotta); PADRE = calotta;
  registra(new THREE.Mesh(mappamondo(new THREE.SphereGeometry(1, 128, 40, 0, Math.PI * 2, Math.PI - B, B)), materiale(0xffffff, { vertexColors: true, side: THREE.FrontSide })), null);
  calotta.add(new THREE.Mesh(new THREE.SphereGeometry(.999, 64, 16, 0, Math.PI * 2, Math.PI - B, B), materiale(C.terraDentro, { side: THREE.BackSide })));
  roccia(arco(VOLTA, 0, BOCCA, 24), null, null, SCOGLIO_INF, .2, MAT_CALOTTA);
  roccia([uv(VOLTA, BOCCA), uv(1.001, BOCCA)], C.terraDentro, null, SCOGLIO_INF, .5, MAT_CALOTTA);
  roccia(Array.from({ length: 34 }, (_, i) => { const r = .09 * i / 33; return new THREE.Vector2(r, altoColle(r)); }), "#9a9466", null, SCOGLIO_TERRA, .5, MAT_CALOTTA);

  const R = .03, y = altoColle, pietraCitta = materiale("#e3d7bf", { flatShading: true });
  const qui = (o, x, z, su = 0) => o.position.set(x, y(Math.hypot(x, z)) - su, z);
  // le mura, con le torri
  const mura = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .007, 72, 1, true), pietraCitta);
  mura.position.y = y(R) - .0025; registra(mura, null, true, false);
  sparsi(new THREE.BoxGeometry(.0042, .011, .0042), pietraCitta, 20, (o, i) => { const a = i / 20 * Math.PI * 2; qui(o, Math.cos(a) * R, Math.sin(a) * R, .004); o.rotation.y = -a; });
  // le case, fitte, a tetto piano
  const libero = (x, z) => Math.hypot(x - .011, z + .007) > .0095 && Math.hypot(x + .01, z - .008) > .0062 && Math.hypot(x + .018, z - .016) > .0045;
  sparsi(new THREE.BoxGeometry(1, 1, 1), materiale("#ffffff", { flatShading: true }), 340, (o, i) => {
    let x, z;
    do { const r = R * .94 * Math.sqrt(caso()), a = caso() * Math.PI * 2; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (!libero(x, z));
    const w = .0018 + caso() * .0026, h = .0014 + caso() * .0032, d = .0018 + caso() * .0026;
    o.scale.set(w, h, d); qui(o, x, z, h / 2 - .0004); o.rotation.y = caso() < .5 ? 0 : Math.PI / 2;
    return ["#ebe1cc", "#dccdac", "#cfba95", "#f1e8d6", "#c6ad86"][i % 5];
  });
  // il Tempio sulla sua spianata, con la cupola d'oro
  const spianata = new THREE.Mesh(new THREE.BoxGeometry(.017, .002, .014), pietraCitta); qui(spianata, .011, -.007, .0006); registra(spianata, null, true, false);
  const ottagono = new THREE.Mesh(new THREE.CylinderGeometry(.0052, .0052, .0045, 8), materiale("#d9cfb9", { flatShading: true })); qui(ottagono, .011, -.007, .0035); registra(ottagono, null, true, false);
  const oro = new THREE.Mesh(new THREE.SphereGeometry(.0042, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), materiale("#d4a446", { metalness: .55, roughness: .3 }));
  oro.rotation.x = Math.PI; qui(oro, .011, -.007, .0057); registra(oro, null, true, false);
  // il Santo Sepolcro, rotondo, con la cupola di piombo; il Calvario con le tre croci
  const rotonda = new THREE.Mesh(new THREE.CylinderGeometry(.0038, .0038, .0045, 16), pietraCitta); qui(rotonda, -.01, .008, .0022); registra(rotonda, null, true, false);
  const piombo = new THREE.Mesh(new THREE.SphereGeometry(.0034, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), materiale("#8f8d86", { roughness: .5 }));
  piombo.rotation.x = Math.PI; qui(piombo, -.01, .008, .0045); registra(piombo, null, true, false);
  const croce = materiale("#3b2c20");
  [-.0028, 0, .0028].forEach((dx, i) => {
    const h = i === 1 ? .0062 : .0052;
    const v = new THREE.Mesh(new THREE.BoxGeometry(.0005, h, .0005), croce); qui(v, -.018 + dx, .016, h / 2); registra(v, null, true, false);
    const o = new THREE.Mesh(new THREE.BoxGeometry(.0028, .0005, .0005), croce); qui(o, -.018 + dx, .016, h * .78); registra(o, null, true, false);
  });
  // gli ulivi sui fianchi del colle
  sparsi(new THREE.SphereGeometry(1, 6, 5), materiale("#ffffff", { flatShading: true }), 200, (o, i) => {
    const r = .034 + caso() * .05, a = caso() * Math.PI * 2, s = .0017 + caso() * .0013;
    o.scale.set(s, s * .8, s); qui(o, Math.cos(a) * r, Math.sin(a) * r, s * .55);
    return ["#5d6a3b", "#6b7646", "#4f5c33"][i % 3];
  });
  // la calotta non si seziona: fa da tetto intatto sopra lo spicchio aperto, finché non la si toglie
  calotta.traverse(o => {
    if (o.material && o.material !== MAT_SAGOMA) o.material.clippingPlanes = null;
    if (o.userData) o.userData.taglia = false;
  });
  PADRE = mondo;
}
// Scoperchiare l'Inferno: la calotta si alza e se ne va; richiudendo torna al suo posto
function scoperchia() {
  if (calotta.userData.inMoto) return;
  calotta.userData.inMoto = true;
  const apri = !scoperchiato; scoperchiato = apri;
  $("#scoperchia").textContent = apri ? "Richiudi" : "Scoperchia"; $("#scoperchia").classList.remove("invito");
  if (!apri) calotta.visible = true;
  const p0 = calotta.position.clone(), r0 = calotta.rotation.z;
  const p1 = apri ? new THREE.Vector3(.5, -2.2, 0) : new THREE.Vector3(), r1 = apri ? -.7 : 0;
  anima(3000, k => { calotta.position.lerpVectors(p0, p1, k); calotta.rotation.z = r0 + (r1 - r0) * k; }).then(() => {
    if (apri) calotta.visible = false;
    calotta.userData.inMoto = false;
  });
}

/* ---------- I paesaggi del testo: Inferno ---------- */
function fossoDati(k) {
  const d = (MALEB.t0 - MALEB.t1) / 10, to = MALEB.t0 - k * d;
  const ro = MALEB.rho0 - (MALEB.rho0 - MALEB.rho1) * k / 10, ri = MALEB.rho0 - (MALEB.rho0 - MALEB.rho1) * (k + 1) / 10;
  return { d, to, ti: to - d, ro, ri, rm: (ro + ri) / 2 - .014 };
}
function paesaggiInferno() {
  const azSelva = azimutPianta("inf-antinferno");
  // la selva oscura e il colle, con le spalle vestite dei raggi del sole (Inf., I)
  // tanti alberi fitti, «selvaggia e aspra e forte»: chiome scure su tronchi, e il sottobosco
  // una macchia irregolare attorno al suo centro, non un rettangolo
  const centroSelva = sup(36.5, azSelva), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  e1.crossVectors(centroSelva, SU).normalize(); e2.crossVectors(centroSelva, e1).normalize();
  const inSelva = () => {
    let x, z; do { x = caso() * 2 - 1; z = caso() * 2 - 1; } while (Math.hypot(x, z) > .75 + .3 * Math.sin(Math.atan2(z, x) * 3 + 1) * Math.cos(Math.atan2(z, x) * 2));
    return centroSelva.clone().addScaledVector(e1, x * .17).addScaledVector(e2, z * .11).normalize();
  };
  sparsi(new THREE.ConeGeometry(1, 1, 6), materiale("#ffffff", { flatShading: true }), 1600, (o, i) => {
    const p = inSelva(), s = .0028 + caso() * .0045;
    eretto(o, p, caso() * 6); o.translateY(s * 1.6); o.scale.set(s * .55, s * 2.6, s * .55);
    o.rotateX((caso() - .5) * .25);
    return ["#1d2a19", "#25321f", "#18221a", "#2c3a24"][i % 4];
  }, "inf-selva");
  sparsi(new THREE.CylinderGeometry(.12, .18, 1, 5), materiale("#2e2219"), 600, o => {
    const p = inSelva(), s = .003 + caso() * .003; eretto(o, p); o.translateY(s * .45); o.scale.set(s, s * .9, s);
  });
  sparsi(new THREE.IcosahedronGeometry(1, 0), materiale("#ffffff", { flatShading: true }), 500, (o, i) => {
    const p = inSelva(), s = .0018 + caso() * .002; eretto(o, p, caso() * 6); o.scale.set(s, s * .55, s);
    return ["#2a3522", "#334128", "#232d1d"][i % 3];
  });
  const colle = new THREE.Mesh(new THREE.SphereGeometry(.026, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), materiale("#9db35e", { flatShading: true }));
  eretto(colle, sup(43.5, azSelva)); colle.scale.set(1, .45, 1); registra(colle, "inf-selva");
  // la porta senza serrame, con la scritta di colore oscuro (Inf., III)
  const porta = new THREE.Group(), pp = materiale("#4a413a", { flatShading: true });
  for (const x of [-.006, .006]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.003, .014, .003), pp); c.position.set(x, .007, 0); porta.add(c); }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(.017, .004, .004), pp); arch.position.y = .0155; porta.add(arch);
  eretto(porta, sfera(.95, 60.5, azSelva)); mondo.add(porta);
  // le barche di Caronte sull'Acheronte (Inf., III) e di Flegiàs sullo Stige (Inf., VIII)
  const barca = (p, giro) => { const b = new THREE.Mesh(new THREE.SphereGeometry(.0065, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), materiale("#3a291c", { flatShading: true })); eretto(b, p, giro); b.scale.set(1, .45, .38); mondo.add(b); };
  caronte();
  barca(sfera(.70 + .0026, 41.6, azimutPianta("inf-c5")), 1.2);
  // la bufera infernal, che mai non resta (Inf., V)
  const nB = 1100, pb = new Float32Array(nB * 3);
  for (let i = 0; i < nB; i++) {
    const t = (49 + caso() * 3) * STRINGI * RAD, f = caso() * Math.PI * 2, r = .812 + Math.pow(caso(), 1.6) * .045;
    pb[3 * i] = r * Math.sin(t) * Math.cos(f); pb[3 * i + 1] = -r * Math.cos(t); pb[3 * i + 2] = r * Math.sin(t) * Math.sin(f);
  }
  const bufera = nuvola(pb, { colore: "#3a2f28", size: .006, opacita: .45 });
  animati.push(dt => { bufera.rotation.y += dt * .35; });
  // piova eterna, grandine grossa e acqua tinta e neve (Inf., VI)
  pioggia({ rho: .78, t0: 49, t1: 46, alto: .03, n: 900, colore: "#a9b8bd", size: .0024, v: .07, opacita: .7 });
  // i pesi che avari e prodighi voltano per forza di poppa (Inf., VII)
  for (let i = 0; i < 40; i++) massi.push([sfera(.745 + .0045, 44.6 + (caso() - .5) * 1.6, i / 40 * Math.PI * 2 + caso() * .06), .004 + caso() * .0015]);
  // sul sabbione, la pioggia di dilatate falde di fuoco (Inf., XIV)
  pioggia({ rho: .515, t0: 28.8, t1: 25.3, alto: .05, n: 600, colore: "#ffa040", size: .006, v: .017, additivo: true, opacita: .95 });
  // il ruscelletto rosso che esce dalla selva, attraversa il sabbione e precipita nel burrato (Inf., XIV e XVI)
  const azR = azimutPianta("inf-c7-g3");
  const rivo = new THREE.CatmullRomCurve3([sfera(.5475, 31, azR), sfera(.5168, 28.6, azR + .02), sfera(.5168, 26.6, azR - .015), sfera(.516, 25.3, azR),
    sfera(.5, 24.85, azR), sfera(.42, 24.8, azR), sfera(.33, 24.8, azR), sfera(.302, 24.6, azR)]);
  registra(new THREE.Mesh(new THREE.TubeGeometry(rivo, 90, .0017, 5), materiale("#7a170f", { emissive: "#4a0905", emissiveIntensity: .9, roughness: .3 })), "inf-c7-g3", true, false);
  // Malebolge: lo sterco della seconda bolgia (Inf., XVIII), la pece bollente della quinta (Inf., XXI)
  const fosso = (k, colore, extra) => { const f = fossoDati(k); return tornio(arco(f.rm + .003, f.to - .27 * f.d, f.to - .73 * f.d, 6), colore, "inf-b" + (k + 1), extra); };
  fosso(1, "#2c1d10", { roughness: .55 });
  fosso(4, "#0a0807", { roughness: .05, metalness: .4 });
  // le fiammelle dell'ottava bolgia, ognuna con un peccatore dentro (Inf., XXVI)
  const f8 = fossoDati(7), n8 = 260, p8 = new Float32Array(n8 * 3);
  for (let i = 0; i < n8; i++) { const v = sfera(f8.rm + .004 + caso() * .006, f8.to - (.3 + caso() * .4) * f8.d, caso() * Math.PI * 2); p8[3 * i] = v.x; p8[3 * i + 1] = v.y; p8[3 * i + 2] = v.z; }
  const fiammelle = nuvola(p8, { colore: "#ffb050", size: .006, additivo: true });
  animati.push((dt, t) => { fiammelle.material.opacity = .8 + .12 * Math.sin(t * 1.6); });
  // e, più grande delle altre, la fiamma «cornuta» di Ulisse e Diomede: il corno maggiore è Ulisse (Inf., XXVI, 52-54 e 85-90)
  {
    const g = new THREE.Group(), lingua = new THREE.ConeGeometry(1, 1, 10, 1, true);
    const fuori = new THREE.MeshBasicMaterial({ color: "#e8621c", transparent: true, opacity: .92, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: PIANI, clipIntersection: true });
    const dentro = new THREE.MeshBasicMaterial({ color: "#ffd36a", transparent: true, opacity: .95, depthWrite: false, clippingPlanes: PIANI, clipIntersection: true });
    const corna = [];
    // le due corna nascono da una sola base e si aprono, come una fiamma divisa
    for (const [x, h, r, z] of [[-.0011, .017, .0022, .2], [.0013, .012, .0018, -.28]]) {
      const c = new THREE.Group(); c.position.x = x; c.userData.z = z; c.rotation.z = z;
      const a = new THREE.Mesh(lingua, fuori); a.scale.set(r, h, r); a.position.y = h / 2;
      const b = new THREE.Mesh(lingua, dentro); b.scale.set(r * .5, h * .6, r * .5); b.position.y = h * .3;
      c.add(a, b); g.add(c); corna.push(c);
    }
    const az8 = azimutPianta("inf-b8");
    // di fronte a chi guarda dal mezzo del pozzo: le corna si aprono lungo il fosso
    const p8f = sfera(f8.rm + .002, f8.to - .5 * f8.d, az8); orienta(g, p8f, new THREE.Vector3(-p8f.x, 0, -p8f.z)); mondo.add(g);
    animati.push((dt, t) => { corna.forEach((c, i) => { c.scale.set(1, 1 + .1 * Math.sin(t * 5.3 + i * 2), 1); c.rotation.z = c.userData.z + .06 * Math.sin(t * 2.1 + i); }); });
  }
}

/* ---------- I paesaggi del testo: Purgatorio ---------- */
function paesaggiPurgatorio() {
  const cil = (r, y, phi) => new THREE.Vector3(r * Math.cos(phi), y, r * Math.sin(phi));
  const iPur = l => PUR.findIndex(x => x[0] === l);
  const pavimento = k => py(PUR[k][2]), parete = k => (PUR[k + 1] ? PUR[k + 1][3] * KP : 0), orlo = k => PUR[k][3] * KP;
  // il mare attorno all'isola, lucido (Purg., I)
  const a0 = Math.asin(.468);
  registra(new THREE.Mesh(new THREE.SphereGeometry(1.0007, 160, 40, 0, Math.PI * 2, a0, Math.PI / 2 - a0),
    materiale("#5f8f98", { roughness: .16, metalness: .15, side: THREE.FrontSide })), null, true, false);
  // i giunchi sul molle limo della riva (Purg., I)
  sparsi(new THREE.ConeGeometry(1, 1, 4), materiale("#8c8a4c", { flatShading: true }), 700, o => {
    const r = .45 + caso() * .02, a = caso() * Math.PI * 2, h = .004 + caso() * .005;
    o.position.set(r * Math.cos(a), Math.sqrt(1 - r * r) + .004 + h / 2, r * Math.sin(a)); o.scale.set(.0005, h, .0005); o.rotation.set((caso() - .5) * .4, 0, (caso() - .5) * .4);
  }, "pur-spiaggia");
  // la valletta fiorita: oro, argento, cocco, biacca, indaco, smeraldo (Purg., VII)
  const kV = iPur("pur-valletta"), FIORI = ["#d4af37", "#d0d0d0", "#a3192d", "#f6f2ea", "#3d3f93", "#2f8a58"];
  sparsi(new THREE.IcosahedronGeometry(1, 0), materiale("#ffffff", { roughness: .6 }), 900, (o, i) => {
    const r = parete(kV) + .002 + caso() * (orlo(kV) - parete(kV) - .004), a = caso() * Math.PI * 2, s = .0008 + caso() * .0008;
    o.position.set(r * Math.cos(a), pavimento(kV) + s * .6, r * Math.sin(a)); o.scale.setScalar(s); return FIORI[i % 6];
  }, "pur-valletta");
  // la porta: tre gradi, bianco, perso e crepato, porfido fiammeggiante; l'angelo sulla soglia (Purg., IX)
  const kP = iPur("pur-porta"), yP = pavimento(kP), rP = parete(kP), fP = PHI_SPIAGGIA + (kP + 1) * .55;
  ["#f3f0e9", "#3a2236", "#a02a20"].forEach((c, j) => {
    const d = .0075 - j * .002, g = new THREE.Mesh(new THREE.BoxGeometry(.013 - j * .002, .0024, d), materiale(c, { roughness: j ? .8 : .25, flatShading: true }));
    g.position.copy(cil(rP + d / 2 - .0005, yP + .0012 + j * .0024, fP)); g.rotation.y = Math.PI / 2 - fP; registra(g, "pur-porta");
  });
  const uscio = new THREE.Mesh(new THREE.BoxGeometry(.008, .013, .0015), materiale("#2d2621"));
  uscio.position.copy(cil(rP + .0006, yP + .0072 + .0065, fP)); uscio.rotation.y = Math.PI / 2 - fP; registra(uscio, "pur-porta");
  const angelo = new THREE.Mesh(new THREE.ConeGeometry(.0017, .008, 8), materiale("#f6f3ea"));
  angelo.position.copy(cil(rP + .0022, yP + .0072 + .004, fP + .012)); registra(angelo, "pur-porta");
  // la veste color di cenere, e la spada nuda in mano, che riflette i raggi (Purg., IX, 82-84 e 115)
  angelo.material.color.set("#a39d90");
  {
    const tg = new THREE.Vector3(-Math.sin(fP), 0, Math.cos(fP));
    const capo = new THREE.Mesh(new THREE.SphereGeometry(.0009, 8, 6), materiale("#fff4dc", { emissive: "#ffe9b0", emissiveIntensity: .5 }));
    capo.position.copy(angelo.position); capo.position.y += .0049; registra(capo, "pur-porta");
    const spada = new THREE.Mesh(new THREE.BoxGeometry(.0003, .0085, .0006), materiale("#f2f4fb", { metalness: .9, roughness: .12, emissive: "#fff3cf", emissiveIntensity: .7 }));
    spada.position.copy(angelo.position).addScaledVector(tg, .0019); spada.position.y += .0045; spada.rotation.y = Math.PI / 2 - fP; spada.rotateZ(.35); registra(spada, "pur-porta");
    for (const s of [-1, 1]) {
      const ala = new THREE.Mesh(new THREE.BoxGeometry(.0003, .0055, .0024), materiale("#f6f3ea"));
      ala.position.copy(angelo.position).addScaledVector(tg, s * .0012); ala.position.y += .0035; ala.rotation.y = Math.PI / 2 - fP; ala.rotateX(s * .35); registra(ala, "pur-porta");
    }
  }
  // le scale tagliate nel sasso, da una cornice all'altra
  const gradini = [];
  for (let k = kP + 1; k < PUR.length - 1; k++) {
    const y0 = pavimento(k), y1 = pavimento(k + 1), rW = parete(k), f0 = PHI_SPIAGGIA + (k + 1.5) * .55, n = 9, h = (y1 - y0) / n;
    for (let j = 0; j < n; j++) gradini.push([rW, y0, (j + 1) * h, f0 + j * .0042 / rW]);
  }
  sparsi(new THREE.BoxGeometry(1, 1, 1), materiale("#b8a888", { flatShading: true }), gradini.length, (o, i) => {
    const [rW, y0, h, f] = gradini[i];
    o.position.copy(cil(rW + .002, y0 + h / 2, f)); o.rotation.y = Math.PI / 2 - f; o.scale.set(.0042, h, .004);
  });
  // il fumo degli iracondi, che fa velo agli occhi (Purg., XVI)
  const k3 = iPur("pur-c3"), n3 = 900, p3 = new Float32Array(n3 * 3);
  for (let i = 0; i < n3; i++) {
    const r = parete(k3) + caso() * (orlo(k3) - parete(k3)) * 1.15, a = caso() * Math.PI * 2, yy = pavimento(k3) + caso() * (pavimento(k3 + 1) - pavimento(k3)) * .9;
    p3[3 * i] = r * Math.cos(a); p3[3 * i + 1] = yy; p3[3 * i + 2] = r * Math.sin(a);
  }
  const fumo = nuvola(p3, { colore: "#4a4541", size: .02, opacita: .28 });
  animati.push(dt => { fumo.rotation.y += dt * .04; });
  // l'albero «che digradava in giuso», con il liquor chiaro che cade dall'alta roccia (Purg., XXII e XXIV)
  const k6 = iPur("pur-c6"), y6 = pavimento(k6), r6 = (parete(k6) + orlo(k6)) / 2;
  for (const f of [PHI_SPIAGGIA + 1.1, PHI_SPIAGGIA + 3.9]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.0007, .001, .006, 6), materiale("#4d3420")); t.position.copy(cil(r6, y6 + .003, f)); registra(t, "pur-c6");
    const c = new THREE.Mesh(new THREE.ConeGeometry(.0075, .017, 9), materiale("#3e6a2b", { flatShading: true }));
    c.rotation.x = Math.PI; c.position.copy(cil(r6, y6 + .014, f)); registra(c, "pur-c6");
    sparsi(new THREE.SphereGeometry(1, 6, 5), materiale("#d18a36"), 26, o => {
      const a = caso() * Math.PI * 2, u = caso(), rr = .0075 * u + .0008, p = cil(r6, y6 + .0055 + .017 * u, f);
      o.position.set(p.x + Math.cos(a) * rr, p.y, p.z + Math.sin(a) * rr); o.scale.setScalar(.0011);
    }, "pur-c6");
    const acqua = new THREE.Mesh(new THREE.CylinderGeometry(.0005, .0009, .03, 6), materiale("#cfe8f2", { transparent: true, opacity: .55, roughness: .1 }));
    acqua.position.copy(cil(parete(k6) + .0012, y6 + .03, f)); registra(acqua, "pur-c6");
  }
  // la settima cornice: la ripa balestra fiamma in fuori, e dall'orlo un vento la respinge (Purg., XXV)
  const k7 = iPur("pur-c7"), y7 = pavimento(k7), rI = parete(k7);
  const fiamma = new THREE.Mesh(new THREE.CylinderGeometry(rI + .004, rI + .0004, .016, 120, 1, true),
    new THREE.MeshBasicMaterial({ color: "#ff8a3a", transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: PIANI, clipIntersection: true }));
  fiamma.position.y = y7 + .008; registra(fiamma, "pur-c7", true, false);
  const n7 = 300, p7 = new Float32Array(n7 * 3);
  for (let i = 0; i < n7; i++) { const r = rI + .0005 + caso() * .0045, a = caso() * Math.PI * 2; p7[3 * i] = r * Math.cos(a); p7[3 * i + 1] = y7 + caso() * .02; p7[3 * i + 2] = r * Math.sin(a); }
  const faville = nuvola(p7, { colore: "#ffc070", size: .004, additivo: true });
  animati.push((dt, t) => { fiamma.material.opacity = .45 + .05 * Math.sin(t * 1.3); faville.rotation.y -= dt * .15; });
  // l'Eden: la divina foresta spessa e viva, Letè ed Eunoè da una sola fontana (Purg., XXVIII e XXXIII)
  const yE = py(1170), rE = orlo(iPur("pur-eden")) * .94;
  sparsi(new THREE.ConeGeometry(1, 1, 7), materiale("#ffffff", { flatShading: true }), 140, (o, i) => {
    const r = .009 + (rE - .009) * Math.sqrt(caso()), a = caso() * Math.PI * 2, s = .0014 + caso() * .0012;
    o.position.set(r * Math.cos(a), yE + s * 1.7, r * Math.sin(a)); o.scale.set(s, s * 3.4, s);
    return ["#3f6f25", "#557f2e", "#6a8f36", "#4a7d2a"][i % 4];
  }, "pur-eden");
  for (const [f, c] of [[PHI_SPIAGGIA - .6, "#86b8d6"], [PHI_SPIAGGIA - .6 + Math.PI, "#a9d3c7"]]) {
    const pts = Array.from({ length: 9 }, (_, i) => cil(.0015 + i * rE / 8.5, yE + .001, f + Math.sin(i * 1.3) * .25 / (1 + i)));
    registra(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .0009, 5), materiale(c, { roughness: .15 })), "pur-eden", true, false);
  }
  // Catone sulla spiaggia: veglio solo, degno di tanta reverenza, con la barba lunga e di pel bianco mista (Purg., I, 31-36)
  {
    const r = .442, a = PHI_SPIAGGIA - .12, c = figurina(.0065, "#d9d3c6", "#e6d8c2");
    const barba = new THREE.Mesh(new THREE.ConeGeometry(.0007, .0024, 6), materiale("#f4f1ea")); barba.position.set(0, .0065 * .74, .0004); barba.rotation.x = Math.PI; c.add(barba);
    c.position.set(r * Math.cos(a), Math.sqrt(1 - r * r) + .0042, r * Math.sin(a)); c.rotation.y = -Math.PI / 2 - a;
    mondo.add(fondi(c, "pur-spiaggia"));
  }
  // gli angeli all'uscita di ogni cornice, accanto alla scala: cancellano un P dalla fronte (Purg., XII e seguenti)
  schiera(cont => {
    for (let k = kP + 1; k < PUR.length - 1; k++) {
      const f0 = PHI_SPIAGGIA + (k + 1.5) * .55, a = aliDi(figurina(.005, "#fbf8ef", "#fff4d8"), .005, "#ffffff", .6);
      a.position.copy(cil(parete(k) + .0075, pavimento(k), f0 - .014)); a.rotation.y = Math.PI / 2 - f0; cont.add(a);
    }
  }, "pur-c1");
  // le anime del monte, ciascuna nella sua pena: figure in posa, ogni schiera fusa in un solo oggetto
  const H = .0064;
  const schieraPur = (luogo, n, dove, colore, posa, v = 0) => {
    const c = new THREE.Group();
    for (let i = 0; i < n; i++) { const [r, y, a, giro = 0] = dove(i); const f = penitente(H * (.9 + caso() * .2), colore, posa, i); f.position.copy(cil(r, y, a)); f.rotation.y = Math.PI / 2 - a + giro; c.add(f); }
    const m = fondi(c, luogo); mondo.add(m); if (v) animati.push(dt => { m.rotation.y += dt * v; }); return m;
  };
  const fascia = (k, f0, f1) => parete(k) + (orlo(k) - parete(k)) * (f0 + caso() * (f1 - f0));
  // gli scomunicati, che vengono come le pecorelle escon del chiuso, a una, a due, a tre (Purg., III, 79-84)
  { const k = iPur("pur-scomunicati"), a0 = PHI_SPIAGGIA + .9;
    schieraPur("pur-scomunicati", 50, i => [fascia(k, .25, .8), pavimento(k), a0 + Math.floor(i / 3) * .035 + caso() * .02], "#e9e2d2", "gregge", .006); }
  // i pigri, seduti all'ombra di un gran masso, Belacqua con le ginocchia abbracciate (Purg., IV, 103-111)
  { const k = iPur("pur-pigri"), a0 = PHI_SPIAGGIA + 1.7, rm = (parete(k) + orlo(k)) / 2;
    const masso = new THREE.Mesh(new THREE.IcosahedronGeometry(.009, 1), MAT_SASSO); masso.position.copy(cil(parete(k) + .006, pavimento(k) + .005, a0)); masso.scale.set(1, .8, 1.4); registra(masso, "pur-pigri");
    schieraPur("pur-pigri", 16, i => [rm + (caso() - .3) * .012, pavimento(k), a0 + .03 + (i - 8) * .012], "#cdbf9f", "seduto"); }
  // la valletta: i principi che cantano Salve, Regina; i due angeli verdi con le spade spuntate; il serpente (Purg., VII-VIII)
  { const k = iPur("pur-valletta"), a0 = PHI_SPIAGGIA + 2.6, rm = (parete(k) + orlo(k)) / 2;
    schieraPur("pur-valletta", 40, i => [rm + (caso() - .5) * .03, pavimento(k), a0 + (caso() - .5) * .35], "#7b3a8a", "canta");
    const angeli = new THREE.Group();
    for (const s2 of [-1, 1]) {
      const g = aliDi(figurina(.0075, "#4f8a4a", "#f3e3bc"), .0075, "#7cbf5a", .55);
      const spada = new THREE.Mesh(new THREE.BoxGeometry(.0004, .0055, .0008), materiale("#ff7a3a")); spada.position.set(.0018, .0062, .001); spada.rotation.z = -.3; g.add(spada);
      g.position.copy(cil(orlo(k) - .004, pavimento(k) + .012, a0 + s2 * .22)); g.rotation.y = Math.PI / 2 - (a0 + s2 * .22) + Math.PI; angeli.add(g);
    }
    mondo.add(fondi(angeli, "pur-valletta"));
    const serpe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(i * .0022, 0, Math.sin(i * 1.3) * .0012))), 24, .00045, 5), materiale("#2f4a26"));
    mondo.add(serpe);
    animati.push((dt, t) => { const u = (t * .02) % 1, a = a0 + .3 - u * .6; serpe.position.copy(cil(orlo(k) - .006, pavimento(k) + .0005, a)); serpe.rotation.y = -a - Math.PI / 2; serpe.visible = u < .85; });
  }
  // prima cornice: i superbi curvi sotto i massi; sulla ripa, gli intagli di marmo che parlano d'umiltà (Purg., X)
  { const k = iPur("pur-c1");
    schieraPur("pur-c1", 80, () => [fascia(k, .35, .75), pavimento(k), caso() * Math.PI * 2], "#d9d0bd", "curvo", .008);
    sparsi(new THREE.BoxGeometry(.014, .008, .0008), materiale("#fbf7ee", { roughness: .3 }), 14, (o, i) => { const a = i / 14 * Math.PI * 2; o.position.copy(cil(parete(k) + .0006, pavimento(k) + .007, a)); o.rotation.y = Math.PI / 2 - a; }, "pur-c1"); }
  // seconda: gli invidiosi, seduti contro la ripa, coperti di cilicio, l'uno appoggiato all'altro (Purg., XIII)
  { const k = iPur("pur-c2"), a0 = caso() * 6;
    schieraPur("pur-c2", 90, i => [parete(k) + .0035, pavimento(k), a0 + i * .07 + (i % 3) * .015], "#76726b", "seduto"); }
  // terza: gli iracondi che vanno nel fumo, che fa velo agli occhi (Purg., XVI)
  { const k = iPur("pur-c3"); schieraPur("pur-c3", 50, () => [fascia(k, .2, .8), pavimento(k), caso() * Math.PI * 2], "#5e5650", "cammina", .02); }
  // quarta: gli accidiosi, che corrono gridando gli esempi di sollecitudine (Purg., XVIII)
  { const k = iPur("pur-c4"), a0 = caso() * 6;
    schieraPur("pur-c4", 70, i => [fascia(k, .3, .75), pavimento(k), a0 + i * .03 + caso() * .02], "#d6cdb8", "corre", .16); }
  // quinta: gli avari, a terra bocconi, mani e piedi legati (Purg., XIX); Stazio che si alza, liberato
  { const k = iPur("pur-c5");
    schieraPur("pur-c5", 80, () => [fascia(k, .2, .85), pavimento(k), caso() * Math.PI * 2, caso() * Math.PI], "#cbbf9f", "prono");
    schieraPur("pur-c5", 1, () => [(parete(k) + orlo(k)) / 2, pavimento(k), PHI_SPIAGGIA + 4.6], "#7a4e2a", "fiamma"); }
  // sesta: i golosi, scarni, che girano attorno all'albero e tendono le mani ai pomi (Purg., XXII-XXIV)
  { const k = iPur("pur-c6");
    for (const f of [PHI_SPIAGGIA + 1.1, PHI_SPIAGGIA + 3.9]) schieraPur("pur-c6", 9, i => [(parete(k) + orlo(k)) / 2 + Math.cos(i * .7) * .007, pavimento(k), f + Math.sin(i * .7) * .007 / .1 * .1 + (i - 4) * .02], "#b8ad98", "magro");
    schieraPur("pur-c6", 40, () => [fascia(k, .25, .75), pavimento(k), caso() * Math.PI * 2], "#b8ad98", "magro", .02); }
  // settima: i lussuriosi dentro il fuoco, due schiere che si incontrano e si baciano (Purg., XXVI)
  { const k = iPur("pur-c7");
    for (const v of [.06, -.06]) schieraPur("pur-c7", 36, () => [parete(k) + .0028 + caso() * .0016, pavimento(k), caso() * Math.PI * 2], "#f0c8a8", "fiamma", v);
    const bagliore = new THREE.PointLight("#ff8a3a", .002, .08, 1.5); bagliore.position.y = pavimento(k) + .01; mondo.add(bagliore); }
  // gli angeli delle scale: un lume d'oro sopra ciascuno
  { const pts = []; for (let k = kP + 1; k < PUR.length - 1; k++) { const f0 = PHI_SPIAGGIA + (k + 1.5) * .55; pts.push(...cil(parete(k) + .0075, pavimento(k) + .0072, f0 - .014).toArray()); }
    const aure = nuvola(new Float32Array(pts), { colore: "#f5d27a", size: .006, opacita: .9 }); animati.push((dt, t) => { aure.material.opacity = .75 + .2 * Math.sin(t * 1.4); }); }
  // la divina processione nell'Eden (Purg., XXIX-XXX)
  {
    const P = new THREE.Group(), oro = "#d4a446";
    // i sette candelabri, e le sette liste dei colori dell'arco del sole dipinte nell'aria (Purg., XXIX, 43-78)
    ["#c0392b", "#e67e22", "#f1c40f", "#27ae60", "#2e86c1", "#283593", "#8e44ad"].forEach((c, i) => {
      const z = (i - 3) * .0011;
      const cand = new THREE.Mesh(new THREE.CylinderGeometry(.00012, .0002, .0032, 5), materiale(oro)); cand.position.set(.021, .0016, z); P.add(cand);
      const lume = new THREE.Mesh(new THREE.SphereGeometry(.0003, 6, 4), materiale("#fff2c0")); lume.position.set(.021, .0034, z); P.add(lume);
      const lista = new THREE.Mesh(new THREE.BoxGeometry(.044, .00012, .0008), materiale(c)); lista.position.set(-.001, .0062, z); P.add(lista);
    });
    // i ventiquattro seniori, a due a due, coronati di fiordaliso
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const f = figurina(.0024, "#f4f0e6"); f.position.set(.017 - i * .0011, 0, s * .0016); P.add(f); }
    // i quattro animali coronati di verde fronda, pennuti di sei ali
    for (const [x, z] of [[.003, .0035], [.003, -.0035], [-.006, .0035], [-.006, -.0035]]) { const f = aliDi(figurina(.0026, "#6f8f4a"), .0026, "#e9e1c9", .7); f.position.set(x, 0, z); P.add(f); }
    // il carro trionfale su due ruote, tirato dal grifone: d'oro dove è uccello, bianco e vermiglio il resto
    const carro = new THREE.Mesh(new THREE.BoxGeometry(.0042, .0018, .003), materiale(oro)); carro.position.set(-.0015, .0019, 0); P.add(carro);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.0013, .00022, 5, 14), materiale(oro)); r.position.set(-.0015, .0013, s * .0018); P.add(r); }
    const leone = new THREE.Mesh(new THREE.CapsuleGeometry(.0006, .0016, 2, 6), materiale("#efe2da")); leone.rotation.z = Math.PI / 2; leone.position.set(.0022, .0012, 0); P.add(leone);
    const aquila = new THREE.Mesh(new THREE.SphereGeometry(.0006, 6, 5), materiale(oro)); aquila.position.set(.0033, .0022, 0); P.add(aquila);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(.0003, .0035, .0012), materiale(oro)); a.position.set(.0026, .0035, s * .0007); a.rotation.x = s * .25; P.add(a); }
    // Beatrice sul carro: velo candido, manto verde, veste di colore di fiamma viva (Purg., XXX, 31-33)
    const bea = figurina(.0026, "#b8321f", "#f6f2ea"); bea.position.set(-.0015, .0028, 0); P.add(bea);
    const manto = new THREE.Mesh(new THREE.ConeGeometry(.00058, .0017, 7), materiale("#2f7a45")); manto.position.set(-.0015, .0042, -.0002); P.add(manto);
    // dietro: i due vecchi, i quattro umili, il vecchio solo
    for (let i = 0; i < 7; i++) { const f = figurina(.0024, i < 2 ? "#d9d0c0" : "#8f8270"); f.position.set(-.0085 - Math.floor((i + 1) / 2) * .0013, 0, i === 0 ? 0 : (i % 2 ? .0011 : -.0011)); P.add(f); }
    // le tre donne alla ruota destra e le quattro di porpora alla sinistra, che danzano in giro
    const danza = (colori, z) => { const g = new THREE.Group(); g.position.set(-.0015, 0, z); colori.forEach((c, i) => { const f = figurina(.0022, c), a = i / colori.length * Math.PI * 2; f.position.set(Math.cos(a) * .0011, 0, Math.sin(a) * .0011); g.add(f); }); return g; };
    const fE = PHI_SPIAGGIA + 2.4; P.position.copy(cil(.016, yE, fE)); P.rotation.y = -fE - Math.PI / 2;
    const corteo = fondi(P, "pur-eden"); mondo.add(corteo);
    const tre = fondi(danza(["#c0392b", "#2f8a58", "#f6f2ea"], .0042), "pur-eden"), quattro = fondi(danza(["#7b2a6b", "#7b2a6b", "#7b2a6b", "#7b2a6b"], -.0042), "pur-eden");
    corteo.add(tre, quattro);
    animati.push(dt => { tre.rotation.y += dt * .6; quattro.rotation.y -= dt * .5; });
    // Matelda, di là dal Letè, che va cantando e scegliendo fior da fiore (Purg., XXVIII, 40-42)
    const ml = figurina(.0026, "#c45a7a");
    for (let i = 0; i < 8; i++) { const fi = new THREE.Mesh(new THREE.SphereGeometry(.00028, 5, 4), materiale(["#d4af37", "#f6f2ea", "#a3192d"][i % 3])); const a = i * .8; fi.position.set(Math.cos(a) * .0016, .0002, Math.sin(a) * .0016); ml.add(fi); }
    ml.position.copy(cil(.026, yE, PHI_SPIAGGIA - .6 + .16)); mondo.add(fondi(ml, "pur-eden"));
  }
}

/* ---------- I paesaggi del testo: Paradiso ---------- */
function paesaggiParadiso() {
  const yC = l => { const c = CIELI.find(x => x[0] === l); return (c[1] + c[2]) / 2; };
  const lumi = (punti, colore, size, opacita = 1) => {
    const pos = new Float32Array(punti.length * 3); punti.forEach((p, i) => { pos[3 * i] = p.x; pos[3 * i + 1] = p.y; pos[3 * i + 2] = p.z; });
    return nuvola(pos, { colore, size, taglia: false, opacita });      // su fondo chiaro la luce va dipinta, non sommata
  };
  // un segno di luce che si volge sempre verso chi guarda
  // i segni stanno un poco davanti al pianeta, dalla parte di chi guarda, perché il pianeta non li copra
  const segno = (y, figli) => { const g = new THREE.Group(); g.position.y = y; figli.forEach(f => { f.parent?.remove(f); f.position.z += .085; g.add(f); }); mondo.add(g); rivolti.push(g); return g; };
  const cerchio = (r, n, y0 = 0) => Array.from({ length: n }, (_, i) => new THREE.Vector3(Math.cos(i / n * Math.PI * 2) * r, y0 + Math.sin(i / n * Math.PI * 2) * r, 0));
  const additiva = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });

  // il Sole, con le due corone di dodici spiriti che gli girano attorno (Par., X e XII)
  const ySole = yC("par-sole");
  const alone = new THREE.Mesh(new THREE.SphereGeometry(.12, 24, 16), additiva("#f6c545", .22)); alone.position.y = ySole; mondo.add(alone);
  const c1 = lumi(cerchio(.14, 12), "#d99a1e", .04), c2 = lumi(cerchio(.19, 12), "#d99a1e", .04);
  segno(ySole, [c1, c2]);
  animati.push(dt => { c1.rotation.z += dt * .35; c2.rotation.z -= dt * .25; });
  // Marte: la croce di luci, fatta di quadranti in un tondo (Par., XIV)
  const croce = [];
  for (let i = -13; i <= 13; i++) croce.push(new THREE.Vector3(i * .0105, 0, 0), new THREE.Vector3(0, i * .0105, 0));
  segno(yC("par-marte"), [lumi(croce, "#e8b13a", .03), lumi(cerchio(.14, 56), "#c0452e", .018, .6)]);
  // Giove: l'aquila disegnata dalle anime luminose (Par., XVIII–XX)
  const ala = [[0, .45], [-.25, .55], [-.55, .78], [-.95, .86], [-1.12, .62], [-.9, .4], [-.62, .24], [-.32, .12], [0, .1]];
  const tratti = [[[0, .74], [0, -.5]], [[-.2, -.84], [0, -.52], [.2, -.84]], [[0, -.52], [0, -.88]], ala, ala.map(([x, y]) => [-x, y]), [[.03, .8], [.15, .74]]];
  const aquila = cerchio(.01, 10, .8 * .13);
  for (const t of tratti) for (let i = 1; i < t.length; i++) {
    const [x0, y0] = t[i - 1], [x1, y1] = t[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .045);
    for (let k = 0; k < n; k++) aquila.push(new THREE.Vector3((x0 + (x1 - x0) * k / n) * .13, (y0 + (y1 - y0) * k / n) * .13, 0));
  }
  // le anime scrivono DILIGITE IUSTITIAM QUI IUDICATIS TERRAM; poi l'emme dell'ultima parola si fa aquila (Par., XVIII, 70-114)
  {
    const N = 300, parole = ["DILIGITE", "IUSTITIAM", "QUI", "IUDICATIS", "TERRAM", "M"].map(t => puntiDaTesto(t, N, t.length > 1 ? .34 : .15));
    const forma = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const q = aquila[Math.floor(i * aquila.length / N)]; forma[3 * i] = q.x + (caso() - .5) * .005; forma[3 * i + 1] = q.y + (caso() - .5) * .005; }
    const fasi = [...parole, forma], tempi = [3.2, 3.2, 2.4, 3.2, 3.2, 3.6, 9], T = tempi.reduce((a, b) => a + b, 0);
    const pos = Float32Array.from(parole[0]), luci = nuvola(pos, { colore: "#d9a12c", size: .02, taglia: false });
    segno(yC("par-giove"), [luci]);        // davanti al pianeta, verso chi guarda
    animati.push((dt, t) => {
      let u = t % T, k = 0; while (u > tempi[k]) { u -= tempi[k]; k++; }
      const a = fasi[k], b = fasi[(k + 1) % fasi.length], m = smoothstep(u, tempi[k] - 1.1, tempi[k]);
      for (let i = 0; i < N * 3; i++) pos[i] = a[i] + (b[i] - a[i]) * m;
      luci.geometry.attributes.position.needsUpdate = true;
    });
  }
  // Saturno: la scala d'oro che sale oltre la vista, e gli splendori che vi scendono (Par., XXI)
  const yS = yC("par-saturno"), alto = .2, oro = additiva("#d1a03a", .95), scala = new THREE.Group();
  for (const x of [-.022, .022]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.003, alto, .003), oro); s.position.set(x, alto / 2, 0); scala.add(s); }
  for (let i = 1; i < 18; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.044, .0025, .0025), oro); p.position.y = i * alto / 18; scala.add(p); }
  scala.position.y = yS + .06; mondo.add(scala);
  const nS = 40, pS = new Float32Array(nS * 3), hS = Float32Array.from({ length: nS }, () => caso() * alto);
  const splendori = nuvola(pS, { colore: "#f3c34a", size: .03, taglia: false });
  splendori.parent.remove(splendori); scala.add(splendori);
  animati.push(dt => {
    for (let i = 0; i < nS; i++) { hS[i] -= dt * .05; if (hS[i] < 0) hS[i] += alto; pS[3 * i] = (i % 3 - 1) * .02; pS[3 * i + 1] = hS[i]; pS[3 * i + 2] = 0; }
    splendori.geometry.attributes.position.needsUpdate = true;
  });
  // il Primo Mobile: un punto che raggia lume acuto, e nove cerchi di fuoco attorno (Par., XXVIII)
  const pm = [new THREE.Mesh(new THREE.SphereGeometry(.007, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff8e0" }))];
  for (let i = 0; i < 9; i++) {
    const r = .02 + i * .016, c = new THREE.Color("#f2c037").lerp(new THREE.Color("#b8321f"), i / 8);
    pm.push(new THREE.Mesh(new THREE.RingGeometry(r - .0018, r, 72), additiva(c, .9 - i * .05)));
  }
  segno(yC("par-primo-mobile"), pm);
  // l'Empireo: il lume in forma di riviera, con le faville vive (Par., XXX)
  const fiume = new THREE.PlaneGeometry(.5, .045, 60, 1), pf = fiume.attributes.position;
  for (let i = 0; i < pf.count; i++) pf.setY(i, pf.getY(i) + Math.sin(pf.getX(i) * 18) * .01);
  const riviera = new THREE.Mesh(fiume, additiva("#e9b740", .8)); riviera.rotation.x = -Math.PI / 2; riviera.position.y = ROSA_Y - .08; mondo.add(riviera);
  const faville = lumi(Array.from({ length: 160 }, () => new THREE.Vector3((caso() - .5) * .5, ROSA_Y - .08 + caso() * .06, (caso() - .5) * .08)), "#d9921c", .018);
  animati.push((dt, t) => { faville.material.opacity = .75 + .15 * Math.sin(t * .9); });
  // la Luna: i volti delle anime, deboli come postille in un vetro (Par., III, 10-18)
  segno(yC("par-luna"), [lumi(Array.from({ length: 22 }, () => { const a = caso() * Math.PI * 2, r = .075 + caso() * .05; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * .8, 0); }), "#b9ae96", .035, .55)]);
  // Mercurio: più di mille splendori che si traggono verso i poeti (Par., V, 100-105)
  {
    const n = 90, pos = new Float32Array(n * 3), r = Float32Array.from({ length: n }, () => .05 + caso() * .12), a = Float32Array.from({ length: n }, () => caso() * Math.PI * 2);
    const sp = nuvola(pos, { colore: "#d9a43a", size: .02, taglia: false }); segno(yC("par-mercurio"), [sp]);
    animati.push(dt => {
      for (let i = 0; i < n; i++) { r[i] -= dt * .02; if (r[i] < .045) r[i] = .17; pos[3 * i] = Math.cos(a[i]) * r[i]; pos[3 * i + 1] = Math.sin(a[i]) * r[i]; pos[3 * i + 2] = 0; }
      sp.geometry.attributes.position.needsUpdate = true;
    });
  }
  // Venere: le luci che girano, chi più chi meno veloce, come faville nella fiamma (Par., VIII, 16-21)
  {
    const anelli = [[.075, 10, 1.4], [.105, 14, -1], [.135, 18, .7]].map(([r, n, v]) => { const l = lumi(cerchio(r, n), "#e0a64a", .022); l.userData.v = v; return l; });
    segno(yC("par-venere"), anelli); animati.push(dt => anelli.forEach(l => { l.rotation.z += dt * l.userData.v; }));
  }
  // Marte: di corno in corno, e tra la cima e il basso, si movevan lumi (Par., XIV, 109-111)
  {
    const n = 10, pos = new Float32Array(n * 3), m = nuvola(pos, { colore: "#fff0c0", size: .04, taglia: false }); segno(yC("par-marte"), [m]);
    animati.push((dt, t) => { for (let i = 0; i < n; i++) { const s = Math.sin(t * (.5 + i * .07) + i * 1.7) * .136; pos[3 * i] = i % 2 ? s : 0; pos[3 * i + 1] = i % 2 ? 0 : s; pos[3 * i + 2] = .001; } m.geometry.attributes.position.needsUpdate = true; });
  }
  // le stelle fisse: il trionfo di Cristo, un sole che accende migliaia di lucerne; la corona che gira attorno a Maria (Par., XXIII)
  {
    const sole = new THREE.Mesh(new THREE.SphereGeometry(.026, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff1c4" })); sole.position.y = .07;
    const schiere = lumi(Array.from({ length: 70 }, () => { const a = Math.PI * (1.08 + caso() * .84), r = .08 + caso() * .1; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * .7 - .02, 0); }), "#e0b34a", .02);
    const corona = lumi(cerchio(.035, 14), "#c9862a", .018); corona.position.set(.13, .1, 0);
    const maria = new THREE.Mesh(new THREE.SphereGeometry(.011, 12, 8), new THREE.MeshBasicMaterial({ color: "#9db8e0" })); maria.position.set(.13, .1, 0);
    segno(yC("par-stelle"), [sole, schiere, corona, maria]);
    animati.push(dt => { corona.rotation.z += dt * .8; });
  }
  // l'Empireo: gli angeli, come schiera d'api, scendono nel fiore e risalgono là dove il loro amor soggiorna (Par., XXXI, 7-12)
  {
    const n = 90, pos = new Float32Array(n * 3), da = [], fase = Float32Array.from({ length: n }, () => caso() * Math.PI * 2), vel = Float32Array.from({ length: n }, () => .35 + caso() * .3);
    for (let i = 0; i < n; i++) { const k = Math.floor(caso() * 6), a = caso() * Math.PI * 2, r = .05 + k * .032; da.push([Math.cos(a) * r, ROSA_Y + k * .025 + .01, Math.sin(a) * r]); }
    const api = nuvola(pos, { colore: "#e2a83a", size: .016, taglia: false }), cima = ROSA_Y + .02;
    animati.push((dt, t) => {
      for (let i = 0; i < n; i++) { const s = .5 - .5 * Math.cos(t * vel[i] + fase[i]), [x, y, z] = da[i]; pos[3 * i] = x * (1 - s); pos[3 * i + 1] = y + (cima - y) * s + Math.sin(Math.PI * s) * .05; pos[3 * i + 2] = z * (1 - s); }
      api.geometry.attributes.position.needsUpdate = true;
    });
  }
}

/* ---------- Personaggi e storie dei luoghi ---------- */
// una figurina in piedi alta h, con la veste a campana e la testa; l'alto è +y
function figurina(h, veste, capo = "#e3d6c2", extra = {}) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.ConeGeometry(h * .2, h * .78, 7), materiale(veste, { flatShading: true, ...extra })); c.position.y = h * .39;
  const t = new THREE.Mesh(new THREE.SphereGeometry(h * .11, 8, 6), materiale(capo, extra)); t.position.y = h * .86;
  g.add(c, t); return g;
}
function aliDi(g, h, colore, apertura = .5) {
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(h * .04, h * .6, h * .32), materiale(colore, { flatShading: true }));
    a.position.set(s * h * .17, h * .74, -h * .06); a.rotation.z = -s * apertura; g.add(a);
  }
  return g;
}
/* Tante parti, un solo oggetto: i pezzi di un gruppo si fondono in una sola geometria colorata.
   Così cento personaggi costano alla scheda grafica come uno solo. */
function fondi(g, luogo, extra = {}) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), m = new THREE.Matrix4(), parti = [];
  let tot = 0;
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    m.multiplyMatrices(inv, o.matrixWorld); geo.applyMatrix4(m);
    parti.push([geo, o.material.color || new THREE.Color("#ffffff")]); tot += geo.attributes.position.count;
  });
  const pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), col = new Float32Array(tot * 3);
  let k = 0;
  for (const [geo, c] of parti) {
    pos.set(geo.attributes.position.array, 3 * k); nor.set(geo.attributes.normal.array, 3 * k);
    for (let i = 0; i < geo.attributes.position.count; i++) { col[3 * (k + i)] = c.r; col[3 * (k + i) + 1] = c.g; col[3 * (k + i) + 2] = c.b; }
    k += geo.attributes.position.count; geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(out, materiale("#ffffff", { vertexColors: true, flatShading: true, ...extra }));
  mesh.position.copy(g.position); mesh.quaternion.copy(g.quaternion); mesh.scale.copy(g.scale);
  if (luogo) { mesh.userData = { luogo, solido: true, taglia: true }; sceglibili.push(mesh); }
  return mesh;
}
// un personaggio posato sul ripiano, dritto rispetto al centro della Terra
function inPiedi(g, p, luogo, giro = 0) { const m = fondi(g, luogo); eretto(m, p, giro); PADRE.add(m); return m; }
// un gruppo di personaggi che si muove insieme attorno all'asse (una schiera, una corsa)
function schiera(costruisci, luogo) { const c = new THREE.Group(); costruisci(c); const m = fondi(c, luogo); PADRE.add(m); return m; }

/* Le lettere che le anime scrivono nel cielo di Giove: punti presi da una parola disegnata */
function puntiDaTesto(testo, n, largo) {
  const W = 640, H = 160, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"); let fs = 120;
  const font = () => { x.font = `bold ${fs}px Georgia, "Times New Roman", serif`; };
  font(); const w = x.measureText(testo).width; if (w > W - 40) { fs = Math.floor(fs * (W - 40) / w); font(); }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(testo, W / 2, H / 2 + 4);
  const d = x.getImageData(0, 0, W, H).data, pts = [];
  for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) if (d[(j * W + i) * 4 + 3] > 140) pts.push(i, j);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let k = 0; k < pts.length; k += 2) { x0 = Math.min(x0, pts[k]); x1 = Math.max(x1, pts[k]); y0 = Math.min(y0, pts[k + 1]); y1 = Math.max(y1, pts[k + 1]); }
  const sc = largo / Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, m = pts.length / 2, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = Math.floor(i * m / n); out[3 * i] = (pts[2 * k] - cx) * sc; out[3 * i + 1] = -(pts[2 * k + 1] - cy) * sc; }
  return out;
}

/* Un'anima del Purgatorio in posa, alta h (l'alto è +y, il davanti +z) */
function penitente(h, colore, posa, i = 0) {
  const g = new THREE.Group(), corpo = new THREE.Group(); g.add(corpo);
  const m = materiale(colore), pelle = materiale("#e6d3bb");
  const veste = new THREE.Mesh(new THREE.ConeGeometry(h * .19, h * .68, 7), m); veste.position.y = h * .34; corpo.add(veste);
  const capo = new THREE.Mesh(new THREE.SphereGeometry(h * .105, 8, 6), pelle); capo.position.y = h * .79; corpo.add(capo);
  const braccia = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * h * .12, h * .62, 0); const a = new THREE.Mesh(new THREE.BoxGeometry(h * .055, h * .34, h * .055), m); a.position.y = -h * .16; b.add(a); corpo.add(b); return b; });
  if (posa === "curvo") {          // piegato sotto il sasso, «chi più e chi meno»
    corpo.rotation.x = .85 + (i % 3) * .15;
    const sasso = new THREE.Mesh(new THREE.IcosahedronGeometry(h * (.26 + (i % 4) * .04), 0), materiale("#d9d2c2")); sasso.position.set(0, h * .62, -h * .2); corpo.add(sasso);
    braccia.forEach(b => { b.rotation.x = -2.6; });
  } else if (posa === "seduto") {   // seduto, le ginocchia al petto
    corpo.scale.y = .62; corpo.rotation.x = -.18; braccia.forEach(b => { b.rotation.x = -1.1; b.rotation.z = 0; });
  } else if (posa === "corre") {    // di corsa, chino in avanti
    corpo.rotation.x = .45; braccia[0].rotation.x = .9; braccia[1].rotation.x = -.9;
  } else if (posa === "prono") {    // bocconi, la faccia a terra
    corpo.rotation.x = Math.PI / 2; g.position.y = 0; corpo.position.y = h * .12;
    braccia.forEach(b => { b.rotation.x = -.2; });
  } else if (posa === "magro") {    // scarno, le mani tese verso i pomi
    corpo.scale.set(.55, 1, .55); braccia.forEach(b => { b.rotation.x = -2.7; });
  } else if (posa === "canta" || posa === "fiamma") {
    braccia.forEach((b, k) => { b.rotation.x = posa === "canta" ? -1.2 : -2.9; b.rotation.z = (k ? -1 : 1) * (posa === "canta" ? .5 : .15); });
  } else if (posa === "gregge") {   // timidi, il capo basso
    corpo.rotation.x = .3; corpo.scale.setScalar(.92);
  }
  return g;
}

/* Inferno: custodi, demoni, schiere (Inf., V–XXIII) */
function personaggiInferno() {
  // Minosse all'entrata del secondo cerchio: giudica, e si cinge con la coda tante volte quanti gradi vuol che giù sia messa (Inf., V, 4-12)
  {
    const az = azimutPianta("inf-c2") - .32, h = .016, g = new THREE.Group(), scuro = materiale("#4a372c");
    const corpo = new THREE.Mesh(new THREE.CylinderGeometry(h * .16, h * .24, h * .62, 8), scuro); corpo.position.y = h * .45; g.add(corpo);
    const capo = new THREE.Mesh(new THREE.SphereGeometry(h * .12, 10, 8), scuro); capo.position.y = h * .86; g.add(capo);
    const corona = new THREE.Mesh(new THREE.TorusGeometry(h * .1, h * .025, 5, 12), materiale("#c9a24a")); corona.position.y = h * .96; corona.rotation.x = Math.PI / 2; g.add(corona);
    const giri = Array.from({ length: 80 }, (_, i) => { const a = i * .42, r = h * (.27 + .02 * Math.sin(i)); return new THREE.Vector3(Math.cos(a) * r, h * .78 - i * h * .0092, Math.sin(a) * r); });
    giri.push(new THREE.Vector3(h * .5, h * .02, h * .1), new THREE.Vector3(h * .9, h * .01, -h * .2));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(giri), 160, h * .035, 5), materiale("#3d4a2b")));
    inPiedi(g, sfera(.81 + .0004, 51.3, az), "inf-c2", .4);
    folla(28, () => sfera(.81 + .0002, 50.4 + (caso() - .5) * 1.2, az + .035 + caso() * .06));
  }
  // Cerbero, fiera crudele e diversa, con tre gole caninamente latra (Inf., VI, 13-18)
  {
    const g = new THREE.Group(), h = .006, pelo = materiale("#2a201b"), rosso = materiale("#c0301c");
    const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(h * .45, h * 1.4, 4, 8), pelo); corpo.rotation.x = Math.PI / 2; corpo.position.y = h * 1.1; g.add(corpo);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const z2 = new THREE.Mesh(new THREE.CylinderGeometry(h * .12, h * .1, h * .9, 5), pelo); z2.position.set(x * h * .3, h * .45, z * h * .7); g.add(z2); }
    for (const k of [-1, 0, 1]) {
      const collo = new THREE.Group(); collo.position.set(k * h * .32, h * 1.3, h * .85); collo.rotation.set(.55, k * .55, 0); g.add(collo);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(h * .14, h * .18, h * .7, 6), pelo); c.position.y = h * .3; collo.add(c);
      const t = new THREE.Mesh(new THREE.SphereGeometry(h * .26, 8, 6), pelo); t.position.y = h * .72; t.scale.set(1, .85, 1.3); collo.add(t);
      const muso = new THREE.Mesh(new THREE.ConeGeometry(h * .14, h * .4, 5), pelo); muso.position.set(0, h * .7, h * .32); muso.rotation.x = Math.PI / 2; collo.add(muso);
      for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(h * .06, 5, 4), rosso); o.position.set(s * h * .1, h * .82, h * .2); collo.add(o); }
    }
    inPiedi(g, sfera(.78 + .0004, 47.6, azimutPianta("inf-c3") + .05), "inf-c3", 1);
  }
  // Pluto, il gran nemico, con la voce chioccia e l'enfiata labbia (Inf., VI, 115 – VII, 1-15)
  {
    const h = .015, g = new THREE.Group(), m = materiale("#57402f");
    const ventre = new THREE.Mesh(new THREE.SphereGeometry(h * .3, 10, 8), m); ventre.position.y = h * .42; ventre.scale.set(1.1, 1.25, 1); g.add(ventre);
    for (const s of [-1, 1]) { const gb = new THREE.Mesh(new THREE.CylinderGeometry(h * .07, h * .06, h * .3, 5), m); gb.position.set(s * h * .12, h * .12, 0); g.add(gb); }
    const capo = new THREE.Mesh(new THREE.SphereGeometry(h * .14, 8, 6), m); capo.position.y = h * .86; g.add(capo);
    const muso = new THREE.Mesh(new THREE.ConeGeometry(h * .07, h * .22, 5), m); muso.position.set(0, h * .84, h * .15); muso.rotation.x = Math.PI / 2; g.add(muso);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(h * .05, h * .04, h * .4, 5), m); b.position.set(s * h * .32, h * .55, 0); b.rotation.z = s * .5; g.add(b); }
    inPiedi(g, sfera(.745 + .0004, 45.6, azimutPianta("inf-c4") + .04), "inf-c4", .5);
  }
  // Flegiàs al remo; nella palude gli iracondi, fangosi, e gli accidiosi sotto l'acqua (Inf., VII-VIII)
  {
    const az = azimutPianta("inf-c5");
    inPiedi(figurina(.007, "#4a2a1e", "#cdb79c"), sfera(.70 + .0033, 41.6, az), "inf-c5", 1.2);
    sparsi(new THREE.SphereGeometry(1, 6, 5), materiale("#3e3527", { flatShading: true }), 170, o => { const p = sfera(.70 + .0023, 40.2 + caso() * 2.6, caso() * Math.PI * 2); eretto(o, p); o.scale.setScalar(.00055 + caso() * .00025); }, "inf-c5");
  }
  // le tre Furie infernali, di sangue tinte, cinte d'idre verdissime, sulla torre rovente (Inf., IX, 37-42)
  {
    const tf = 40 * STRINGI * RAD, hd = .70 * Math.sin(tf), yf = -.70 * Math.cos(tf), azD = azimutPianta("inf-dite");
    let a = 0, best = 9;
    for (let i = 0; i < 9; i++) { const ai = i / 9 * Math.PI * 2 + .2, d = Math.abs(angolo(ai, azD)); if (d < best) { best = d; a = ai; } }
    const cima = new THREE.Vector3(Math.cos(a) * hd, yf - .0425, Math.sin(a) * hd), giu = new THREE.Vector3(0, -1, 0);
    schiera(c => [-1, 0, 1].forEach(k => {
      const f = figurina(.0075, "#7d1d14", "#c9a48a");
      const idre = new THREE.Mesh(new THREE.TorusGeometry(.0011, .0004, 4, 10), materiale("#3f7a3a")); idre.position.y = .0068; idre.rotation.x = Math.PI / 2; f.add(idre);
      f.position.copy(cima).add(new THREE.Vector3(-Math.sin(a) * k * .0045, 0, Math.cos(a) * k * .0045));
      f.quaternion.setFromUnitVectors(SU, giu); c.add(f);
    }), "inf-dite");
  }
  // il Minotauro, l'infamia di Creti, in cima alla ruina (Inf., XII, 11-25)
  {
    const h = .011, g = figurina(h, "#3d2b20", "#3d2b20"), m = materiale("#d8ccb0");
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(h * .03, h * .2, 5), m); c.position.set(s * h * .1, h * .98, 0); c.rotation.z = -s * .9; g.add(c); }
    inPiedi(g, sfera(.65 + .0006, 36.4, azimutPianta("inf-c7-g1") + .03), "inf-c7-g1");
  }
  // i Centauri che corrono a mille a mille, armati di saette, intorno al fosso del sangue (Inf., XII, 55-75)
  {
    const cav = materiale("#6a4c34"), pelle = materiale("#b8977a"), legno = materiale("#3a2516");
    const centauro = () => {
      const g = new THREE.Group(), L = .0075;
      const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(L * .17, L * .45, 3, 7), cav); corpo.rotation.x = Math.PI / 2; corpo.position.y = L * .5; g.add(corpo);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const z2 = new THREE.Mesh(new THREE.CylinderGeometry(L * .04, L * .03, L * .42, 4), cav); z2.position.set(x * L * .09, L * .21, z * L * .25); z2.rotation.x = z * .25; g.add(z2); }
      const busto = new THREE.Mesh(new THREE.CylinderGeometry(L * .08, L * .11, L * .4, 6), pelle); busto.position.set(0, L * .82, L * .32); g.add(busto);
      const capo = new THREE.Mesh(new THREE.SphereGeometry(L * .08, 6, 5), pelle); capo.position.set(0, L * 1.1, L * .34); g.add(capo);
      const arco = new THREE.Mesh(new THREE.TorusGeometry(L * .22, L * .015, 4, 12, Math.PI), legno); arco.position.set(L * .14, L * .85, L * .42); arco.rotation.y = Math.PI / 2; g.add(arco);
      return g;
    };
    const corsa = schiera(c => {
      for (let i = 0; i < 10; i++) {
        const phi = i / 10 * Math.PI * 2 + caso() * .3, p = sfera(.57 + .0009, 35.4 - caso() * .6, phi), k = centauro();
        orienta(k, p, new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi))); c.add(k);
      }
    }, "inf-c7-g1");
    animati.push(dt => { corsa.rotation.y += dt * .025; });
  }
  // le brutte Arpie sugli alberi dei suicidi: ali late, colli e visi umani (Inf., XIII, 10-15)
  schiera(c => {
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group(), h = .004;
      const corpo = new THREE.Mesh(new THREE.SphereGeometry(h * .32, 7, 5), materiale("#2b2420")); corpo.position.y = h * .35; corpo.scale.set(1, 1.2, .9); g.add(corpo);
      const capo = new THREE.Mesh(new THREE.SphereGeometry(h * .16, 6, 5), materiale("#d9c6a8")); capo.position.y = h * .78; g.add(capo);
      aliDi(g, h, "#231c19", .9);
      eretto(g, sfera(.545 + .0115 + caso() * .004, 29.4 + caso() * 2.4, caso() * Math.PI * 2), caso() * 6); c.add(g);
    }
  }, "inf-c7-g2");
  // Gerione, sozza imagine di froda, che nuota lenta lenta, rota e discende con i due poeti in groppa (Inf., XVII)
  {
    const g = new THREE.Group(), L = .03;
    const tinte = ["#8a5a2a", "#d6b37a", "#3a2a1a", "#a8743a"].map(c => materiale(c));
    const capo = new THREE.Mesh(new THREE.SphereGeometry(L * .07, 10, 8), materiale("#e6d6bb")); capo.position.set(0, L * .03, L * .5); g.add(capo);
    for (let i = 0; i < 16; i++) {
      const u = i / 15, seg = new THREE.Mesh(new THREE.SphereGeometry(L * (.085 - .06 * u), 8, 6), tinte[i % 4]);
      seg.position.set(0, L * .02 * Math.sin(u * 3) + (u > .75 ? (u - .75) * L * .9 : 0), L * (.4 - u * .95)); seg.scale.set(1.15, .8, 1.3); g.add(seg);
    }
    for (const s of [-1, 1]) {
      const zampa = new THREE.Mesh(new THREE.CapsuleGeometry(L * .018, L * .12, 2, 5), materiale("#6b5440")); zampa.position.set(s * L * .07, -L * .04, L * .34); zampa.rotation.x = .9; g.add(zampa);
      const forca = new THREE.Mesh(new THREE.ConeGeometry(L * .012, L * .06, 4), materiale("#2a1d12")); forca.position.set(s * L * .015, L * .23, -L * .58); forca.rotation.x = -.6; g.add(forca);
    }
    const d = figurina(.0035, "#a3261b", "#e2cdb2"), v = figurina(.0037, "#5b5140", "#e2cdb2");
    d.position.set(-L * .02, L * .07, L * .2); v.position.set(L * .02, L * .07, L * .28); g.add(d, v);
    const gerione = fondi(g, "inf-burrato"); mondo.add(gerione);
    const azG = azimutPianta("inf-burrato"), avanti = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
    const dove = (u, out) => { const rho = .5 - .175 * u, t = (20.5 + 1.5 * u) * STRINGI * RAD, phi = azG + u * Math.PI * 3; return out.set(rho * Math.sin(t) * Math.cos(phi), -rho * Math.cos(t), rho * Math.sin(t) * Math.sin(phi)); };
    animati.push((dt, t) => {
      const u = (t % 40) / 40; gerione.visible = u < .97;
      dove(u, p); dove(Math.min(1, u + .004), q); avanti.copy(q).sub(p); orienta(gerione, p, avanti);
    });
  }
  // Malebolge. Prima bolgia: ruffiani e seduttori in due schiere opposte, sferzati dai demoni cornuti (Inf., XVIII, 25-39)
  {
    const f = fossoDati(0);
    for (const [corsia, v] of [[.38, 1], [.62, -1]]) {
      const g = new THREE.Group(); mondo.add(g); PADRE = g;
      sparsi(CORPO_ANIMA(), PALLIDA(), 70, o => { const p = sfera(f.rm + .0016, f.to - corsia * f.d, caso() * Math.PI * 2); orienta(o, p, SU); }, "inf-b1");
      PADRE = mondo; animati.push(dt => { g.rotation.y += dt * .02 * v; });
    }
  }
  // terza bolgia: i simoniaci capovolti nei fori, con le piante dei piedi accese (Inf., XIX, 22-30)
  {
    const f = fossoDati(2), n = 120, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = sfera(f.rm + .0018, f.to - (.32 + caso() * .36) * f.d, caso() * Math.PI * 2); pos[3 * i] = v.x; pos[3 * i + 1] = v.y; pos[3 * i + 2] = v.z; }
    const piedi = nuvola(pos, { colore: "#ff8a3a", size: .003, additivo: true });
    animati.push((dt, t) => { piedi.material.opacity = .75 + .2 * Math.sin(t * 2.3); });
  }
  // quarta bolgia: gli indovini, che vanno lenti col volto torto verso le reni (Inf., XX, 7-15)
  {
    const f = fossoDati(3), g = new THREE.Group(); mondo.add(g); PADRE = g;
    sparsi(CORPO_ANIMA(), materiale("#d9cfbd", { flatShading: true }), 60, o => { const p = sfera(f.rm + .0016, f.to - .5 * f.d, caso() * Math.PI * 2); orienta(o, p, SU); }, "inf-b4");
    PADRE = mondo; animati.push(dt => { g.rotation.y -= dt * .008; });
  }
  // quinta bolgia: i Malebranche neri, con gli uncini, sulla ripa e a volo sulla pece (Inf., XXI-XXII)
  {
    const f = fossoDati(4), nero = "#1b1513";
    const diavolo = () => {
      const g = aliDi(figurina(.0055, nero, nero), .0055, "#241c19", .8);
      const unc = new THREE.Mesh(new THREE.CylinderGeometry(.00012, .00012, .007, 4), materiale("#3a3633")); unc.position.set(.0016, .004, 0); unc.rotation.z = .3; g.add(unc);
      return g;
    };
    schiera(c => { for (let i = 0; i < 10; i++) { const g = diavolo(); eretto(g, sfera(f.ro + .0012, f.to + .05, caso() * Math.PI * 2), caso() * 6); c.add(g); } }, "inf-b5");
    for (let i = 0; i < 5; i++) {
      const m = inPiedi(diavolo(), sfera(f.rm + .009, f.to - .5 * f.d, caso() * Math.PI * 2), "inf-b5", caso() * 6);
      const base = m.position.clone(), su = verso(base);
      animati.push((dt, t) => { m.position.copy(base).addScaledVector(su, .002 * Math.sin(t * 1.3 + i)); });
    }
  }
  // sesta bolgia: gli ipocriti, sotto le cappe dorate di fuori e dentro tutte piombo, che vanno lenti (Inf., XXIII, 58-67)
  {
    const f = fossoDati(5), g = new THREE.Group(); mondo.add(g); PADRE = g;
    sparsi(new THREE.ConeGeometry(.0011, .0034, 6), materiale("#c9a23a", { metalness: .6, roughness: .35, flatShading: true }), 90, o => { eretto(o, sfera(f.rm + .0017, f.to - (.4 + caso() * .2) * f.d, caso() * Math.PI * 2)); }, "inf-b6");
    PADRE = mondo; animati.push(dt => { g.rotation.y += dt * .006; });
  }
  // settima bolgia: i ladri tra la terribile stipa di serpenti (Inf., XXIV, 82-93)
  {
    const f = fossoDati(6);
    sparsi(new THREE.TorusGeometry(.0011, .00022, 4, 10, Math.PI * 1.4), materiale("#4d6b2e", { flatShading: true }), 90, o => { eretto(o, sfera(f.rm + .0012, f.to - (.3 + caso() * .4) * f.d, caso() * Math.PI * 2), caso() * 6); o.rotateX(Math.PI / 2 + (caso() - .5)); }, "inf-b7");
  }
}

/* ---------- L'emisfero delle terre e quello delle acque ---------- */
/* Una mappa volutamente vaga delle terre conosciute, centrata su Gerusalemme come nei mappamondi medievali:
   l'Europa, l'Africa del nord e l'Asia fino al Gange, con il Mediterraneo in mezzo. Oltre i 90° da Gerusalemme
   comincia l'emisfero delle acque, dove sta solo l'isola del Purgatorio. Le macchie sono ellissi
   [est, nord, semiasse est, semiasse nord, rotazione] in gradi rispetto a Gerusalemme, con la costa mossa dal rumore. */
const TERRE = [
  [-39, 8, 6, 4.5], [-33, 15, 7.5, 5], [-20, 20, 12, 6], [-37, 23, 3, 4.5], [-16, 31, 7, 8, 20], [-22, 10, 2.6, 6.5, -35],
  [-12, 10, 5, 5], [-3, 7, 8, 3.2], [6, 22, 26, 10], [5, 0, 12, 6], [10, -9, 8, 9.5], [26, 6, 17, 10], [44, -9, 8, 11],
  [58, 16, 26, 20], [-25, -6, 28, 9.5], [-5, -13, 9, 12], [-22, -22, 26, 10]
];
const MARI = [
  [-30, 6, 8, 3], [-18, 3, 6.5, 3.5], [-6, 2, 6, 2.6], [-19, 11, 1.5, 4.5, -35], [-10, 6, 2.5, 3], [0, 11, 6, 2.6],
  [15, 10, 2.5, 5], [4, -10, 1.6, 9.5, 25], [17, -5, 2, 5.5, -40], [-15, 26, 3, 5.5], [-30, 21, 4, 3]
];
let MAPPA = { giro: 0, scala: 1.49 };      // impostati in costruisci: l'Italia cade sotto la selva oscura
function ecumene(v) {
  const a = Math.acos(clamp(-v.y, -1, 1)) / RAD;
  if (a > 88) return 0;
  const b = Math.atan2(v.x, -v.z) + MAPPA.giro, r = a / MAPPA.scala;
  const n = fbm(v.x * 7 + 3, v.y * 7, v.z * 7, 3) - .5, m = fbm(v.x * 7, v.y * 7 + 5, v.z * 7, 3) - .5;
  const X = r * Math.sin(b) + n * 5, Y = r * Math.cos(b) + m * 5;
  const dentro = ([cx, cy, rx, ry, g = 0]) => {
    const c = Math.cos(g * RAD), s = Math.sin(g * RAD), dx = X - cx, dy = Y - cy;
    return 1 - Math.hypot((dx * c + dy * s) / rx, (-dx * s + dy * c) / ry);
  };
  let L = -1, S = -1;
  for (const e of TERRE) L = Math.max(L, dentro(e));
  for (const e of MARI) S = Math.max(S, dentro(e));
  // la selva oscura e il colle stanno su terra ferma, non in mezzo al mare
  const selva = MAPPA.selva ? 1 - (Math.acos(clamp(v.dot(MAPPA.selva), -1, 1)) / RAD + n * 6) / 12.5 : -1;
  return smoothstep(Math.max(L - Math.max(0, S) * 1.6, selva), -.04, .06) * (1 - smoothstep(a, 78, 88));
}
function mappamondo(g) {
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), v = new THREE.Vector3();
  const verde = new THREE.Color(C.terra), ocra = new THREE.Color("#c4ae76"), interno = new THREE.Color("#93b6b8"), oceano = new THREE.Color("#4f8390");
  const c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const terra = ecumene(v);
    c.copy(interno).lerp(oceano, smoothstep(v.y, -.3, .02));          // il mare si fa profondo verso l'emisfero delle acque
    t.copy(verde).lerp(ocra, clamp(fbm(v.x * 9, v.y * 9 + 2, v.z * 9, 3) * 1.8 - .6, 0, 1));
    c.lerp(t, terra);
    col[3 * i] = c.r; col[3 * i + 1] = c.g; col[3 * i + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/* ---------- Le anime che arrivano: Caronte sull'Acheronte, l'angelo nocchiero al Purgatorio ---------- */
const _n = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _m4 = new THREE.Matrix4();
// mette un oggetto in p, dritto rispetto al centro della Terra, con la prua (asse z) verso "avanti"
function orienta(o, p, avanti) {
  _n.copy(p).normalize(); _f.copy(avanti).addScaledVector(_n, -avanti.dot(_n)).normalize(); _r.crossVectors(_n, _f);
  _m4.makeBasis(_r, _n, _f); o.quaternion.setFromRotationMatrix(_m4); o.position.copy(p);
}
const PALLIDA = () => materiale("#efe9dc", { flatShading: true });
const CORPO_ANIMA = () => new THREE.CapsuleGeometry(.00055, .0022, 2, 6);
function barcaConAnime({ lungo, largo, colore, anime }) {
  const g = new THREE.Group();
  const scafo = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), materiale(colore, { flatShading: true }));
  scafo.scale.set(largo, largo * .9, lungo); g.add(scafo);
  const m = PALLIDA(), corpo = CORPO_ANIMA();
  for (let i = 0; i < anime; i++) {
    const a = new THREE.Mesh(corpo, m);
    a.position.set((i % 2 - .5) * largo * .8, .0016, -lungo * .45 + i * lungo * 1.05 / anime); g.add(a);
  }
  PADRE.add(g); return g;
}
// una folla di anime in piedi attorno a un punto
function folla(n, dove) {
  sparsi(CORPO_ANIMA(), PALLIDA(), n, o => { const p = dove(); orienta(o, p.addScaledVector(verso(p), .0016), SU); });
}
function caronte() {
  // «e poi, a la riva d'un gran fiume»: la folla sulla riva, la barca che va e viene (Inf., III)
  const az = azimutPianta("inf-acheronte");
  folla(90, () => sfera(.95 + .0002, 58.3 + caso() * 1.3, az + (caso() - .5) * .22));
  const b = barcaConAnime({ lungo: .0068, largo: .0026, colore: "#3a291c", anime: 6 });
  const scuro = materiale("#2b2420", { flatShading: true });
  const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(.0008, .003, 2, 6), scuro); corpo.position.set(0, .0026, -.0058);
  const testa = new THREE.Mesh(new THREE.SphereGeometry(.0008, 8, 6), materiale("#ece8e0")); testa.position.set(0, .0049, -.0058);  // la barba bianca
  const remo = new THREE.Mesh(new THREE.CylinderGeometry(.00018, .00018, .009, 4), materiale("#6b4a2b")); remo.position.set(.0012, .002, -.004); remo.rotation.x = .6;
  b.add(corpo, testa, remo);
  const avanti = new THREE.Vector3();
  animati.push((dt, t) => {
    const c = (t % 16) / 16, u = c < .1 ? 0 : c < .45 ? dolce((c - .1) / .35) : c < .6 ? 1 : c < .95 ? 1 - dolce((c - .6) / .35) : 0;
    const va = c < .5, tt = 57.75 - 1.5 * u, p = sfera(.935 + .0024, tt, az);
    avanti.copy(sfera(.935 + .0024, tt + (va ? -.4 : .4), az)).sub(p);
    orienta(b, p, avanti);
  });
}
function nocchiero() {
  // «un vasello snelletto e leggero», con più di cento spiriti; l'angelo a poppa, le ali dritte verso il cielo (Purg., II)
  const phi = PHI_SPIAGGIA - .25, suMare = r => new THREE.Vector3(r * Math.cos(phi), Math.sqrt(1 - r * r) * 1.0007 + .001, r * Math.sin(phi));
  folla(50, () => { const r = .452 + caso() * .016, f = phi + (caso() - .5) * .06; return new THREE.Vector3(r * Math.cos(f), Math.sqrt(1 - r * r) + .0045, r * Math.sin(f)); });
  const b = barcaConAnime({ lungo: .012, largo: .0032, colore: "#d9c9a3", anime: 12 });
  const bianca = materiale("#fffdf6", { flatShading: true });
  const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(.0009, .0032, 2, 6), bianca); corpo.position.set(0, .0028, -.0105);
  const testa = new THREE.Mesh(new THREE.SphereGeometry(.0008, 8, 6), materiale("#f0d58a")); testa.position.set(0, .0053, -.0105);
  b.add(corpo, testa);
  for (const s of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.BoxGeometry(.0003, .0065, .0024), bianca);
    ala.position.set(s * .0013, .0062, -.0112); ala.rotation.z = -s * .3; b.add(ala);
  }
  const avanti = new THREE.Vector3(), r0 = .66, r1 = .477;
  animati.push((dt, t) => {
    const c = (t % 24) / 24;
    b.visible = c < .9;
    if (!b.visible) return;
    const u = c < .38 ? dolce(c / .38) : c < .55 ? 1 : 1 - dolce((c - .55) / .35), r = r0 + (r1 - r0) * u, p = suMare(r);
    avanti.copy(suMare(r + (c < .55 ? -.01 : .01))).sub(p);
    orienta(b, p, avanti);
  });
}

/* ---------- I nomi dei luoghi, per orientarsi durante una spiegazione ---------- */
const ETICHETTE = [], _e = new THREE.Vector3(), _cam = new THREE.Vector3();
let mostraNomi = true, W = 1, H = 1;
function etichetta(testo, dove, tipo, opz = {}) {
  const el = document.createElement(opz.clic ? "button" : "div");
  el.className = "tre-etichetta " + tipo + (opz.classe ? " " + opz.classe : ""); el.textContent = testo; el.hidden = true;
  if (opz.clic) { el.type = "button"; el.addEventListener("click", opz.clic); }
  $("#tre .tre-etichette").append(el);
  ETICHETTE.push({ el, dove, tipo, quando: opz.quando, sempre: opz.sempre, sposta: opz.sposta || "translate(-50%, -50%)", ultimo: "" });
}
function nomi() {
  const lontano = () => taglio.centro + Math.PI, vicino = () => taglio.centro + taglio.ampiezza / 2 + .45;
  const cil = (r, y, phi) => new THREE.Vector3(r * Math.cos(phi), y, r * Math.sin(phi));
  const azSelva = azimutPianta("inf-antinferno");
  etichetta("Gerusalemme", new THREE.Vector3(0, -1.062, 0), "fuori", { classe: "grande", quando: () => !scoperchiato });
  etichetta("↑ Scoperchia l'Inferno", new THREE.Vector3(0, -1.062, 0), "fuori", { classe: "invito", sempre: true,
    quando: () => !scoperchiato && !calotta.userData.inMoto, sposta: "translate(-50%, calc(-100% - 22px))", clic: () => scoperchia() });
  etichetta("Selva oscura", sup(36.8, azSelva, .014), "fuori");
  etichetta("Emisfero delle terre", () => sup(64, vicino(), .01), "fuori", { classe: "emisfero" });
  etichetta("Emisfero delle acque", () => sup(116, vicino(), .01), "fuori", { classe: "emisfero" });
  etichetta("Castello del Limbo", sfera(.905, 54, azimutPianta("inf-c1")), "dentro");
  etichetta("Mura di Dite", () => sfera(.74, 40, lontano()), "dentro");
  etichetta("Abisso di Gerione", () => sfera(.42, 24.4, lontano()), "dentro");
  { const f8 = fossoDati(7); etichetta("Ulisse e Diomede", sfera(f8.ro + .03, f8.to - .5 * f8.d, azimutPianta("inf-b8")), "dentro"); }
  etichetta("Al lago ghiacciato di Cocito ↓", new THREE.Vector3(0, -.08, 0), "asse", { classe: "porta", sempre: true, clic: () => entraCocito("inf-giganti") });
  // le due avventure del Purgatorio, come quella del Cocito: pulsanti sulla mappa, ben distanti l'uno dall'altro
  // si mostrano quando si guarda il monte dal suo lato e non troppo da lontano
  const vistaDelMonte = () => _cam.y > .35 && _cam.length() < 13;
  etichetta("Giro del monte del Purgatorio ⟳", new THREE.Vector3(0, py(2600), 0), "asse", { classe: "porta", sempre: true, quando: vistaDelMonte, clic: () => entraMonte() });
  etichetta("Sali ai cieli ↑", new THREE.Vector3(0, py(1170) + .03, 0), "asse", { classe: "porta", sempre: true, quando: vistaDelMonte, sposta: "translate(-50%, calc(-100% - 14px))", clic: () => entraSalita() });
  etichetta("Antipurgatorio", () => cil(.395, py(3700), vicino()), "fuori");
  const NOMI_CIELI = { "par-luna": "Luna", "par-mercurio": "Mercurio", "par-venere": "Venere", "par-sole": "Sole", "par-marte": "Marte",
    "par-giove": "Giove", "par-saturno": "Saturno", "par-stelle": "Stelle fisse", "par-primo-mobile": "Primo Mobile" };
  for (const [l, r0, r1] of CIELI) etichetta(NOMI_CIELI[l], new THREE.Vector3(0, (r0 + r1) / 2, 0), "cielo", { sposta: "translate(18px, -50%)" });
  etichetta("Candida rosa dei beati", new THREE.Vector3(0, ROSA_Y + .16, 0), "cielo", { classe: "grande", sposta: "translate(-50%, -100%)" });
}
// l'angolo (di Caetani) fin dove arriva la voragine a una data distanza dal centro
function aperturaA(r) {
  if (r >= VOLTA) return BOCCA;
  for (const [, rho, t0] of INF) if (r >= rho) return t0;
  if (r >= MALEB.rho0) return MALEB.t0;
  if (r >= MALEB.rho1) return MALEB.t1 + (r - MALEB.rho1) / (MALEB.rho0 - MALEB.rho1) * (MALEB.t0 - MALEB.t1);
  return MALEB.t1;
}
// un luogo dentro la Terra si vede se la linea di vista passa solo per l'aria: lo spicchio tolto, la voragine, la bocca scoperchiata
const _s = new THREE.Vector3(), _d = new THREE.Vector3();
function inVista(p) {
  const spicchio = taglio.ampiezza > .15, senzaCalotta = scoperchiato && !calotta.visible;
  // la crosta e la volta sono sottili: si guarda proprio il punto dove la linea di vista entra nella Terra
  const L = _d.copy(p).sub(_cam).length(); _d.divideScalar(L);
  const b = _cam.dot(_d), c = _cam.lengthSq() - 1, disc = b * b - c;
  let k0 = 0;
  if (c > 0 && disc > 0) {
    k0 = (-b - Math.sqrt(disc)) / L;
    _s.copy(_cam).lerp(p, Math.min(1, k0 + .006 / L));
    if (!(spicchio && tolto(_s))) {
      const t = Math.acos(clamp(-_s.y / _s.length(), -1, 1)) / RAD / STRINGI;
      if (t >= BOCCA || !senzaCalotta) return false;
    }
  }
  for (let i = 1; i < 28; i++) {
    _s.copy(_cam).lerp(p, k0 + (1 - k0) * i / 28);
    const r = _s.length();
    if (r > 1.001 || (spicchio && tolto(_s))) continue;
    const t = Math.acos(clamp(-_s.y / Math.max(r, 1e-6), -1, 1)) / RAD / STRINGI;
    if (r > VOLTA) { if (senzaCalotta && t < BOCCA) continue; return false; }
    if (t < aperturaA(r) - .3) continue;
    return false;
  }
  return true;
}
// la roccia della Terra: la crosta e la massa piena; vuoti sono l'aria fuori, la voragine, lo spicchio tolto e la bocca scoperchiata
function solido(q) {
  const r = q.length();
  if (r > 1.006) return false;
  if (taglio.ampiezza > .15 && tolto(q)) return false;
  const t = Math.acos(clamp(-q.y / Math.max(r, 1e-6), -1, 1)) / RAD / STRINGI;
  if (r > VOLTA - .004) return !(scoperchiato && !calotta.visible && t < BOCCA);
  return t >= aperturaA(r);
}
// l'occhio non entra nella massa della Terra: se un gesto ve lo porterebbe, resta dov'era
const buono = { p: new THREE.Vector3(), t: new THREE.Vector3(), si: false }, _q = new THREE.Vector3(), _b = new THREE.Vector3();
function fuoriDallaRoccia() {
  mondo.worldToLocal(_q.copy(camera.position));
  if (buono.si) {
    mondo.worldToLocal(_b.copy(buono.p));
    if (!solido(_b)) {
      let dentro = false;
      for (let i = 1; i <= 8 && !dentro; i++) dentro = solido(_e.copy(_b).lerp(_q, i / 8));
      if (dentro) { camera.position.copy(buono.p); controlli.target.copy(buono.t); camera.lookAt(controlli.target); return; }
    }
  }
  buono.p.copy(camera.position); buono.t.copy(controlli.target); buono.si = true;
}
function posaEtichette() {
  mondo.worldToLocal(_cam.copy(camera.position));
  for (const e of ETICHETTE) {
    let vis = (mostraNomi || e.sempre) && (!e.quando || e.quando()), p = null;
    if (vis) {
      p = typeof e.dove === "function" ? e.dove() : e.dove;
      if (e.tipo === "fuori") vis = _e.copy(_cam).sub(p).dot(p) > 0;          // il punto guarda verso chi osserva
      else if (e.tipo === "dentro" || e.tipo === "asse") vis = inVista(p);
    }
    if (vis) {
      _e.copy(p); mondo.localToWorld(_e);
      if (e.tipo === "cielo" && _e.distanceTo(camera.position) > 12.5) vis = false;
      else {
        _e.project(camera);
        vis = _e.z < 1 && Math.abs(_e.x) < 1.02 && Math.abs(_e.y) < 1.02;
        if (vis) {
          const t = `translate(${((_e.x + 1) / 2 * W).toFixed(0)}px,${((1 - _e.y) / 2 * H).toFixed(0)}px) ${e.sposta}`;
          if (t !== e.ultimo) { e.el.style.transform = t; e.ultimo = t; }
        }
      }
    }
    if (e.el.hidden === vis) e.el.hidden = !vis;
  }
}

/* ---------- Taglio a spicchio: si apre sempre verso chi guarda ---------- */
const angolo = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
function aggiornaTaglio() {
  const a = taglio.centro - taglio.ampiezza / 2, b = taglio.centro + taglio.ampiezza / 2;
  const q = mondo.quaternion;
  if (taglio.ampiezza < .01) {
    PIANI[0].normal.set(1, 0, 0); PIANI[0].constant = 100; PIANI[1].normal.set(1, 0, 0); PIANI[1].constant = 100;
  } else {
    PIANI[0].normal.set(Math.sin(a), 0, -Math.cos(a)).applyQuaternion(q); PIANI[0].constant = 0;
    PIANI[1].normal.set(-Math.sin(b), 0, Math.cos(b)).applyQuaternion(q); PIANI[1].constant = 0;
  }
  tappi[0].rotation.y = -a; tappi[1].rotation.y = -b;
  tappi.forEach(m => { m.visible = taglio.ampiezza > .01; });
}
function tolto(pLocale) {
  if (taglio.ampiezza < .01) return false;
  const d = angolo(taglio.centro - taglio.ampiezza / 2, Math.atan2(pLocale.z, pLocale.x));
  return d > 0 && d < taglio.ampiezza;
}

/* ---------- Che cosa c'è sotto il cursore ---------- */
const raggio = new THREE.Raycaster();
let SCELTA = [];
function sottoIlCursore(e) {
  const r = renderer.domElement.getBoundingClientRect();
  raggio.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  for (const h of raggio.intersectObjects(SCELTA, false)) {
    const u = h.object.userData;
    if (u.calotta && !calotta.visible) continue;
    if (u.tappo && !h.object.visible) continue;
    if (u.taglia && tolto(mondo.worldToLocal(h.point.clone()))) continue;
    return u.luogo || null;
  }
  return null;
}

/* ---------- Animazioni della vista ---------- */
const dolce = k => (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
function anima(ms, f) {
  return new Promise(ok => {
    if (RIDOTTO) { f(1); return ok(); }
    const t0 = performance.now();
    const passo = now => { const k = Math.min(1, (now - t0) / ms); f(dolce(k)); sveglia(); k < 1 ? requestAnimationFrame(passo) : ok(); };
    requestAnimationFrame(passo);
  });
}
function volo(p1, t1, ms = 1500) {
  const p0 = camera.position.clone(), t0 = controlli.target.clone(), mio = animCamera = {};
  return anima(ms, k => { if (animCamera !== mio) return; camera.position.lerpVectors(p0, p1, k); controlli.target.lerpVectors(t0, t1, k); });
}
// le frecce girano attorno al punto guardato; + e − avvicinano e allontanano
function gira(dTheta, dPhi, fattore = 1) {
  const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controlli.target));
  const s0 = s.clone(), mio = animCamera = {};
  anima(420, k => {
    if (animCamera !== mio) return;
    s.theta = s0.theta + dTheta * k; s.phi = clamp(s0.phi + dPhi * k, .05, Math.PI - .05);
    s.radius = clamp(s0.radius * Math.pow(fattore, k), controlli.minDistance, controlli.maxDistance);
    camera.position.copy(controlli.target).add(new THREE.Vector3().setFromSpherical(s));
  });
}
// l'Inferno visto da sopra Gerusalemme, di sbieco: il primo colpo d'occhio
// all'inizio: la Terra intera, chiusa, con Gerusalemme in cima e l'invito a scoperchiarla
function vistaInferno(ms = 1800) { return volo(new THREE.Vector3(0, 1.5, 2.75), new THREE.Vector3(0, .55, 0), ms); }
function vistaIntera() { return volo(new THREE.Vector3(0, 1.2, 10.5), new THREE.Vector3(0, 0, 0)); }
function capovolgi() {
  const x0 = mondo.rotation.x, x1 = x0 > Math.PI / 2 ? 0 : Math.PI;
  const p0 = camera.position.clone(), t0 = controlli.target.clone();
  // l'occhio non si specchia: girato il mondo, il monte sta in alto; la vista sale un poco per prendere anche la cima e i primi cieli
  const su = new THREE.Vector3(0, x1 === 0 ? .55 : -.55, 0);
  const p1 = p0.clone().add(su), t1 = t0.clone().add(su), mio = animCamera = {};
  return anima(2400, k => {
    mondo.rotation.x = x0 + (x1 - x0) * k; mondo.updateMatrixWorld();
    if (animCamera === mio) { camera.position.lerpVectors(p0, p1, k); controlli.target.lerpVectors(t0, t1, k); }
  });
}

/* ---------- Apertura e chiusura ---------- */
function prepara() {
  const box = $("#tre");
  // nessuna preferenza di scheda grafica: chiedere quella potente fa accendere la NVIDIA nei portatili
  // con due schede, e su alcuni schermi il passaggio da una all'altra fa sfarfallare l'immagine
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  box.querySelector(".tela").append(renderer.domElement);
  scena = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, 1, .004, 60);
  // luce da chiaroscuro: una luce calda e radente dall'alto, poca luce diffusa
  scena.add(new THREE.HemisphereLight("#f6ecda", "#2b231d", .85));
  const sole = new THREE.DirectionalLight("#fff1d6", 2.4); sole.position.set(2.5, 6, 3.2); scena.add(sole);
  const contro = new THREE.DirectionalLight("#cfdcff", .35); contro.position.set(-4, -2, -3); scena.add(contro);
  costruisci();
  SCELTA = [...new Set([...solidi, ...sceglibili])];
  nomi();
  mondo.rotation.x = Math.PI; mondo.updateMatrixWorld();      // si comincia dall'Inferno, con Gerusalemme in alto
  controlli = new OrbitControls(camera, renderer.domElement);
  Object.assign(controlli, { enableDamping: true, dampingFactor: .08, minDistance: .05, maxDistance: 16, rotateSpeed: .6, zoomSpeed: 1.1, screenSpacePanning: true });
  controlli.addEventListener("start", () => { animCamera = null; });
  camera.position.set(0, 1.4, 9.5); controlli.target.set(0, 1.2, 0);

  // passando sopra un luogo se ne legge il nome; con un clic si apre la sua incisione
  const nome = box.querySelector(".tre-nome");
  let giu = null, attesa = 0;
  // che cosa fa un clic su un luogo: l'incisione di Doré, oppure (in fondo al pozzo) la discesa nel Cocito
  const azione = l => LUOGHI_COCITO.includes(l) ? "scendi" : U.conDore(l) ? "dore" : null;
  const esegui = l => { nome.hidden = true; if (azione(l) === "scendi") entraCocito(l); else if (azione(l) === "dore" && !U.occupato()) U.teletrasporta(l); };
  const scheda = (l, x, y, tocco) => {
    const testo = l && U.nome(l), a = l && azione(l);
    nome.hidden = !testo; if (!testo) return;
    const invito = a === "scendi" ? "scendi e guarda da vicino" : a === "dore" ? "l'incisione di Doré" : "";
    nome.innerHTML = `<b>${testo}</b>` + (invito ? tocco ? `<button type="button">${invito} ›</button>` : `<i>clic: ${invito}</i>` : "");
    nome.classList.toggle("tocco", !!tocco);
    nome.querySelector("button")?.addEventListener("click", () => esegui(l));
    // sul telefono la scheda resta dentro lo schermo
    const w = tocco ? Math.min(260, W - 20) : 0;
    nome.style.transform = tocco ? `translate(${clamp(x - w / 2, 10, W - w - 10)}px, ${clamp(y + 18, 10, H - 120)}px)` : `translate(${x + 14}px, ${y + 16}px)`;
  };
  let quando = 0;
  renderer.domElement.addEventListener("pointerdown", e => { giu = [e.clientX, e.clientY]; quando = performance.now(); if (e.pointerType !== "mouse") nome.hidden = true; });
  renderer.domElement.addEventListener("pointerup", e => {
    if (inSalita && performance.now() - quando > 250) return;           // era un «tieni premuto»: il film, non un clic
    if (inCocito || !giu || Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) > (e.pointerType === "mouse" ? 5 : 12)) return;
    const l = sottoIlCursore(e);
    // col dito non c'è il passaggio del cursore: il primo tocco mostra il nome, e la scheda dice che cosa si può fare
    if (e.pointerType !== "mouse") { scheda(l, e.clientX, e.clientY, true); return; }
    if (l) esegui(l);
  });
  renderer.domElement.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || inCocito) return;
    if (e.buttons) { nome.hidden = true; return; }
    if (performance.now() - attesa < 70) return; attesa = performance.now();
    const l = sottoIlCursore(e);
    renderer.domElement.style.cursor = l && azione(l) ? "pointer" : "";
    scheda(l, e.clientX, e.clientY, false);
  });
  renderer.domElement.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") nome.hidden = true; });
  addEventListener("resize", ridimensiona);

  // la tastiera, finché il modello è aperto, muove la vista e non il cammino
  addEventListener("keydown", e => {
    if (!aperto || U.occupato() || !document.body.classList.contains("in-3d")) return;
    if (inMonte) return;
    if (inCocito || inSalita) {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], f = inCocito ? cocito : salita;
      if (d) { e.preventDefault(); e.stopImmediatePropagation(); d > 0 ? f.avanti() : f.indietro(); }
      else if (e.key === "Enter" && !e.target.closest?.("button, input")) e.stopImmediatePropagation();
      return;
    }
    const m = { ArrowLeft: [-.35, 0, 1], ArrowRight: [.35, 0, 1], ArrowUp: [0, -.2, 1], ArrowDown: [0, .2, 1], "+": [0, 0, .75], "=": [0, 0, .75], "-": [0, 0, 1.33] }[e.key];
    if (m) { e.preventDefault(); e.stopImmediatePropagation(); gira(...m); return; }
    if (e.key === "Enter" && !e.target.closest?.("button, input")) e.stopImmediatePropagation();
  }, true);

  $("#taglio").addEventListener("input", e => { taglio.ampiezza = +e.target.value * RAD; sveglia(); });
  $("#scoperchia").addEventListener("click", () => { if (aperto) scoperchia(); });
  $("#capovolgi").addEventListener("click", () => { if (aperto) capovolgi(); });
  $("#nomi").addEventListener("click", e => { mostraNomi = !mostraNomi; e.currentTarget.setAttribute("aria-pressed", mostraNomi); sveglia(); });
  $("#taglio").value = 0;
  $("#adatta").addEventListener("click", () => { if (aperto && !inSalita) vistaIntera(); });
  pronto = true;
}
function ridimensiona() {
  const r = $("#tre").getBoundingClientRect();
  renderer.setSize(r.width, r.height); camera.aspect = r.width / r.height;
  // in verticale (il telefono) il campo si allarga, perché il mondo stia tutto nello schermo
  camera.fov = camera.aspect < 1 ? Math.min(68, 38 / Math.pow(camera.aspect, .6)) : 38;
  camera.updateProjectionMatrix();
  W = r.width; H = r.height;
  cocito?.ridimensiona(W, H);
  sveglia();
}
/* Si disegna solo quando qualcosa cambia: mentre si gira, si avvicina, si seziona o un'animazione è in corso,
   a piena velocità; altrimenti solo il fuoco, la pioggia e le luci, e a passo lento (20 immagini al secondo).
   Un disegno continuo, anche a immagine ferma, affatica la scheda grafica e su alcuni schermi li fa sfarfallare. */
const dallaCamera = new THREE.Vector3(), PASSO_LENTO = 1000 / 20;
let sveglioFino = 0, ultimoDisegno = 0, passato = 0;
function sveglia(ms = 250) { sveglioFino = Math.max(sveglioFino, performance.now() + ms); }
function ciclo(now = performance.now()) {
  if (!aperto) return;
  requestAnimationFrame(ciclo);
  const dt = Math.min(orologio.getDelta(), .1);
  passato = Math.min(passato + dt, .1);
  if (inCocito) {
    if (cocito.controlli.update()) sveglia();
    const amb = !RIDOTTO && !U.occupato();
    if (now >= sveglioFino && !(amb && now - ultimoDisegno >= PASSO_LENTO)) return;
    ultimoDisegno = now;
    cocito.passo(passato, amb); passato = 0;
    cocito.disegna();
    return;
  }
  if (inSalita) salita.passo(dt);
  if (inMonte) monte.passo(dt);
  if (controlli.update()) sveglia();
  if (!inSalita && !inMonte) fuoriDallaRoccia();
  // lo spicchio tolto segue, con calma, il lato da cui si guarda
  mondo.worldToLocal(dallaCamera.copy(camera.position));
  if (Math.hypot(dallaCamera.x, dallaCamera.z) > .02) {
    const d = angolo(taglio.centro, Math.atan2(dallaCamera.z, dallaCamera.x));
    if (Math.abs(d) > .002) { taglio.centro += d * Math.min(1, dt * 4); sveglia(); }
  }
  // con un'incisione aperta sopra il modello non si disegna nulla
  const ambiente = !RIDOTTO && !U.occupato() && animati.length > 0;
  if (now >= sveglioFino && !(ambiente && now - ultimoDisegno >= PASSO_LENTO)) return;
  ultimoDisegno = now;
  aggiornaTaglio();
  if (ambiente) { tempo += passato; for (const f of animati) f(passato, tempo); }
  passato = 0;
  for (const o of rivolti) o.lookAt(camera.position);      // i segni di luce del Paradiso guardano chi li guarda
  renderer.render(scena, camera);
  posaEtichette();
}

/* ---------- Il fondo dell'Inferno: si entra dal pozzo dei Giganti ---------- */
async function entraCocito(luogo, subito = false) {
  if (inCocito || entrando) return;
  entrando = true;
  if (inSalita) esciSalita(true);
  if (inMonte) esciMonte(true);
  const velo = $("#tre .velo-nero");
  try {
    if (!subito) {
      // ci si cala nel pozzo, lungo l'asse dell'imbuto, e la vista si fa buia
      $("#tre .tre-nome").hidden = true;
      velo.classList.add("pieno");
      const giu = mondo.localToWorld(new THREE.Vector3(0, -.03, 0)), su = mondo.localToWorld(new THREE.Vector3(.02, -.3, .03));
      await Promise.all([volo(su, giu, 1400), new Promise(r => setTimeout(r, RIDOTTO ? 30 : 700))]);
    } else velo.classList.add("pieno", "subito");
    if (!cocito) {
      $("#tre").classList.add("carica-cocito");
      await new Promise(r => setTimeout(r, 60));
      const m = await import("./cocito.js?v=20261207b");
      cocito = m.creaCocito(renderer, { U, sveglia, leggero: LEGGERO, esci: esciDalCocito, chiudi });
      cocito.ridimensiona(W, H);
      $("#tre").classList.remove("carica-cocito");
    }
    inCocito = true; controlli.enabled = false;
    $("#tre .tre-etichette").hidden = true;
    cocito.attiva(luogo, U.viaggio?.ci === 0 ? U.viaggio.n : 0);
    sveglia(800);
  } finally {
    entrando = false;
    requestAnimationFrame(() => velo.classList.remove("pieno", "subito"));
  }
}
async function esciDalCocito(dove) {
  if (!inCocito) return;
  const velo = $("#tre .velo-nero");
  velo.classList.add("pieno"); await new Promise(r => setTimeout(r, RIDOTTO ? 30 : 450));
  inCocito = false; cocito.disattiva(); controlli.enabled = true;
  $("#tre .tre-etichette").hidden = false;
  // in fondo al film del Cocito si riemerge nel 3D, col mondo capovolto: sulla spiaggia del Purgatorio,
  // alle pendici del monte che sta sulla stessa isola; poi la vista si allontana e lo mostra di facciata, libera
  if (dove === "purgatorio") { await approda(velo); return; }
  // si risale e si guarda il pozzo da sopra, con l'Inferno scoperchiato
  if (!scoperchiato) { scoperchiato = true; calotta.visible = false; calotta.position.set(.5, -2.2, 0); calotta.rotation.z = -.7; $("#scoperchia").textContent = "Richiudi"; $("#scoperchia").classList.remove("invito"); }
  camera.position.copy(mondo.localToWorld(new THREE.Vector3(.05, -.35, .1))); controlli.target.copy(mondo.localToWorld(new THREE.Vector3(0, -.05, 0)));
  sveglia(600);
  requestAnimationFrame(() => velo.classList.remove("pieno"));
  vistaInferno(2200);
}

async function approda(velo) {
  const cil = (r, y, phi) => new THREE.Vector3(r * Math.cos(phi), y, r * Math.sin(phi));
  animCamera = null; mondo.rotation.x = 0; mondo.updateMatrixWorld(true);
  taglio.ampiezza = 0; $("#taglio").value = 0;
  camera.position.copy(cil(.62, .905, PHI_SPIAGGIA - .12)); controlli.target.set(0, 1.03, 0); controlli.update();
  sveglia(800);
  requestAnimationFrame(() => velo.classList.remove("pieno"));
  await new Promise(r => setTimeout(r, RIDOTTO ? 0 : 2600));
  if (!aperto || inCocito || inSalita || inMonte) return;
  await volo(vistaMonte().p, vistaMonte().t, 3200);
}
// il monte del Purgatorio di facciata, da lontano: col mondo capovolto sta in alto, sulla sua isola
function vistaMonte() { return { p: new THREE.Vector3(0, 1.32, 2.9), t: new THREE.Vector3(0, 1.1, 0) }; }

/* ---------- La salita: dalla spiaggia del Purgatorio, cornice dopo cornice, e poi di cielo in cielo ----------
   Come nel Cocito, si tiene premuto lo spazio (o il dito) e la vista sale; da fermi ci si guarda attorno da vicino. */
function chiaviSalita() {
  const cil = (r, y, phi) => new THREE.Vector3(r * Math.cos(phi), y, r * Math.sin(phi));
  const pav = k => py(PUR[k][2]), orlo = k => PUR[k][3] * KP, parete = k => (PUR[k + 1] ? PUR[k + 1][3] * KP : 0);
  const canto = (l, regno) => { const c = U.luogo(l)?.canti?.[0]; return c ? `${regno} · Canto ${c}` : regno; };
  const C = [], a0 = PHI_SPIAGGIA - .45;
  C.push({ p: cil(.565, .862, a0 - .05), t: cil(.45, .897, PHI_SPIAGGIA - .2), d: 6, luogo: "pur-spiaggia", titolo: [canto("pur-spiaggia", "Purgatorio"), U.nome("pur-spiaggia")] });
  PUR.forEach(([l], k) => {
    if (l === "pur-eden") return;
    const a = a0 + (k + 1) * .5;
    C.push({ p: cil(orlo(k) + .042, pav(k) + .017, a), t: cil((parete(k) + orlo(k)) / 2, pav(k) + .003, a + .2), d: 4, luogo: l, titolo: [canto(l, "Purgatorio"), U.nome(l)] });
  });
  const yE = py(1170);
  C.push({ p: cil(.068, yE + .026, PHI_SPIAGGIA + 1.95), t: cil(.016, yE + .003, PHI_SPIAGGIA + 2.4), d: 6, luogo: "pur-eden", titolo: [canto("pur-eden", "Purgatorio"), U.nome("pur-eden")] });
  C.push({ p: cil(.12, yE + .28, PHI_SPIAGGIA + 2.6), t: new THREE.Vector3(0, 1.55, 0), d: 4.5, luogo: "pur-eden", verso: "v-pur-33-145" });
  CIELI.forEach(([l, r0, r1], i) => {
    const y = (r0 + r1) / 2, a = PHI_SPIAGGIA + 3 + i * .75;
    C.push({ p: cil(.52, y + .03, a), t: new THREE.Vector3(0, y, 0), d: 5, luogo: l, titolo: [canto(l, "Paradiso"), U.nome(l)] });
  });
  C.push({ p: cil(.58, ROSA_Y + .42, PHI_SPIAGGIA + 3 + 9 * .75), t: new THREE.Vector3(0, ROSA_Y + .03, 0), d: 0, luogo: "par-empireo", titolo: [canto("par-empireo", "Paradiso"), U.nome("par-empireo")], verso: "v-par-33-145" });
  return C;
}
function preparaSalita() {
  const C = chiaviSalita(), rotaia = new Rotaia(C);
  const schermo = schermoFilm($("#tre"), { tocco: TOCCO, classe: "salita" });
  const azioni = document.createElement("div"); azioni.className = "salita-azioni";
  azioni.innerHTML = `<button class="dore">Incisione di Doré</button><button class="libera">Vista libera</button>`;
  schermo.el.append(azioni);
  let corrente = -1;
  const accorda = w => {
    schermo.progresso(w.u);
    if (w.i === corrente) return;
    corrente = w.i; const c = C[w.i];
    if (c.titolo) schermo.titolo(...c.titolo);
    if (c.verso) schermo.sottotitolo(U.verso(c.verso));
    azioni.querySelector(".dore").hidden = !U.conDore(c.luogo);
  };
  const film = guida({ rotaia, camera, controlli, sveglia, aggiorna: accorda });
  // «Sali ai cieli» parte dalla cima del monte e sale da solo fino alla Luna; poi si va avanti tenendo premuto
  let auto = null;
  const comandi = tieniPremuto({ tela: renderer.domElement, attivo: () => inSalita && !U.occupato(), cambia: v => { auto = null; if (v) { schermo.partito(); nome.hidden = true; } film.verso(v); } });
  const nome = $("#tre .tre-nome");
  comandi.pulsante(schermo.$(".avanti"), 1); comandi.pulsante(schermo.$(".indietro"), -1);
  azioni.querySelector(".libera").addEventListener("click", () => esciSalita());
  azioni.querySelector(".dore").addEventListener("click", () => { const c = C[Math.max(0, corrente)]; U.teletrasporta(c.luogo); });
  const capitolo = dir => {
    const capi = C.map((c, i) => c.titolo ? i : -1).filter(i => i >= 0), ora = rotaia.dove(film.stato.tempo).i;
    const j = dir > 0 ? capi.find(i => i > ora) : [...capi].reverse().find(i => rotaia.tempoDi(i) < film.stato.tempo - 1.5);
    if (j == null) return;
    comandi.ferma(); volo(...(() => { const p = new THREE.Vector3(), t = new THREE.Vector3(); rotaia.posa(rotaia.tempoDi(j), p, t); return [mondo.localToWorld(p), mondo.localToWorld(t)]; })(), 1400)
      .then(() => { film.stato.tempo = rotaia.tempoDi(j); corrente = -1; accorda(rotaia.dove(film.stato.tempo)); });
  };
  const iCima = C.findIndex(c => c.luogo === "pur-eden"), iLuna = C.findIndex(c => c.luogo === "par-luna");
  return { film, schermo, comandi, avanti: () => capitolo(1), indietro: () => capitolo(-1), rotaia, ricomincia() { corrente = -1; auto = null; },
    tempoCima: rotaia.tempoDi(iCima),
    parti() { auto = rotaia.tempoDi(iLuna); film.verso(1); },
    passo(dt) { film.passo(dt); if (auto != null && film.stato.tempo >= auto) { auto = null; film.verso(0); } } };
}
// l'Inferno in basso, il Purgatorio in alto: le chiavi della salita sono scritte con il mondo dritto
async function entraSalita(daCocito = false) {
  if (inSalita || inCocito) return;
  if (inMonte) esciMonte(true);
  if (!salita) salita = preparaSalita();
  const velo = $("#tre .velo-nero");
  if (!daCocito) { velo.classList.add("pieno"); await new Promise(r => setTimeout(r, RIDOTTO ? 30 : 500)); }
  inSalita = true; animCamera = null;
  mondo.rotation.x = 0; mondo.updateMatrixWorld(true);
  taglio.ampiezza = 0; $("#taglio").value = 0;
  // le chiavi della rotaia sono nel sistema del mondo, che ora coincide con quello della scena
  controlli.minDistance = .004; controlli.maxDistance = 3;
  $("#tre").classList.add("in-salita"); salita.schermo.el.hidden = false;
  // dalla cima del Paradiso terrestre: il film parte da sé e porta su, fino al cielo della Luna
  salita.ricomincia(); salita.film.vai(daCocito ? 0 : salita.tempoCima); controlli.enabled = true; controlli.update(); sveglia(800);
  if (!daCocito) { requestAnimationFrame(() => velo.classList.remove("pieno")); setTimeout(() => { if (inSalita) salita.parti(); }, RIDOTTO ? 0 : 900); }
}
function esciSalita(subito = false) {
  if (!inSalita) return;
  inSalita = false; salita.comandi.ferma(); salita.film.verso(0); salita.schermo.pulisci(); salita.schermo.el.hidden = true;
  $("#tre").classList.remove("in-salita");
  controlli.minDistance = .05; controlli.maxDistance = 16; controlli.enabled = true;
  if (!subito) vistaIntera();
  sveglia(400);
}

/* ---------- Il giro del monte: si gira attorno al Purgatorio e si sale di cornice in cornice ----------
   trascinare in orizzontale = girare attorno al monte; in verticale (o rotella, o frecce ↑↓) = salire e scendere;
   due dita o + e − = avvicinarsi. L'occhio sta sempre appena fuori dall'orlo della cornice e guarda lungo il giro. */
let monte = null, inMonte = false;
function preparaMonte() {
  const cil = (r, y, phi) => new THREE.Vector3(r * Math.cos(phi), y, r * Math.sin(phi));
  const LIV = [{ l: "pur-spiaggia", rIn: .43, rOut: .47, y: Math.sqrt(1 - .45 * .45) + .004 }];
  PUR.forEach(([l, , alto, hw], k) => LIV.push({ l, rIn: PUR[k + 1] ? PUR[k + 1][3] * KP : 0, rOut: hw * KP, y: py(alto) }));
  const N = LIV.length - 1;
  const st = { a: PHI_SPIAGGIA - .1, h: 0, z: 1, A: PHI_SPIAGGIA - .1, Hh: 0, Z: 1, liv: -1 };
  const el = document.createElement("div"); el.className = "monte"; el.hidden = true;
  el.innerHTML = `<div class="monte-titolo" aria-live="polite"><p class="sopra"></p><h2 class="nome"></h2><p class="colpa"></p></div>
    <nav class="monte-scala" aria-label="Le cornici del monte">${LIV.map((v, i) => `<button data-i="${i}" title="${U.nome(v.l)}"><span>${U.nome(v.l)}</span></button>`).reverse().join("")}</nav>
    <div class="monte-azioni"><button class="dore">Incisione di Doré</button><button class="sali">Sali ai cieli</button><button class="libera">Vista libera</button></div>
    <p class="monte-aiuto">${TOCCO ? "Trascina di lato per girare il monte · in su e in giù per cambiare cornice · due dita per avvicinarti" : "Trascina di lato per girare il monte · in su e in giù (o rotella) per cambiare cornice · + e − per avvicinarti"}</p>`;
  $("#tre").append(el);
  el.querySelector(".monte-scala").addEventListener("click", e => { const b = e.target.closest("button"); if (b) st.Hh = +b.dataset.i; sveglia(); });
  el.querySelector(".libera").addEventListener("click", () => esciMonte());
  el.querySelector(".sali").addEventListener("click", () => { esciMonte(true); entraSalita(); });
  el.querySelector(".dore").addEventListener("click", () => U.teletrasporta(LIV[Math.round(st.h)].l));
  // il trascinamento, a uno o due dita
  const tela = renderer.domElement, dita = new Map(); let pizzico = 0;
  tela.addEventListener("pointerdown", e => { if (!inMonte) return; dita.set(e.pointerId, [e.clientX, e.clientY]); if (dita.size === 2) { const [p, q] = [...dita.values()]; pizzico = Math.hypot(p[0] - q[0], p[1] - q[1]); } });
  tela.addEventListener("pointermove", e => {
    if (!inMonte || !dita.has(e.pointerId)) return;
    const [x0, y0] = dita.get(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]);
    if (dita.size === 2) { const [p, q] = [...dita.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pizzico) st.Z = clamp(st.Z * pizzico / d, .45, 3); pizzico = d; }
    else { st.A -= (e.clientX - x0) * .006; st.Hh = clamp(st.Hh + (e.clientY - y0) * .012, 0, N); }
    sveglia();
  });
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) tela.addEventListener(t, e => { dita.delete(e.pointerId); if (dita.size < 2) pizzico = 0; });
  tela.addEventListener("wheel", e => { if (!inMonte) return; e.preventDefault(); if (e.ctrlKey) st.Z = clamp(st.Z * (1 + e.deltaY * .002), .45, 3); else st.Hh = clamp(st.Hh - e.deltaY * .004, 0, N); sveglia(); }, { passive: false });
  const tasti = { ArrowLeft: () => { st.A += .3; }, ArrowRight: () => { st.A -= .3; }, ArrowUp: () => { st.Hh = Math.min(N, Math.round(st.Hh) + 1); }, ArrowDown: () => { st.Hh = Math.max(0, Math.round(st.Hh) - 1); }, "+": () => { st.Z = clamp(st.Z * .8, .45, 3); }, "=": () => { st.Z = clamp(st.Z * .8, .45, 3); }, "-": () => { st.Z = clamp(st.Z * 1.25, .45, 3); } };
  addEventListener("keydown", e => { if (!inMonte || U.occupato() || !tasti[e.key]) return; e.preventDefault(); e.stopImmediatePropagation(); tasti[e.key](); sveglia(); }, true);
  const lerpLiv = (h, chiave) => { const k = Math.min(N - 1, Math.floor(h)), f = h - k; return LIV[k][chiave] + (LIV[k + 1][chiave] - LIV[k][chiave]) * f; };
  function passo(dt) {
    const k = 1 - Math.exp(-dt * 6);
    st.a += (st.A - st.a) * k; st.h += (st.Hh - st.h) * k; st.z += (st.Z - st.z) * k;
    const muove = Math.abs(st.A - st.a) + Math.abs(st.Hh - st.h) + Math.abs(st.Z - st.z) > 1e-4;
    const rIn = lerpLiv(st.h, "rIn"), rOut = lerpLiv(st.h, "rOut"), y = lerpLiv(st.h, "y"), largo = Math.max(.012, rOut - rIn);
    // l'occhio, fuori dall'orlo e un poco sopra; lo sguardo lungo il giro della cornice
    camera.position.copy(cil(rOut + largo * .6 * st.z + .012 * st.z, y + (.012 + largo * .35) * st.z, st.a));
    controlli.target.copy(cil((rIn + rOut) / 2, y + .003, st.a + (.05 + largo * 2.4) / Math.max(.08, rOut)));
    camera.lookAt(controlli.target);
    const liv = Math.round(st.h);
    if (liv !== st.liv) {
      st.liv = liv; const l = LIV[liv].l, info = U.luogo(l) || {};
      el.querySelector(".sopra").textContent = `Purgatorio · Canto ${info.canti?.[0] || ""}`;
      el.querySelector(".nome").textContent = U.nome(l);
      el.querySelector(".colpa").textContent = info.colpa || "";
      el.querySelector(".dore").hidden = !U.conDore(l);
      el.querySelectorAll(".monte-scala button").forEach(b => b.classList.toggle("qui", +b.dataset.i === liv));
    }
    if (muove) sveglia();
  }
  return { el, st, passo, LIV };
}
function entraMonte(livello = 0) {
  if (inMonte || inCocito) return;
  if (inSalita) esciSalita(true);
  if (!monte) monte = preparaMonte();
  inMonte = true; animCamera = null; controlli.enabled = false;
  mondo.rotation.x = 0; mondo.updateMatrixWorld(true);
  taglio.ampiezza = 0; $("#taglio").value = 0;
  Object.assign(monte.st, { Hh: livello, h: livello, liv: -1 });
  $("#tre").classList.add("in-monte"); monte.el.hidden = false; $("#tre .tre-nome").hidden = true;
  monte.passo(0); sveglia(800);
}
function esciMonte(subito = false) {
  if (!inMonte) return;
  inMonte = false; monte.el.hidden = true; $("#tre").classList.remove("in-monte"); controlli.enabled = true;
  if (!subito) vistaIntera();
  sveglia(400);
}

let primaVolta = true;
export async function apri() {
  if (aperto) return;
  aperto = true;
  document.body.classList.add("in-3d");
  $("#tre").hidden = false;
  if (!pronto) {      // la prima volta la roccia va scolpita: lo si dice, poi si lavora
    $("#tre").classList.add("visibile", "carica");
    await new Promise(r => setTimeout(r, 80));
    prepara();
    $("#tre").classList.remove("carica");
  }
  ridimensiona();
  requestAnimationFrame(() => $("#tre").classList.add("visibile"));
  orologio.getDelta(); sveglia(1000);
  ciclo();
  // se Dante è già negli ultimi canti dell'Inferno, il 3D si apre direttamente in fondo al pozzo
  const v = U.viaggio;
  if (v && v.ci === 0 && v.n >= 31 && LUOGHI_COCITO.includes(v.luogo)) { primaVolta = false; entraCocito(v.luogo, true); return; }
  if (primaVolta) { primaVolta = false; setTimeout(() => vistaInferno(2600), 400); suggerisci(); }
}
// col dito non ci sono rotella e frecce: la prima volta si dice come si fa
function suggerisci() {
  if (!TOCCO) return;
  const s = document.createElement("div"); s.className = "tre-suggerimento";
  s.innerHTML = "Un dito: gira il mondo<br>Due dita: avvicina e allontana<br>Tocca un luogo per il suo nome";
  $("#tre").append(s);
  requestAnimationFrame(() => s.classList.add("visibile"));
  setTimeout(() => { s.classList.remove("visibile"); setTimeout(() => s.remove(), 700); }, 4800);
}
export async function chiudi() {
  if (!aperto) return;
  // dal fondo dell'Inferno si torna alle tavole al canto della tappa in cui ci si trova
  if (inCocito) {
    const t = cocito.dove();
    inCocito = false; cocito.disattiva(); controlli.enabled = true; $("#tre .tre-etichette").hidden = false;
    U.apriCanto(0, t.canto, t.luogo, false);
  }
  if (inSalita) esciSalita(true);
  if (inMonte) esciMonte(true);
  $("#tre").classList.remove("visibile");
  $("#tre .tre-nome").hidden = true;
  document.body.classList.remove("in-3d");
  setTimeout(() => { if (!document.body.classList.contains("in-3d")) { aperto = false; $("#tre").hidden = true; } }, 600);
}
window.TRE = { apri, chiudi, get aperto() { return aperto; }, get inCocito() { return inCocito; }, get inSalita() { return inSalita; } };
