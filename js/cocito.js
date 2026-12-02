/* L'universo di Dante — il fondo dell'Inferno, da vicino (Inf., XXXI–XXXIV).
   Una scena a parte, staccata dalla grande mappa: il pozzo dei Giganti, il lago di Cocito con le sue quattro zone,
   Lucifero confitto nel ghiaccio, il centro della Terra con la capriola, la natural burella fino alle stelle.
   Nel 3D prende il posto degli ultimi quattro canti dell'Inferno; uscendo si torna al canto sulle tavole.
   Si guarda come un film: tenendo premuto lo spazio (o il dito sullo schermo) la vista scorre lungo il cammino;
   alla fine si riemerge nel 3D, sulla spiaggia del Purgatorio.
   Unità: l'altezza di Dante. Il centro della Terra è nell'origine, all'anca di Lucifero; Gerusalemme verso +y.
   Passato il centro il mondo si capovolge: da lì si sale verso l'altro emisfero. */
import * as THREE from "../lib/three/three.module.js";
import { OrbitControls } from "../lib/three/OrbitControls.js";
import { Rotaia, tieniPremuto, guida, schermoFilm } from "./film.js?v=20261207b";

const { clamp, smoothstep } = THREE.MathUtils;
const RIDOTTO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const G = 30;                 // la superficie del ghiaccio
const R_LAGO = 150;           // il raggio di Cocito
const BUCO = { rx: 11.2, rz: 7.7 };      // il foro nel ghiaccio attorno al petto di Lucifero

let seme = 3400;
const caso = () => { seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function hash(x, y, z) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function rumore(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
}
function fbm(x, y, z, o = 4) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * rumore(x * f, y * f, z * f); f *= 2.03; a *= .5; } return s / (1 - Math.pow(.5, o)); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const romano = n => { let s = ""; for (const [v, r] of [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { s += r; n -= v; } return s; };

/* ---------- Materiali e forme di base ---------- */
const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .88, metalness: 0, flatShading: true, ...extra });
// sposta i vertici lungo la loro normale con un rumore: pietra, ghiaccio, carne pelosa
function scolpisci(geo, amp, freq, scuro = 0, colore = null) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position, nor = geo.attributes.normal, v = new THREE.Vector3(), n = new THREE.Vector3();
  const col = colore ? new Float32Array(pos.count * 3) : null, c = new THREE.Color(colore || "#fff");
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    const f = fbm(v.x * freq + 7, v.y * freq, v.z * freq, 4);
    v.addScaledVector(n, (f - .5) * 2 * amp); pos.setXYZ(i, v.x, v.y, v.z);
    if (col) { const k = 1 - scuro + scuro * 1.6 * f; col[3 * i] = c.r * k; col[3 * i + 1] = c.g * k; col[3 * i + 2] = c.b * k; }
  }
  if (col) geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}
// un osso: una capsula tesa tra due punti
function osso(a, b, r, m) {
  const d = b.clone().sub(a), L = d.length();
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.01, L - 2 * r), 3, 8), m);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}
function macchia() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 64;
  const x = cv.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.4, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* Una figura umana alta 1, coi piedi nell'origine; le braccia e le gambe si possono mettere in posa */
const GEO = {};
function umano(pelle, veste = pelle) {
  GEO.gamba ||= new THREE.CapsuleGeometry(.055, .36, 3, 8); GEO.braccio ||= new THREE.CapsuleGeometry(.04, .3, 3, 8);
  GEO.busto ||= new THREE.CapsuleGeometry(.12, .26, 4, 10); GEO.testa ||= new THREE.SphereGeometry(.075, 12, 10);
  const g = new THREE.Group(), mP = mat(pelle), mV = mat(veste), braccia = [], gambe = [];
  for (const s of [-1, 1]) {
    const anca = new THREE.Group(); anca.position.set(s * .07, .47, 0);
    const gamba = new THREE.Mesh(GEO.gamba, mV); gamba.position.y = -.235; anca.add(gamba); g.add(anca); gambe.push(anca);
    const spalla = new THREE.Group(); spalla.position.set(s * .17, .77, 0);
    const braccio = new THREE.Mesh(GEO.braccio, mP); braccio.position.y = -.17; spalla.add(braccio);
    const mano = new THREE.Object3D(); mano.position.y = -.36; spalla.add(mano); spalla.userData.mano = mano;
    g.add(spalla); braccia.push(spalla);
  }
  const busto = new THREE.Mesh(GEO.busto, mV); busto.position.y = .62; busto.scale.set(1.2, 1, .75); g.add(busto);
  const testa = new THREE.Mesh(GEO.testa, mP); testa.position.y = .9; g.add(testa);
  return { g, braccia, gambe, testa, busto };
}
/* Dante, con la veste e il cappuccio rossi, e Virgilio con l'alloro */
function poeti() {
  const g = new THREE.Group();
  const figura = (veste, h, cappuccio) => {
    const f = new THREE.Group(), m = mat(veste);
    const tunica = new THREE.Mesh(new THREE.ConeGeometry(.21, .8, 14), m); tunica.position.y = .4;
    const spalle = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), m); spalle.position.y = .74; spalle.scale.set(1.3, .8, 1);
    const testa = new THREE.Mesh(new THREE.SphereGeometry(.082, 12, 10), mat("#e2cdb2")); testa.position.y = .88;
    f.add(tunica, spalle, testa);
    if (cappuccio) { const c = new THREE.Mesh(new THREE.SphereGeometry(.095, 12, 8, 0, Math.PI * 2, 0, Math.PI * .62), m); c.position.y = .89; c.rotation.x = -.25; f.add(c); }
    else { const a = new THREE.Mesh(new THREE.TorusGeometry(.078, .014, 6, 20), mat("#4f6b2a")); a.rotation.x = Math.PI / 2; a.position.y = .92; f.add(a); }
    f.scale.setScalar(h); return f;
  };
  const dante = figura("#a3261b", 1, true), virgilio = figura("#5b5140", 1.06, false);
  dante.position.x = -.24; virgilio.position.x = .24;
  g.add(dante, virgilio);
  return g;
}

