/* L'universo di Dante — il cammino come un film.
   Una rotaia di fotogrammi chiave (posizione dell'occhio, punto guardato, durata fino al successivo):
   finché si tiene premuto lo spazio (o il dito sullo schermo) la vista scorre in avanti; lasciando si ferma,
   e da fermi ci si guarda attorno trascinando. Maiuscolo + spazio, o il pulsante ‹, torna indietro. */
import * as THREE from "../lib/three/three.module.js";

export class Rotaia {
  // chiavi: [{ p: Vector3, t: Vector3, d: secondi fino alla chiave seguente, ...altro }]
  constructor(chiavi) {
    // due chiavi nello stesso punto (una pausa, una capriola) farebbero impazzire la curva: le si scosta di un soffio
    for (let i = 1; i < chiavi.length; i++) if (chiavi[i].p.distanceTo(chiavi[i - 1].p) < 1e-5) chiavi[i].p = chiavi[i].p.clone().addScalar(1e-4);
    this.chiavi = chiavi;
    this.cp = new THREE.CatmullRomCurve3(chiavi.map(c => c.p), false, "centripetal");
    this.ct = new THREE.CatmullRomCurve3(chiavi.map(c => c.t), false, "catmullrom", .3);
    this.inizio = []; let s = 0;
    for (const c of chiavi) { this.inizio.push(s); s += c.d || 0; }
    this.durata = this.inizio[this.inizio.length - 1];
  }
  dove(tempo) {
    const n = this.chiavi.length; tempo = THREE.MathUtils.clamp(tempo, 0, this.durata);
    let i = 0; while (i < n - 2 && this.inizio[i + 1] <= tempo) i++;
    const d = this.chiavi[i].d || 1e-6, k = THREE.MathUtils.clamp((tempo - this.inizio[i]) / d, 0, 1);
    return { i, k, u: (i + k) / (n - 1) };
  }
  posa(tempo, occhio, mira) {
    const w = this.dove(tempo);
    this.cp.getPoint(w.u, occhio); this.ct.getPoint(w.u, mira);
    return w;
  }
  tempoDi(i) { return this.inizio[Math.max(0, Math.min(i, this.inizio.length - 1))]; }
}

/* Il «tieni premuto»: tastiera, dito o mouse sulla tela, pulsanti a schermo.
   cambia(verso) riceve 1 (avanti), −1 (indietro) o 0 (fermo). */
export function tieniPremuto({ tela, attivo, cambia }) {
  let tasto = 0, dito = 0, bottone = 0, timer = null, partenza = null, ultimo = 0;
  const aggiorna = () => { const v = tasto || bottone || dito; if (v !== ultimo) { ultimo = v; cambia(v); } };
  const ferma = () => { tasto = dito = bottone = 0; clearTimeout(timer); partenza = null; aggiorna(); };
  addEventListener("keydown", e => {
    if (e.code !== "Space" || !attivo()) return;
    if (e.target.closest?.("input, textarea")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat || !tasto) { tasto = e.shiftKey ? -1 : 1; aggiorna(); }
  }, true);
  addEventListener("keyup", e => { if (e.code !== "Space" || !tasto) return; e.preventDefault(); tasto = 0; aggiorna(); }, true);
  addEventListener("blur", ferma);
  // tenere fermo il dito (o il mouse) un attimo fa partire il film; muoverlo subito vuol dire guardarsi attorno
  tela.addEventListener("pointerdown", e => {
    if (!attivo() || e.button > 0 || !e.isPrimary) return;
    partenza = [e.clientX, e.clientY]; clearTimeout(timer);
    timer = setTimeout(() => { if (partenza) { dito = 1; aggiorna(); } }, 260);
  });
  tela.addEventListener("pointermove", e => {
    if (partenza && !dito && Math.hypot(e.clientX - partenza[0], e.clientY - partenza[1]) > 9) { clearTimeout(timer); partenza = null; }
  });
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) tela.addEventListener(t, () => { clearTimeout(timer); partenza = null; if (dito) { dito = 0; aggiorna(); } });
  tela.addEventListener("contextmenu", e => { if (attivo()) e.preventDefault(); });
  return {
    // un pulsante da tenere premuto
    pulsante(el, verso) {
      const giu = e => { e.preventDefault(); bottone = verso; aggiorna(); el.setPointerCapture?.(e.pointerId); };
      const su = () => { if (bottone === verso) { bottone = 0; aggiorna(); } };
      el.addEventListener("pointerdown", giu);
      for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(t, su);
      el.addEventListener("contextmenu", e => e.preventDefault());
    },
    ferma,
    get premuto() { return ultimo !== 0; }
  };
}