/* ---------- Le tappe del cammino nella scena ---------- */
const TAPPE = [
  { id: "giganti", breve: "Giganti", luogo: "inf-giganti", canto: 31, nome: "Il pozzo dei Giganti", persone: "Custodi: Nembrot, Fialte, Anteo",
    occhio: [17, G + 21, 197], mira: [0, G + 7, 144], poeti: "mano", dist: [5, 95], polare: 1.5 },
  { id: "caina", breve: "Caina", luogo: "inf-caina", canto: 32, nome: "Caina", persone: "Incontri: Napoleone e Alessandro degli Alberti",
    occhio: [1.6, G + 1.5, 129.2], mira: [-.9, G + .1, 125.8], dist: [1, 30], polare: 1.53 },
  { id: "antenora", breve: "Antenora", luogo: "inf-antenora", canto: 32, nome: "Antenora", persone: "Incontri: Bocca degli Abati",
    occhio: [3.6, G + 1.5, 99.6], mira: [1.5, G + .1, 96.6], dist: [1, 30], polare: 1.53 },
  { id: "ugolino", breve: "Ugolino", luogo: "inf-antenora", canto: 33, nome: "Antenora · il conte Ugolino", persone: "Incontri: il conte Ugolino e l'arcivescovo Ruggieri",
    occhio: [-3.1, G + 1.3, 84.9], mira: [-1.2, G + .2, 82.3], dist: [1, 30], polare: 1.53, verso: "v-inf-33-75" },
  { id: "tolomea", breve: "Tolomea", luogo: "inf-tolomea", canto: 33, nome: "Tolomea", persone: "Incontri: frate Alberigo",
    occhio: [3.4, G + 1.4, 55.4], mira: [1.4, G + .05, 52.2], dist: [1, 30], polare: 1.53 },
  { id: "giudecca", breve: "Lucifero", luogo: "inf-giudecca", canto: 34, nome: "Giudecca · Lucifero", persone: "Incontri: Giuda, Bruto e Cassio",
    occhio: [9, G + 5.5, 64], mira: [0, G + 11.5, 0], poeti: [4, G, 42], dist: [4, 90], polare: 1.52 },
  { id: "centro", breve: "Centro", luogo: "inf-giudecca", canto: 34, nome: "Il centro della Terra", persone: "Giù per il pelo di Lucifero, fino all'anca",
    occhio: [14.5, 4, 5.5], mira: [0, 1.5, 0], poeti: [8.3, 1.2, 2.4], dist: [1.5, 12] },
  { id: "gambe", breve: "Capriola", luogo: "inf-burella", canto: 34, nome: "Le gambe in su", persone: "Passato il centro, si sale verso l'altro emisfero",
    occhio: [12, 1.2, 6], mira: [0, -15, 0], poeti: [11.4, -1, 6.4], capovolto: true, dist: [1.5, 12], verso: "s-capriola" },
  { id: "burella", breve: "Burella", luogo: "inf-burella", canto: 34, nome: "La natural burella", persone: "Il cammino ascoso, lungo il ruscelletto",
    tubo: .44, capovolto: true, dist: [.5, 2.1] },
  { id: "stelle", breve: "Stelle", luogo: "inf-burella", canto: 34, nome: "A riveder le stelle", persone: "L'uscita nell'emisfero delle acque",
    spazio: "uscita", occhio: [0, 2.2, 8], mira: [-6, 6, -60], poeti: [1.4, 0, 3], capovolto: true, dist: [1, 30], verso: "v-inf-34-139" }
];
// le vie fra una tappa e la successiva (punti nel sistema del mondo di Cocito)
const VIE = {
  0: [[11, G + 12, 172], [5, G + 5, 150]],
  5: [[11, G + 2.2, 3], [10.7, 22, 1.8], [10.2, 10, 1.8]]
};