/* La guida del film: muove l'occhio lungo la rotaia; da fermi lascia girare attorno al punto guardato.
   Ripartendo, la vista torna dolcemente sulla rotaia. */
export function guida({ rotaia, camera, controlli, sveglia, aggiorna }) {
  const P = new THREE.Vector3(), T = new THREE.Vector3(), dP = new THREE.Vector3(), dT = new THREE.Vector3();
  const stato = { tempo: 0, verso: 0, rientro: 1, rotaia };
  function applica() {
    const w = stato.rotaia.posa(stato.tempo, P, T);
    const k = 1 - stato.rientro;          // quanto resta dello scarto lasciato dallo sguardo libero
    camera.position.copy(P).addScaledVector(dP, k * k); controlli.target.copy(T).addScaledVector(dT, k * k);
    camera.lookAt(controlli.target);
    aggiorna?.(w, stato);
    return w;
  }
  return {
    stato,
    vai(tempo) { stato.tempo = THREE.MathUtils.clamp(tempo, 0, stato.rotaia.durata); stato.rientro = 1; dP.set(0, 0, 0); dT.set(0, 0, 0); return applica(); },
    verso(v) {
      if (v && !stato.verso) {
        // si riparte: lo scarto tra la vista attuale e la rotaia si riassorbe in poco più di mezzo secondo
        stato.rotaia.posa(stato.tempo, P, T);
        dP.copy(camera.position).sub(P); dT.copy(controlli.target).sub(T); stato.rientro = 0;
      }
      stato.verso = v; controlli.enabled = !v;
      if (!v) controlli.update();
      sveglia(300);
    },
    passo(dt) {
      if (!stato.verso) return null;
      stato.tempo = THREE.MathUtils.clamp(stato.tempo + dt * stato.verso, 0, stato.rotaia.durata);
      stato.rientro = Math.min(1, stato.rientro + dt / .6);
      sveglia(200);
      return applica();
    },
    get fine() { return stato.tempo >= stato.rotaia.durata - 1e-3; }
  };
}

/* Lo schermo del film: un titolo di capitolo che compare e svanisce, i versi come sottotitoli,
   la barra di avanzamento con i pulsanti da tenere premuti, e una riga d'aiuto che sparisce alla prima partenza. */
export function schermoFilm(contenitore, { tocco = false, classe = "" } = {}) {
  const el = document.createElement("div"); el.className = "film " + classe; el.hidden = true;
  el.innerHTML = `
    <div class="film-titolo" aria-live="polite"><p class="sopra"></p><h2 class="nome"></h2></div>
    <div class="film-sottotitolo" aria-live="polite"><p class="versi"></p><p class="citazione"></p></div>
    <div class="film-barra">
      <button class="indietro" title="Tieni premuto per tornare indietro" aria-label="Tieni premuto per tornare indietro">‹</button>
      <div class="avanzamento" aria-hidden="true"><span></span></div>
      <button class="avanti" title="Tieni premuto per andare avanti" aria-label="Tieni premuto per andare avanti">›</button>
    </div>
    <p class="film-aiuto">${tocco ? "Tieni premuto lo schermo per andare avanti" : "Tieni premuto lo spazio per andare avanti · Maiusc + spazio per tornare indietro"}</p>`;
  contenitore.append(el);
  const $ = s => el.querySelector(s), esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  let tT = null, tS = null;
  return {
    el, $,
    titolo(sopra, nome, ms = 4200) {
      $(".sopra").textContent = sopra || ""; $(".nome").textContent = nome || "";
      $(".film-titolo").classList.add("visibile"); clearTimeout(tT);
      tT = setTimeout(() => $(".film-titolo").classList.remove("visibile"), ms);
    },
    sottotitolo(v, ms = 8000) {
      clearTimeout(tS);
      if (!v) { $(".film-sottotitolo").classList.remove("visibile"); return; }
      $(".versi").innerHTML = v.versi.map(esc).join("<br>"); $(".citazione").textContent = v.citazione;
      $(".film-sottotitolo").classList.add("visibile");
      tS = setTimeout(() => $(".film-sottotitolo").classList.remove("visibile"), ms);
    },
    progresso(u) { $(".avanzamento span").style.width = (u * 100).toFixed(2) + "%"; },
    partito() { el.classList.add("partito"); },
    pulisci() { clearTimeout(tT); clearTimeout(tS); $(".film-titolo").classList.remove("visibile"); $(".film-sottotitolo").classList.remove("visibile"); }
  };
}