export function creaCocito(renderer, { U, sveglia, leggero = false, esci, chiudi }) {
  const scena = new THREE.Scene();
  scena.background = new THREE.Color("#11161c");
  scena.fog = new THREE.FogExp2("#11161c", .0062);
  const camera = new THREE.PerspectiveCamera(50, 1, .05, 1400);
  scena.add(camera);
  const lanterna = new THREE.PointLight("#c9b691", .6, 26, 1.3); camera.add(lanterna);
  scena.add(new THREE.HemisphereLight("#b6c7d4", "#191c21", .95));
  const luna = new THREE.DirectionalLight("#dde7f1", 1.7); luna.position.set(70, 220, 150); scena.add(luna);
  const mondo = new THREE.Group(); scena.add(mondo);
  // nella caverna sotto il ghiaccio, un chiarore fioco: quanto basta per vedere il pelo e le gambe
  for (const [x, y, z] of [[13, -4, 9], [-12, -22, 6], [6, 6, -9]]) { const l = new THREE.PointLight("#a88c6a", 80, 60, 1.4); l.position.set(x, y, z); mondo.add(l); }
  const animati = [], ETICHETTE = [];
  const TEX = macchia();
  const N = k => Math.round(k * (leggero ? .6 : 1));

  /* ---------- Il pozzo: la ripa di roccia, il piano di sopra ---------- */
  {
    const prof = [];
    const tratti = [[R_LAGO - 1, G - .6], [R_LAGO + 1.5, G + 2.2], [R_LAGO + 3.6, G + 5.8], [R_LAGO + 6.2, G + 8.6], [R_LAGO + 9, G + 9.6], [R_LAGO + 40, G + 10.2], [R_LAGO + 420, G + 11]];
    for (let i = 1; i < tratti.length; i++) {
      const [x0, y0] = tratti[i - 1], [x1, y1] = tratti[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (i < 5 ? .9 : 12)));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) prof.push(new THREE.Vector2(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n));
    }
    const geo = scolpisci(new THREE.LatheGeometry(prof, leggero ? 180 : 300), 1.1, .14, .55, "#5a524b");
    mondo.add(new THREE.Mesh(geo, mat("#ffffff", { vertexColors: true, side: THREE.DoubleSide })));
  }

  /* ---------- Il ghiaccio: opaco fino alla Giudecca, poi trasparente come vetro ---------- */
  {
    const g = new THREE.RingGeometry(38, R_LAGO + 1.5, leggero ? 150 : 240, leggero ? 14 : 22); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), a = new THREE.Color("#cfe0e8"), b = new THREE.Color("#8fabbb");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
      const vena = Math.pow(1 - Math.abs(2 * fbm(x * .09, 0, z * .09, 3) - 1), 6);           // venature e crepe
      const confine = Math.max(...[112, 75].map(q => Math.exp(-(((r - q) / 1.2) ** 2))));     // dove cambia la zona, una crepa
      c.copy(a).lerp(b, clamp(vena * .8 + confine * .5 + (fbm(x * .02, 3, z * .02, 2) - .5) * .5, 0, 1));
      col[3 * i] = c.r; col[3 * i + 1] = c.g; col[3 * i + 2] = c.b;
      pos.setY(i, G + (fbm(x * .3, 1, z * .3, 2) - .5) * .06);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    mondo.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .14, metalness: .22 })));
    // la Giudecca: le anime tutte coperte, «e trasparien come festuca in vetro» (Inf., XXXIV, 12)
    const forma = new THREE.Shape(); forma.absarc(0, 0, 38.2, 0, Math.PI * 2, false);
    const foro = new THREE.Path(); foro.absellipse(0, 0, BUCO.rx, BUCO.rz, 0, Math.PI * 2, true); forma.holes.push(foro);
    const sopra = new THREE.ShapeGeometry(forma, 48); sopra.rotateX(-Math.PI / 2);
    const vetro = new THREE.Mesh(sopra, new THREE.MeshStandardMaterial({ color: "#c4dbe6", roughness: .08, metalness: .25, transparent: true, opacity: .42, depthWrite: false }));
    vetro.position.y = G + .01; vetro.renderOrder = 2; mondo.add(vetro);
    const fondo = new THREE.Mesh(sopra.clone(), mat("#3b5464", { flatShading: false, roughness: .3 })); fondo.position.y = G - 2.8; mondo.add(fondo);
    // il foro: pareti di ghiaccio tra il pelo e le gelate croste
    const parete = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, G - 12, 64, 6, true), mat("#93b4c4", { side: THREE.DoubleSide, roughness: .25, flatShading: false }));
    parete.scale.set(BUCO.rx, 1, BUCO.rz); parete.position.y = (G + 12) / 2; mondo.add(parete);
  }

  /* ---------- Sotto il ghiaccio: la caverna attorno alle gambe di Lucifero ---------- */
  {
    const prof = [[0, -47], [6, -46.2], [11, -42], [14.5, -34], [15.2, -22], [14.6, -10], [13.6, -3], [11.8, 4], [9.8, 9], [9, 12.3]];
    const pts = [];
    for (let i = 1; i < prof.length; i++) { const [x0, y0] = prof[i - 1], [x1, y1] = prof[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.2); for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push(new THREE.Vector2(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)); }
    const geo = new THREE.LatheGeometry(pts, 72); geo.scale(BUCO.rx / 9, 1, BUCO.rz / 9);
    scolpisci(geo, .9, .22, .6, "#4a3f37");
    mondo.add(new THREE.Mesh(geo, mat("#ffffff", { vertexColors: true, side: THREE.BackSide })));
    // la sporgenza del sasso dove Virgilio fa sedere Dante (Inf., XXXIV, 85-87)
    const orlo = new THREE.Mesh(scolpisci(new THREE.SphereGeometry(2.6, 18, 12), .25, .9, .4, "#5a4d42"), mat("#ffffff", { vertexColors: true }));
    orlo.position.set(11.4, .1, 7.2); orlo.scale.set(1.2, .42, 1); mondo.add(orlo);
  }

  /* ---------- La natural burella: dal centro, a spirale, fino all'altro emisfero ---------- */
  const viaBurella = [V(12.6, -1.6, 8.3), V(19, -3, 12.5)];
  {
    const giri = 2.4, n = 36, a0 = Math.atan2(12.5, 19);
    for (let i = 1; i <= n; i++) {
      const u = i / n, a = a0 + u * giri * Math.PI * 2, r = 32 + 6 * Math.sin(i * 1.7) + 4 * u;
      viaBurella.push(V(r * Math.cos(a), -4 - 214 * u + Math.sin(i * 2.3) * 2.5, r * Math.sin(a)));
    }
    const fine = viaBurella[viaBurella.length - 1];
    viaBurella.push(fine.clone().add(V(0, -4, 0)), fine.clone().add(V(0, -9, 0)));
  }
  const burella = new THREE.CatmullRomCurve3(viaBurella);
  {
    const T = leggero ? 300 : 460, Rr = 14;
    const geo = new THREE.TubeGeometry(burella, T, 2.5, Rr, false), pos = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
    const col = new Float32Array(pos.count * 3), base = new THREE.Color("#4b4038");
    for (let i = 0; i <= T; i++) {
      burella.getPointAt(i / T, c);
      for (let j = 0; j <= Rr; j++) {
        const k = i * (Rr + 1) + j; v.fromBufferAttribute(pos, k).sub(c);
        const f = fbm(c.x * .25 + v.x * .4, c.y * .25 + v.y * .4, c.z * .25 + v.z * .4, 3);
        v.multiplyScalar(.78 + f * .55); if (v.y > 1.2) v.y = 1.2 + (v.y - 1.2) * .3;       // il fondo (verso +y, dopo la capriola) è più piano
        pos.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
        const s = .55 + f * .8; col[3 * k] = base.r * s; col[3 * k + 1] = base.g * s; col[3 * k + 2] = base.b * s;
      }
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    mondo.add(new THREE.Mesh(geo, mat("#ffffff", { vertexColors: true, side: THREE.BackSide })));
    // il ruscelletto che discende per la buca d'un sasso ch'elli ha roso (Inf., XXXIV, 130-132)
    const n = N(700), p = new Float32Array(n * 3), t = Float32Array.from({ length: n }, () => caso()), q = new THREE.Vector3();
    const geoR = new THREE.BufferGeometry(); geoR.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const rivo = new THREE.Points(geoR, new THREE.PointsMaterial({ color: "#a9d4e4", size: .22, map: TEX, transparent: true, opacity: .85, depthWrite: false }));
    rivo.frustumCulled = false; mondo.add(rivo);
    const scorri = dt => {
      for (let i = 0; i < n; i++) {
        t[i] -= dt * .006 * (.8 + (i % 5) * .1); if (t[i] < .03) t[i] += .97;
        burella.getPointAt(t[i], q); const w = (((i * 7919) % 100) / 100 - .5) * .7;
        p[3 * i] = q.x + w; p[3 * i + 1] = q.y + 1.05; p[3 * i + 2] = q.z + w * .6;
      }
      geoR.attributes.position.needsUpdate = true;
    };
    scorri(0); animati.push(scorri);
  }

  /* ---------- L'uscita: la notte, il mare, le stelle ---------- */
  const uscita = new THREE.Group();
  {
    uscita.position.copy(viaBurella[viaBurella.length - 1]); uscita.rotation.x = Math.PI; mondo.add(uscita);
    const suolo = new THREE.RingGeometry(2.3, 34, 64, 8); suolo.rotateX(-Math.PI / 2); scolpisci(suolo, .25, .35, .4, "#3e372c");
    uscita.add(new THREE.Mesh(suolo, mat("#ffffff", { vertexColors: true })));
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Mesh(scolpisci(new THREE.IcosahedronGeometry(.6 + caso() * 1.4, 1), .2, 1.2, .4, "#4f463b"), mat("#ffffff", { vertexColors: true }));
      const a = caso() * Math.PI * 2, r = 4 + caso() * 14; s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); s.scale.y = .6; uscita.add(s);
    }
    const mare = new THREE.RingGeometry(33, 600, 64, 2); mare.rotateX(-Math.PI / 2);
    const acqua = new THREE.Mesh(mare, new THREE.MeshStandardMaterial({ color: "#1b2a3a", roughness: .25, metalness: .3, fog: false })); acqua.position.y = -.4; uscita.add(acqua);
    // il cielo prima dell'alba, più chiaro a oriente
    const cielo = new THREE.SphereGeometry(520, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), pc = cielo.attributes.position, cc = new Float32Array(pc.count * 3);
    const zen = new THREE.Color("#060a14"), ori = new THREE.Color("#2b3d5c"), alba = new THREE.Color("#5a5466"), c = new THREE.Color();
    for (let i = 0; i < pc.count; i++) {
      const y = pc.getY(i) / 520, x = pc.getX(i) / 520;
      c.copy(ori).lerp(alba, clamp(x, 0, 1) * (1 - y) * .8).lerp(zen, Math.pow(y, .55)); cc[3 * i] = c.r; cc[3 * i + 1] = c.g; cc[3 * i + 2] = c.b;
    }
    cielo.setAttribute("color", new THREE.BufferAttribute(cc, 3));
    uscita.add(new THREE.Mesh(cielo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
    const ns = N(1500), ps = new Float32Array(ns * 3), cs = new Float32Array(ns * 3);
    for (let i = 0; i < ns; i++) {
      const a = caso() * Math.PI * 2, e = Math.asin(.03 + caso() * .97), r = 500;
      ps[3 * i] = Math.cos(a) * Math.cos(e) * r; ps[3 * i + 1] = Math.sin(e) * r; ps[3 * i + 2] = Math.sin(a) * Math.cos(e) * r;
      const k = .45 + caso() * .55; cs[3 * i] = k; cs[3 * i + 1] = k; cs[3 * i + 2] = k * (.9 + caso() * .1);
    }
    const gs = new THREE.BufferGeometry(); gs.setAttribute("position", new THREE.BufferAttribute(ps, 3)); gs.setAttribute("color", new THREE.BufferAttribute(cs, 3));
    const stelle = new THREE.Points(gs, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, map: TEX, transparent: true, fog: false, depthWrite: false }));
    uscita.add(stelle);
    animati.push((dt, t) => { stelle.material.opacity = .86 + .14 * Math.sin(t * 1.7); });
    // lontano, contro il cielo, l'ombra di un monte che sorge dal mare
    const monte = new THREE.Mesh(scolpisci(new THREE.ConeGeometry(38, 62, 24, 6), 3.5, .06), new THREE.MeshBasicMaterial({ color: "#1d2638", fog: false }));
    monte.position.set(-70, 26, -470); uscita.add(monte);
  }

  /* ---------- Lucifero (Inf., XXXIV) ---------- */
  const lucifero = new THREE.Group(); mondo.add(lucifero);
  const facce = {};
  {
    const pelle = mat("#ffffff", { vertexColors: true, roughness: .95 });
    // il busto, largo di petto: dall'anca, al centro della Terra, fino al collo
    const prof = [[0, -3.4], [5.2, -2.8], [5.7, 3], [6.1, 10], [6.7, 18], [7.3, 26], [7.9, 32], [8.3, 35.5], [6.8, 38.6], [3.6, 40.4], [0, 41]];
    const pts = []; for (let i = 1; i < prof.length; i++) { const [x0, y0] = prof[i - 1], [x1, y1] = prof[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .9); for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push(new THREE.Vector2(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)); }
    const busto = new THREE.LatheGeometry(pts, 56); busto.scale(1.25, 1, .85); scolpisci(busto, .32, .55, .7, "#4a3d33");
    lucifero.add(new THREE.Mesh(busto, pelle));
    const arto = (a, b, r) => { const o = osso(a, b, r, pelle); o.geometry = scolpisci(o.geometry, .18, .9, .6, "#4a3d33"); return o; };
    // le gambe, sotto il ghiaccio, dentro la caverna
    for (const s of [-1, 1]) {
      lucifero.add(arto(V(s * 3.4, -1.5, 0), V(s * 3.9, -19, .8), 3));
      lucifero.add(arto(V(s * 3.9, -19, .8), V(s * 3.7, -35.5, -.4), 2.5));
      const piede = new THREE.Mesh(scolpisci(new THREE.SphereGeometry(2.4, 14, 10), .2, .9, .5, "#4a3d33"), pelle);
      piede.position.set(s * 3.7, -37.4, 1); piede.scale.set(1, .7, 1.7); lucifero.add(piede);
    }
    // le braccia, appoggiate sul ghiaccio
    for (const s of [-1, 1]) {
      const sp = V(s * 9.6, 35.4, 0), go = V(s * 17, 33, 6.5), ma = V(s * 18.5, G + .9, 13.5);
      lucifero.add(arto(sp, go, 2.4), arto(go, ma, 2));
      const mano = new THREE.Mesh(scolpisci(new THREE.SphereGeometry(2.2, 14, 10), .18, 1, .5, "#4a3d33"), pelle);
      mano.position.copy(ma).add(V(0, -.3, 1.2)); mano.scale.set(1.3, .45, 1.5); lucifero.add(mano);
      for (let k = 0; k < 4; k++) {
        const unghia = new THREE.Mesh(new THREE.ConeGeometry(.28, 1.6, 5), mat("#1b1614"));
        unghia.position.copy(mano.position).add(V((k - 1.5) * .9, -.2, 3)); unghia.rotation.x = Math.PI / 2 + .3; lucifero.add(unghia);
      }
    }
    lucifero.add(arto(V(0, 38, 0), V(0, 43, 0), 3.3));
    const capo = new THREE.Mesh(scolpisci(new THREE.SphereGeometry(5.2, 28, 20), .3, .6, .6, "#2a2320"), pelle); capo.position.y = 46.6; lucifero.add(capo);
    // il vello: ciuffi irsuti su tutto il corpo, giù fino alle anche («di vello in vello giù discese», Inf., XXXIV, 74)
    {
      const n = N(2600), ciuffo = new THREE.InstancedMesh(new THREE.ConeGeometry(.32, 2, 4), mat("#221c19"), n), o = new THREE.Object3D(), nv = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const y = -1 + caso() * 39, a = caso() * Math.PI * 2;
        const r = (5.4 + (y / 38) * 2.6) * (.98 + caso() * .06);
        o.position.set(Math.cos(a) * r * 1.25, y, Math.sin(a) * r * .85);
        nv.set(Math.cos(a) * .6, -.8, Math.sin(a) * .6).normalize();          // i peli pendono in giù, verso fuori
        o.quaternion.setFromUnitVectors(V(0, 1, 0), nv); o.rotateX((caso() - .5) * .5);
        o.scale.setScalar(.7 + caso() * .7); o.updateMatrix(); ciuffo.setMatrixAt(i, o.matrix);
      }
      lucifero.add(ciuffo);
    }
    // le tre facce: vermiglia davanti, tra bianca e gialla a destra, nera a sinistra (Inf., XXXIV, 38-45)
    const dannati = { avanti: "giuda", destra: "cassio", sinistra: "bruto" };
    for (const [chi, giro, colore] of [["avanti", 0, "#6a1c14"], ["destra", -Math.PI / 2, "#a5976f"], ["sinistra", Math.PI / 2, "#141110"]]) {
      const f = new THREE.Group(); f.position.y = 46.4; f.rotation.y = giro; lucifero.add(f); facce[chi] = f;
      const viso = new THREE.Mesh(scolpisci(new THREE.SphereGeometry(4.1, 24, 18), .22, .8, .45, colore), mat("#ffffff", { vertexColors: true, roughness: .85 }));
      viso.position.z = 3.2; viso.scale.set(.95, 1.32, .55); f.add(viso);
      const fronte = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.6), mat(colore)); fronte.position.set(0, 2.35, 4.75); fronte.rotation.x = -.25; f.add(fronte);
      const naso = new THREE.Mesh(new THREE.ConeGeometry(.75, 2, 5), mat(colore)); naso.position.set(0, .35, 5.7); naso.rotation.x = Math.PI / 2 - .35; f.add(naso);
      for (const s of [-1, 1]) {
        const occhio = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 8), new THREE.MeshStandardMaterial({ color: "#2a0905", emissive: "#d24a1e", emissiveIntensity: .3, roughness: .3 }));
        occhio.position.set(s * 1.5, 1.3, 5.45); f.add(occhio);
        const ciglio = new THREE.Mesh(new THREE.BoxGeometry(1.9, .45, .6), mat("#141110")); ciglio.position.set(s * 1.4, 2.1, 5.4); ciglio.rotation.z = s * .35; f.add(ciglio);
      }
      const bocca = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 10), mat("#120707")); bocca.position.set(0, -1.9, 5.15); bocca.scale.set(1.45, .7, .55); f.add(bocca);
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
        const dente = new THREE.Mesh(new THREE.ConeGeometry(.13, .42, 4), mat("#b9ae98")); dente.position.set((k - 3) * .36, -1.9 + s * .42, 5.75); dente.rotation.x = s > 0 ? Math.PI : 0; f.add(dente);
      }
      // i tre traditori maciullati: Giuda col capo dentro e le gambe fuori, Bruto e Cassio col capo di sotto (Inf., XXXIV, 61-67)
      const dannato = new THREE.Group(); dannato.position.set(0, -2, 5.9); f.add(dannato);
      const pallido = mat("#d9cdb8");
      if (chi === "avanti") {
        for (const s of [-1, 1]) {
          const g = new THREE.Group(); g.position.x = s * .13; dannato.add(g);
          const gamba = osso(V(0, 0, 0), V(0, -.25, .78), .085, pallido); g.add(gamba);
          const piede = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), pallido); piede.position.set(0, -.27, .84); piede.scale.set(1, .7, 1.6); g.add(piede);
          g.userData.fase = s > 0 ? 0 : Math.PI;
        }
        animati.push((dt, t) => dannato.children.forEach(g => { g.rotation.x = .35 * Math.sin(t * 3.1 + g.userData.fase); }));
      } else {
        const corpo = osso(V(0, 0, .1), V(0, -.55, .25), .13, pallido); dannato.add(corpo);
        const testa = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), pallido); testa.position.set(0, -.75, .3); dannato.add(testa);
        for (const s of [-1, 1]) dannato.add(osso(V(s * .14, -.12, .12), V(s * .2, -.62, .22), .04, pallido));
        animati.push((dt, t) => { dannato.rotation.z = .12 * Math.sin(t * .9 + giro); });
      }
      dannato.userData.chi = dannati[chi];
      // le ali, due sotto ciascuna faccia: senza penne, di vipistrello (Inf., XXXIV, 46-51)
      const membrana = mat("#251e1c", { side: THREE.DoubleSide, roughness: .8 }), stecca = mat("#1a1513");
      for (const s of [-1, 1]) {
        const perno = new THREE.Group(), batte = new THREE.Group();
        const az = Math.PI / 2 - giro + s * Math.PI / 6;           // l'azimut dell'ala attorno al corpo
        perno.position.set(Math.cos(az) * 6.5, 37.4, Math.sin(az) * 6.5 * .85); perno.rotation.y = -az;
        perno.add(batte); lucifero.add(perno);
        const ala = new THREE.Group(); ala.rotation.x = -Math.PI / 2; batte.add(ala);
        const forma = new THREE.Shape();
        forma.moveTo(0, 1.6); forma.lineTo(11, 6.5); forma.lineTo(23, 9.5); forma.lineTo(36, 4.5);
        forma.quadraticCurveTo(30, -1.5, 28, -9.5); forma.quadraticCurveTo(22.5, -4, 18.5, -12.5);
        forma.quadraticCurveTo(12.5, -5, 9, -11); forma.quadraticCurveTo(5, -3, 0, -4.2); forma.lineTo(0, 1.6);
        ala.add(new THREE.Mesh(new THREE.ShapeGeometry(forma, 10), membrana));
        for (const [a, b] of [[[0, 1.6], [11, 6.5]], [[11, 6.5], [23, 9.5]], [[23, 9.5], [36, 4.5]], [[23, 9.5], [28, -9.5]], [[23, 9.5], [18.5, -12.5]], [[11, 6.5], [9, -11]]])
          ala.add(osso(V(a[0], a[1], 0), V(b[0], b[1], 0), .34, stecca));
        const fase = giro * .3;
        animati.push((dt, t) => { batte.rotation.z = .16 + .3 * Math.sin(t * 1.35 + fase); });
      }
    }
    lucifero.userData.ali = true;
  }
  // «e piangeva con sei occhi, e per tre menti gocciava il pianto e sanguinosa bava» (Inf., XXXIV, 53-54)
  {
    const n = N(240), p = new Float32Array(n * 3), cc = new Float32Array(n * 3), h = Float32Array.from({ length: n }, () => caso()), mento = [];
    lucifero.updateMatrixWorld(true);
    for (const f of Object.values(facce)) mento.push(f.localToWorld(V(0, -3.9, 4.6)));
    for (let i = 0; i < n; i++) { const r = i % 3 === 0; cc[3 * i] = r ? .55 : .8; cc[3 * i + 1] = r ? .08 : .88; cc[3 * i + 2] = r ? .05 : .95; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
    const gocce = new THREE.Points(g, new THREE.PointsMaterial({ size: .34, map: TEX, vertexColors: true, transparent: true, depthWrite: false })); gocce.frustumCulled = false; mondo.add(gocce);
    const cadi = dt => {
      for (let i = 0; i < n; i++) {
        h[i] += dt * .16; if (h[i] > 1) h[i] -= 1;
        const m = mento[i % 3], k = h[i], y = m.y - (m.y - G) * k * k;
        p[3 * i] = m.x + Math.sin(i * 12.9) * .5; p[3 * i + 1] = y; p[3 * i + 2] = m.z + Math.cos(i * 7.3) * .5 + k * 1.4;
      }
      g.attributes.position.needsUpdate = true;
    };
    cadi(0); animati.push(cadi);
  }
  // il vento delle ali, che gela Cocito (Inf., XXXIV, 50-52)
  {
    const n = N(900), p = new Float32Array(n * 3), a = Float32Array.from({ length: n }, () => caso() * Math.PI * 2), r = Float32Array.from({ length: n }, () => 12 + caso() * 140), y = Float32Array.from({ length: n }, () => G + .2 + caso() * caso() * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const vento = new THREE.Points(g, new THREE.PointsMaterial({ color: "#e9f3f8", size: .22, map: TEX, transparent: true, opacity: .55, depthWrite: false })); vento.frustumCulled = false; mondo.add(vento);
    const soffia = dt => {
      for (let i = 0; i < n; i++) {
        r[i] += dt * (10 + (i % 7) * 2.2); if (r[i] > R_LAGO) { r[i] = 12 + caso() * 10; a[i] = caso() * Math.PI * 2; }
        a[i] += dt * .02; p[3 * i] = Math.cos(a[i]) * r[i]; p[3 * i + 1] = y[i]; p[3 * i + 2] = Math.sin(a[i]) * r[i];
      }
      g.attributes.position.needsUpdate = true;
    };
    soffia(0); animati.push(soffia);
  }

  /* ---------- I Giganti attorno al pozzo, dall'ombelico in su fuori dalla ripa (Inf., XXXI) ---------- */
  let manoAnteo = null, anteo = null;
  {
    const pelle = "#6a6058";
    const metti = (chi, az, h = 15) => {
      const u = umano(pelle); u.g.scale.setScalar(h);
      u.g.position.set(Math.cos(az) * 146, G, Math.sin(az) * 146); u.g.rotation.y = Math.PI / 2 - az;      // guardano fuori, verso chi arriva
      u.testa.geometry = scolpisci(new THREE.SphereGeometry(.075, 14, 12), .006, 30); mondo.add(u.g);
      return u;
    };
    // Nembrot, col corno appeso al petto
    const nembrot = metti("Nembrot", Math.PI / 2 - .2);
    nembrot.braccia[0].rotation.z = -.25; nembrot.braccia[1].rotation.z = .35; nembrot.braccia[1].rotation.x = -.5;
    const corno = new THREE.Group(); corno.position.set(.06, .6, .1); nembrot.g.add(corno);
    const ansa = new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 6, 18, Math.PI * 1.2), mat("#d8c79c")); ansa.rotation.z = .6; corno.add(ansa);
    const bocca = new THREE.Mesh(new THREE.ConeGeometry(.03, .06, 10, 1, true), mat("#d8c79c", { side: THREE.DoubleSide })); bocca.position.set(-.06, -.03, 0); corno.add(bocca);
    const cinghia = new THREE.Mesh(new THREE.TorusGeometry(.12, .006, 4, 24), mat("#3b2a1c")); cinghia.position.set(0, .7, 0); cinghia.rotation.set(Math.PI / 2, .5, 0); nembrot.g.add(cinghia);
    // Fialte, incatenato: il braccio sinistro davanti, il destro dietro (Inf., XXXI, 85-90)
    const fialte = metti("Fialte", Math.PI / 2 + .2);
    fialte.braccia[0].rotation.x = -.55; fialte.braccia[0].rotation.z = .5;   // il sinistro, davanti
    fialte.braccia[1].rotation.x = .55; fialte.braccia[1].rotation.z = -.5;   // il destro, dietro
    const ferro = mat("#3d3b39", { metalness: .55, roughness: .45 });
    for (let k = 0; k < 5; k++) { const giro = new THREE.Mesh(new THREE.TorusGeometry(.15 + k * .004, .012, 5, 28), ferro); giro.position.y = .5 + k * .065; giro.rotation.x = Math.PI / 2 + (k % 2 ? .08 : -.08); giro.scale.set(1.25, .85, 1); fialte.g.add(giro); }
    // Anteo, chinato, che posa Dante e Virgilio sul fondo (Inf., XXXI, 130-143)
    anteo = metti("Anteo", Math.PI / 2);
    anteo.testa.position.set(0, .86, .08);
    anteo.braccia[1].rotation.z = .12; anteo.braccia[0].rotation.x = -.3;
    manoAnteo = anteo.braccia[1].userData.mano;
    // gli altri, più lontani nel buio
    for (const az of [Math.PI / 2 - .55, Math.PI / 2 + .6, Math.PI / 2 - 1.1, Math.PI / 2 + 1.2, -Math.PI / 2]) { const u = metti("", az, 14 + caso() * 2); u.braccia[0].rotation.z = -.15; u.braccia[1].rotation.z = .15; }
    etichetta("Nembrot", V(Math.cos(Math.PI / 2 - .2) * 146, G + 16, Math.sin(Math.PI / 2 - .2) * 146), 130);
    etichetta("Fialte", V(Math.cos(Math.PI / 2 + .2) * 146, G + 16, Math.sin(Math.PI / 2 + .2) * 146), 130);
    etichetta("Anteo", V(0, G + 15.5, 147), 130);
  }

  /* ---------- Le anime nel ghiaccio ---------- */
  const livido = new THREE.Color("#5f6c78"), pallido = new THREE.Color("#b8ab96");
  const testa = new THREE.SphereGeometry(.13, 12, 9), corpo = new THREE.CapsuleGeometry(.13, .5, 3, 8);
  const sparsi = (geo, colore, n, posa) => {
    const im = new THREE.InstancedMesh(geo, mat("#ffffff", { flatShading: false, roughness: .7 }), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); posa(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(colore).multiplyScalar(.85 + caso() * .25)); }
    mondo.add(im); return im;
  };
  // metà delle anime attorno al cammino, dove passano i poeti; le altre sparse per tutto il lago
  let conta = 0;
  const inZona = (r0, r1, evita = .9) => {
    let x, z;
    do {
      if (conta++ % 2) { const r = r0 + (r1 - r0) * Math.sqrt(caso()), a = caso() * Math.PI * 2; x = Math.cos(a) * r; z = Math.sin(a) * r; }
      else { z = r0 + (r1 - r0) * caso(); x = (caso() - .5) * 26; }
    } while (Math.abs(x) < evita && z > 0);
    return [x, z];
  };
  // Caina: fitti, la faccia volta in giù, livide (Inf., XXXII, 34-38)
  sparsi(testa, livido, N(420), o => { const [x, z] = inZona(112, 149); o.position.set(x, G + .05, z); o.rotation.set(.9 + caso() * .3, caso() * 6.3, 0, "YXZ"); });
  // i due fratelli, petto con petto, i capelli insieme avvolti
  for (const [x, giro] of [[-1.03, Math.PI / 2], [-.77, -Math.PI / 2]]) { const t = new THREE.Mesh(testa, mat("#56636e")); t.position.set(x, G + .08, 125.8); t.rotation.set(0, giro, .5); mondo.add(t); }
  etichetta("Caina", V(-5, G + 1.2, 128), 40, "zona");
  etichetta("i fratelli Alberti", V(-.9, G + .5, 125.8), 9);
  // Antenora: il capo dritto fuori dal ghiaccio
  sparsi(testa, livido, N(320), o => { const [x, z] = inZona(75, 111.5); o.position.set(x, G + .08, z); o.rotation.set(-.2 + caso() * .3, caso() * 6.3, 0, "YXZ"); });
  { const t = new THREE.Mesh(testa, mat("#6b5f55")); t.position.set(1.5, G + .09, 96.6); t.rotation.x = .4; mondo.add(t); }      // Bocca degli Abati
  etichetta("Antenora", V(-5, G + 1.2, 101), 40, "zona");
  etichetta("Bocca degli Abati", V(1.5, G + .45, 96.6), 9);
  // Ugolino e Ruggieri, due in una buca: «sì che l'un capo a l'altro era cappello» (Inf., XXXII, 125-129)
  {
    const buca = new THREE.Mesh(new THREE.CircleGeometry(.32, 18), mat("#6f8a98", { flatShading: false })); buca.rotation.x = -Math.PI / 2; buca.position.set(-1.2, G + .012, 82.2); mondo.add(buca);
    const ruggieri = new THREE.Mesh(testa, mat("#5d6168")); ruggieri.position.set(-1.2, G + .05, 82.15); mondo.add(ruggieri);
    const ugolino = new THREE.Group(); ugolino.position.set(-1.2, G, 82.42); mondo.add(ugolino);
    const t = new THREE.Mesh(testa, mat("#7a6a5c")); t.position.set(0, .2, .02); ugolino.add(t);
    const spalle = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 8), mat("#4d4a47")); spalle.position.set(0, .07, .14); spalle.scale.set(1.3, .6, .8); ugolino.add(spalle);
    animati.push((dt, tt) => { t.position.y = .19 + .02 * Math.max(0, Math.sin(tt * 2.2)); t.rotation.x = .55 + .1 * Math.sin(tt * 2.2); });
    etichetta("Ugolino e Ruggieri", V(-1.2, G + .65, 82.3), 9);
  }
  // Tolomea: riversi, la faccia in su, le lagrime fatte visiere di cristallo (Inf., XXXIII, 91-99)
  {
    const n = N(240), giaciono = [];
    for (let i = 0; i < n; i++) { const [x, z] = inZona(38.5, 74.5); giaciono.push([x, z, caso() * 6.3]); }
    const capo = ([x, z, a]) => [x + Math.sin(a) * .42, z + Math.cos(a) * .42];
    sparsi(corpo, pallido, n, (o, i) => { const [x, z, a] = giaciono[i]; o.position.set(x, G - .05, z); o.rotation.set(Math.PI / 2, a, 0, "YXZ"); });
    sparsi(testa, pallido, n, (o, i) => { const [x, z] = capo(giaciono[i]); o.position.set(x, G + .0, z); });
    const cristallo = sparsi(new THREE.BoxGeometry(.1, .018, .045), new THREE.Color("#e8f6ff"), n, (o, i) => {
      const [x, z] = capo(giaciono[i]); o.position.set(x, G + .125, z); o.rotation.y = giaciono[i][2];
    });
    cristallo.material = new THREE.MeshStandardMaterial({ color: "#eef8ff", roughness: .05, metalness: .3, emissive: "#9fc3d8", emissiveIntensity: .25 });
    const alb = new THREE.Mesh(corpo, mat("#8f7e68")); alb.position.set(1.4, G - .04, 52.2); alb.rotation.set(Math.PI / 2, .4, 0, "YXZ"); mondo.add(alb);   // frate Alberigo
    const capoA = new THREE.Mesh(testa, mat("#8f7e68")); capoA.position.set(1.4 + Math.sin(.4) * .42, G, 52.2 + Math.cos(.4) * .42); mondo.add(capoA);
    etichetta("Tolomea", V(-5, G + 1.2, 62), 40, "zona");
    etichetta("frate Alberigo", V(1.4, G + .45, 52.2), 9);
  }
  // Giudecca: tutte coperte, chi giace, chi sta erto, chi col capo in giù, chi in arco (Inf., XXXIV, 13-15)
  {
    const n = N(170), pose = [];
    for (let i = 0; i < n; i++) { const [x, z] = inZona(13, 37.5, 0); pose.push([x, z, i % 4, caso() * 6.3]); }
    sparsi(corpo, pallido, n, (o, i) => {
      const [x, z, tipo, a] = pose[i]; o.position.set(x, G - 1.3, z);
      const piega = [Math.PI / 2, 0, Math.PI, .9][tipo];             // giace, sta erto, col capo in giù, in arco
      o.rotation.set(piega, a, 0, "YXZ"); if (tipo === 3) o.position.y = G - 1.6;
    });
    sparsi(testa, pallido, n, (o, i) => {
      const [x, z, tipo, a] = pose[i]; o.position.set(x, G - 1.3, z);
      const d = tipo === 0 ? V(0, 0, .42) : tipo === 2 ? V(0, -.42, 0) : tipo === 3 ? V(0, .2, .38) : V(0, .42, 0);
      d.applyAxisAngle(V(0, 1, 0), a); o.position.add(d); if (tipo === 3) o.position.y -= .3;
    });
    etichetta("Giudecca", V(-5, G + 1.4, 30), 46, "zona");
  }
  etichetta("Lucifero", V(0, 53.5, 0), 150, "grande");
  lucifero.updateMatrixWorld(true);
  etichetta("Giuda", facce.avanti.localToWorld(V(0, -3.2, 6.6)), 30);
  etichetta("Cassio", facce.destra.localToWorld(V(0, -3.4, 6.6)), 30);
  etichetta("Bruto", facce.sinistra.localToWorld(V(0, -3.4, 6.6)), 30);
  etichetta("Il centro della Terra", V(6.4, -.2, 0), 14, "grande");
  etichetta("La natural burella", burella.getPointAt(.06).add(V(0, -1.2, 0)), 14);

  /* ---------- I due poeti ---------- */
  const coppia = poeti(); scena.add(coppia);

  /* ---------- Nomi ---------- */
  function etichetta(testo, pos, d = 40, classe = "") { ETICHETTE.push({ testo, pos, d, classe, el: null, ultimo: "" }); }

  /* ---------- Interfaccia: poca, come al cinema ---------- */
  const box = document.querySelector("#tre");
  const ui = document.createElement("div"); ui.className = "cocito"; ui.hidden = true;
  ui.innerHTML = `
    <div class="cocito-etichette" aria-hidden="true"></div>
    <div class="cocito-azioni">
      <button class="dore">Incisione di Doré</button>
      <button class="nomi" aria-pressed="false">Nomi</button>
      <button class="mappa">Mappa 3D</button>
    </div>
    <div class="cocito-velo"></div>`;
  box.append(ui);
  const $u = s => ui.querySelector(s);
  const schermo = schermoFilm(ui, { tocco: matchMedia("(pointer: coarse)").matches });
  schermo.el.hidden = false;
  let mostraNomi = false;           // il film scorre senza nomi; il docente può accenderli
  $u(".nomi").addEventListener("click", e => { mostraNomi = !mostraNomi; e.currentTarget.setAttribute("aria-pressed", mostraNomi); sveglia(); });
  $u(".mappa").addEventListener("click", () => esci());
  $u(".dore").addEventListener("click", () => { const c = CHIAVI[corrente]; U.apriCanto(0, c.canto, c.luogo, true); });
  for (const e of ETICHETTE) {
    e.el = document.createElement("div"); e.el.className = "tre-etichetta cocito-nome " + e.classe; e.el.textContent = e.testo; e.el.hidden = true;
    $u(".cocito-etichette").append(e.el);
  }

  /* ---------- I punti delle tappe, nel mondo (prima o dopo la capriola) ---------- */
  const controlli = new OrbitControls(camera, renderer.domElement);
  Object.assign(controlli, { enableDamping: true, dampingFactor: .08, rotateSpeed: .55, zoomSpeed: 1, enablePan: false, enabled: false, minDistance: .3, maxDistance: 40 });
  let attivo = false;
  const _w = new THREE.Vector3();
  function nelMondo(t, chiave, capo) {
    const salva = mondo.rotation.x; mondo.rotation.x = capo ? Math.PI : 0; mondo.updateMatrixWorld(true);
    let p;
    if (t.tubo != null) {
      const k = chiave === "mira" ? t.tubo + .03 : t.tubo + (chiave === "poeti" ? .012 : 0);
      p = burella.getPointAt(Math.min(1, k)); if (chiave === "poeti") p.y += 1.15; else if (chiave === "occhio") p.y -= .3;
      p = mondo.localToWorld(p);
    } else if (t.spazio === "uscita") p = uscita.localToWorld(V(...t[chiave]));
    else if (t[chiave] === "mano") p = manoAnteo.getWorldPosition(new THREE.Vector3()).add(V(0, .1, 0));
    else if (chiave === "poeti" && !t.poeti) {
      // i poeti stanno di lato, appena oltre ciò che si guarda: così non coprono la scena
      const o = V(...t.occhio), m = V(...t.mira), d = m.clone().sub(o).setY(0).normalize();
      p = mondo.localToWorld(m.addScaledVector(V(-d.z, 0, d.x), 1.5).addScaledVector(d, .35).setY(G));
    }
    else p = mondo.localToWorld(V(...t[chiave]));
    mondo.rotation.x = salva; mondo.updateMatrixWorld(true);
    return p;
  }

  /* ---------- Anteo che posa i poeti sul ghiaccio e si rialza «come albero in nave» (Inf., XXXI, 130-145) ----------
     tre pose: con i poeti in mano, chinato fino al fondo, di nuovo ritto */
  // si volta dal lato dei poeti che arrivano verso il lago, e lì si china
  const POSE = [{ giro: 0, chino: 0, braccio: -1.4, busto: .1 }, { giro: Math.PI, chino: .75, braccio: -.2, busto: .3 }, { giro: Math.PI, chino: 0, braccio: -.1, busto: 0 }];
  anteo.g.rotation.order = "YXZ";
  function posaAnteo(a, b, k) {
    const A = POSE[a], B = POSE[b], l = (x, y) => x + (y - x) * k;
    anteo.g.rotation.y = l(A.giro, B.giro); anteo.g.rotation.x = l(A.chino, B.chino); anteo.braccia[1].rotation.x = l(A.braccio, B.braccio); anteo.busto.rotation.x = l(A.busto, B.busto);
    anteo.g.updateMatrixWorld(true);
  }
  const _m = new THREE.Vector3();
  posaAnteo(1, 1, 0); const giu = manoAnteo.getWorldPosition(new THREE.Vector3());
  const posato = V(giu.x, G, giu.z);                  // dove i poeti toccano il ghiaccio
  posaAnteo(0, 0, 0);

  /* ---------- La rotaia del film: dai Giganti alle stelle, senza fermate obbligate ----------
     breve: i Giganti e Anteo, gli incontri di Cocito, Lucifero, la capriola, la burella e le stelle */
  const T = id => TAPPE.find(t => t.id === id);
  const CHIAVI = [];
  const metti = (tp, d, extra = {}) => {
    const capo = !!tp.capovolto;
    CHIAVI.push({ p: nelMondo(tp, "occhio", capo), t: nelMondo(tp, "mira", capo), poeti: nelMondo(tp, "poeti", capo), theta: capo ? Math.PI : 0, d, canto: tp.canto, luogo: tp.luogo, luce: .6, ...extra });
  };
  const via = (xyz, d, rif, extra = {}) => CHIAVI.push({ p: V(...xyz), t: null, poeti: null, theta: 0, d, canto: rif.canto, luogo: rif.luogo, luce: .6, ...extra });
  metti(T("giganti"), 4.5, { titolo: ["Inferno · Canto XXXI", "Il pozzo dei Giganti"] });
  // Anteo si china e posa i poeti; l'occhio scende con loro sul ghiaccio
  CHIAVI.push({ p: V(posato.x + 13, G + 6, posato.z - 13), t: posato.clone().setY(G + 2), poeti: posato.clone(), theta: 0, d: 3, canto: 31, luogo: "inf-giganti", luce: .6 });
  metti(T("caina"), 3, { titolo: ["Canto XXXII", "Caina"] });
  metti(T("antenora"), 2.5, { titolo: ["Canto XXXII", "Antenora"] });
  metti(T("ugolino"), 3.5, { titolo: ["Canto XXXIII", "Il conte Ugolino"], verso: "v-inf-33-75" });
  metti(T("tolomea"), 2.5, { titolo: ["Canto XXXIII", "Tolomea"] });
  metti(T("giudecca"), 3.5, { titolo: ["Canto XXXIV", "Giudecca"] });
  VIE[5].forEach((p, i) => via(p, 1.4, T("giudecca"), { luce: i ? 2.2 : 1 }));
  metti(T("centro"), 1.8, { titolo: ["", "Il centro della Terra"], luce: 2.2 });
  // la capriola: l'occhio resta fermo, il mondo gira attorno ai poeti
  { const c = CHIAVI[CHIAVI.length - 1]; CHIAVI.push({ ...c, p: c.p.clone(), t: c.t.clone(), poeti: c.poeti.clone(), theta: Math.PI, d: 2.2, titolo: null, luogo: "inf-burella" }); }
  metti(T("gambe"), 2, { luce: 2.2, verso: "s-capriola" });
  for (let t = .012, primo = true; t < .985; t += .05, primo = false) {
    metti({ tubo: t, capovolto: true, canto: 34, luogo: "inf-burella" }, .2, { luce: 3.2, ...(primo ? { titolo: ["", "La natural burella"] } : {}) });
  }
  metti({ spazio: "uscita", occhio: [0, 1.4, .6], mira: [0, 8, -20], poeti: [1, 0, 1.6], capovolto: true, canto: 34, luogo: "inf-burella" }, 1.5, { luce: 1 });
  metti(T("stelle"), 0, { titolo: ["", "A riveder le stelle"], verso: "v-inf-34-139", luce: 1 });
  // le vie intermedie guardano dove si va; i poeti vi passano a metà strada
  for (let i = 0; i < CHIAVI.length; i++) {
    const c = CHIAVI[i]; if (c.t && c.poeti) continue;
    let a = i - 1; while (!CHIAVI[a].poeti) a--;
    let b = i + 1; while (!CHIAVI[b].poeti) b++;
    const k = (i - a) / (b - a);
    c.t ||= CHIAVI[a].t.clone().lerp(CHIAVI[b].t, k);
    c.poeti ||= CHIAVI[a].poeti.clone().lerp(CHIAVI[b].poeti, k);
  }
  const rotaia = new Rotaia(CHIAVI);
  const viaPoeti = new THREE.CatmullRomCurve3(CHIAVI.map(c => c.poeti), false, "centripetal");
  const dolce = k => (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  let corrente = -1, finito = false;
  // a ogni passo: la capriola, i poeti, la luce, i titoli e il canto del pulsante rosso
  function accorda(w) {
    const a = CHIAVI[w.i], b = CHIAVI[Math.min(w.i + 1, CHIAVI.length - 1)];
    mondo.rotation.x = a.theta + (b.theta - a.theta) * dolce(w.k); mondo.updateMatrixWorld(true);
    viaPoeti.getPoint(w.u, coppia.position);
    // Anteo: chinandosi tiene i poeti in mano e li cala fino al ghiaccio, poi si rialza
    if (w.i === 0) {
      const k = dolce(w.k); posaAnteo(0, 1, k);
      manoAnteo.getWorldPosition(_m); coppia.position.copy(_m).lerp(posato, k * k); coppia.position.y += .1 * (1 - k);
    } else posaAnteo(1, 2, w.i === 1 ? dolce(Math.min(1, w.k * 1.6)) : 1);
    const d = _w.copy(controlli.target).sub(coppia.position); coppia.rotation.set(0, Math.atan2(d.x, d.z), 0);
    lanterna.intensity = a.luce + (b.luce - a.luce) * w.k;
    schermo.progresso(w.u);
    if (w.i !== corrente) {
      corrente = w.i;
      if (a.titolo) schermo.titolo(...a.titolo);
      if (a.verso) schermo.sottotitolo(U.verso(a.verso));
      $u(".dore").hidden = !U.conDoreNelCanto(0, a.canto, a.luogo);
      document.querySelector("#tre-d .chiudi").textContent = `Alle tavole · Inf. ${romano(a.canto)}`;
      document.querySelector("#tre-d").title = `Torna alle tavole, al canto ${romano(a.canto)} dell'Inferno`;
    }
  }
  const film = guida({ rotaia, camera, controlli, sveglia, aggiorna: accorda });
  const comandi = tieniPremuto({ tela: renderer.domElement, attivo: () => attivo && !U.occupato(), cambia: v => { if (v) schermo.partito(); film.verso(v); } });
  comandi.pulsante(schermo.$(".avanti"), 1); comandi.pulsante(schermo.$(".indietro"), -1);

  function velo(su) { $u(".cocito-velo").classList.toggle("pieno", su); return new Promise(r => setTimeout(r, RIDOTTO ? 30 : 520)); }
  // le frecce saltano da un capitolo all'altro (con una dissolvenza)
  async function capitolo(dir) {
    const capi = CHIAVI.map((c, i) => c.titolo ? i : -1).filter(i => i >= 0);
    const ora = rotaia.dove(film.stato.tempo).i;
    const j = dir > 0 ? capi.find(i => i > ora) : [...capi].reverse().find(i => rotaia.tempoDi(i) < film.stato.tempo - 1.5);
    if (j == null) return;
    comandi.ferma(); await velo(true);
    corrente = -1; film.vai(rotaia.tempoDi(j)); controlli.update(); sveglia(400);
    await velo(false);
  }

  /* ---------- Disegno ---------- */
  const _e = new THREE.Vector3();
  let W = 1, H = 1;
  function posaEtichette() {
    for (const e of ETICHETTE) {
      let vis = mostraNomi && !film.stato.verso;
      if (vis) {
        mondo.localToWorld(_e.copy(e.pos));
        vis = _e.distanceTo(camera.position) < e.d;
        if (vis) { _e.project(camera); vis = _e.z < 1 && Math.abs(_e.x) < 1.02 && Math.abs(_e.y) < 1.02; }
        if (vis) { const t = `translate(${((_e.x + 1) / 2 * W).toFixed(0)}px,${((1 - _e.y) / 2 * H).toFixed(0)}px) translate(-50%,-50%)`; if (t !== e.ultimo) { e.el.style.transform = t; e.ultimo = t; } }
      }
      if (e.el.hidden === vis) e.el.hidden = !vis;
    }
  }
  let tempo = 0;
  return {
    scena, camera, controlli, film, rotaia, CHIAVI,
    get attivo() { return attivo; },
    // il canto e il luogo del punto del film in cui ci si trova
    dove() { const c = CHIAVI[Math.max(0, rotaia.dove(film.stato.tempo).i)]; return { canto: c.canto, luogo: c.luogo }; },
    passo(dt, ambiente) {
      if (ambiente) { tempo += dt; for (const f of animati) f(dt, tempo); }
      film.passo(dt);
      // in fondo al film: le stelle, poi si esce sulla spiaggia del Purgatorio
      if (film.fine && film.stato.verso > 0 && !finito) { finito = true; setTimeout(() => { if (attivo && film.fine) esci("purgatorio"); else finito = false; }, 2600); }
    },
    disegna() { renderer.render(scena, camera); posaEtichette(); },
    ridimensiona(w, h) { W = w; H = h; camera.aspect = w / h; camera.fov = camera.aspect < 1 ? Math.min(75, 50 / Math.pow(camera.aspect, .45)) : 50; camera.updateProjectionMatrix(); },
    attiva(luogo, canto) {
      attivo = true; finito = false; ui.hidden = false; box.classList.add("in-cocito"); document.body.classList.add("in-cocito");
      // si comincia dal capitolo del luogo cliccato (o del canto in cui è Dante)
      let i = CHIAVI.findIndex(c => c.titolo && c.luogo === luogo && (!canto || c.canto >= canto));
      if (i < 0) i = CHIAVI.findIndex(c => c.luogo === luogo); if (i < 0) i = 0;
      if (luogo === "inf-burella") i = CHIAVI.findIndex(c => c.verso === "s-capriola");
      corrente = -1; film.vai(rotaia.tempoDi(i)); controlli.enabled = true; controlli.update(); sveglia(600);
    },
    disattiva() {
      attivo = false; comandi.ferma(); schermo.pulisci(); ui.hidden = true; controlli.enabled = false; box.classList.remove("in-cocito"); document.body.classList.remove("in-cocito");
      document.querySelector("#tre-d .chiudi").textContent = "Chiudi il 3D"; document.querySelector("#tre-d").title = "Esplora l'universo di Dante in tre dimensioni";
    },
    avanti() { capitolo(1); }, indietro() { capitolo(-1); },
    velo
  };
}
