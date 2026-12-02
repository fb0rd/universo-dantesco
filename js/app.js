/* L'universo di Dante
   Apertura (copertina → cerchi d'oro → Figura universale), tavole di Caetani,
   cammino guidato con le frecce (↓ si scende nell'Inferno, ↑ si sale dopo il centro della Terra),
   pagine con le incisioni di Doré (← → di tavola in tavola), capriola al centro della Terra. */
(() => {
  "use strict";
  const OSD = OpenSeadragon;
  const RIDOTTO = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STRETTO = matchMedia("(max-width: 700px), (max-height: 500px)").matches;
  const T = s => (RIDOTTO ? 0.05 : s);              // durate in secondi
  const attendi = ms => new Promise(r => setTimeout(r, RIDOTTO ? 0 : ms));
  const $ = s => document.querySelector(s);
  // attende la fine di una transizione CSS (con un limite, per sicurezza)
  const finoA = (el, ms) => new Promise(ok => {
    if (RIDOTTO) return setTimeout(ok, 320);
    const t = setTimeout(ok, ms);
    el.addEventListener("transitionend", function f(e) { if (e.target === el) { clearTimeout(t); el.removeEventListener("transitionend", f); ok(); } });
  });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rubrica = s => `<span class="capolettera">${esc(s[0])}</span>${esc(s.slice(1))}`;

  /* ---------- Scene: una per tavola (coordinate in pixel nativi) ---------- */
  const SCENE = {
    copertina: { dzi: "copertina", copertina: true },
    universo: { dzi: "universo", regno: "" },
    "inferno-pianta": { dzi: "inferno-pianta", regno: "Inferno", viste: true },
    "inferno-sezione": { dzi: "inferno-sezione", regno: "Inferno", viste: true },
    purgatorio: { dzi: "purgatorio", regno: "Purgatorio" },
    paradiso: { dzi: "paradiso", regno: "Paradiso" }
  };

  // Copertina: piatto anteriore e cerchi d'oro
  const CERCHI = { c: [3434, 987], r: 420 };

  // Personaggi fermi sulle tavole: Catone, custode alle pendici del Purgatorio (Purg., I-II)
  // Caronte con le anime sull'Acheronte (Inf., III); l'angelo nocchiero col vasello delle anime (Purg., II)
  // e i custodi e le scene chiave di ogni regno, accanto al loro luogo (luogo + scarto in pixel della tavola)
  const FERMI = {
    purgatorio: [{ chi: "catone", pos: [2050, 4010] }, { chi: "nocchiero", pos: [1000, 4330], tel: [2300, 4330] },
      // a destra del monte ci sono le colonne di testo di Caetani: i personaggi stanno sul fianco sinistro
      { chi: "portiere", luogo: "pur-porta", d: [-240, 40] },
      { chi: "superbo", luogo: "pur-c1", d: [-1250, 40] }, { chi: "matelda", luogo: "pur-eden", d: [-460, 70] }],
    "inferno-pianta": [{ chi: "caronte", pos: [2102, 1612] },
      // sulla pianta i cerchi sono fitti: i custodi stanno sul margine, ciascuno allineato al suo cerchio
      { chi: "minosse", luogo: "inf-c2", margine: [2120, -.05] }, { chi: "cerbero", luogo: "inf-c3", margine: [2130, 0] }, { chi: "pluto", luogo: "inf-c4", margine: [2120, .08] },
      { chi: "furie", luogo: "inf-dite", margine: [2250, .2] }, { chi: "gerione", luogo: "inf-burrato", margine: [2250, -.22], lato: 1 },
      { chi: "ulisse", luogo: "inf-b8", d: [-190, 30] }],
    "inferno-sezione": [{ chi: "caronte", pos: [2300, 1345] },
      { chi: "minosse", luogo: "inf-c2", d: [-230, 40] }, { chi: "cerbero", luogo: "inf-c3", d: [-260, 120] },
      { chi: "gerione", luogo: "inf-burrato", d: [330, 40] }, { chi: "lucifero", luogo: "inf-giudecca", d: [0, 470] }],
    paradiso: [{ chi: "aquila", luogo: "par-giove", d: [360, 40] }]
  };

  // Tavola II di Caetani, «Ordinamento delle materie del trattato morale contenuto nell'Inferno»:
  // altezza (in pixel dell'originale, 1536×1105) della riga di ciascun canto
  const MORALE = {
    url: "img/caetani-ordinamento-morale-inferno.jpg", W: 1536, H: 1105, x: 908,
    righe: [150, 167, 184, 202, 219, 237, 254, 271, 289, 307, 323, 357, 400, 427, 444, 469, 504, 540, 564, 590,
      630, 667, 684, 703, 728, 755, 772, 799, 823, 839, 857, 894, 934, 962]
  };

  // La «manicula» dei margini dei codici: la mano che indica il canto
  const MANICULA = `<svg class="manicula" viewBox="0 0 60 30" width="60" height="30" aria-hidden="true">
    <path d="M1 7h9v16H1z" fill="#f1e8d6" stroke="#5a1a10" stroke-width="1.4"/><path d="M4 7v16M7 7v16" stroke="#5a1a10" stroke-width=".8"/>
    <path d="M10 8 Q14 4.5 21 5.5 L52 6.5 Q57 7 57 10 Q57 13 52 13.2 L31 13.4 Q34 15 33.5 17.5 Q33 20 30 20.5 Q31.5 23 28.5 25 L15 25 Q11.5 24.5 10 22Z"
      fill="#9e2a1b" stroke="#5a1a10" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M22 13.4 H31 M21 20.3 H30 M47 7 Q49 10 47 12.8" fill="none" stroke="#5a1a10" stroke-width="1"/></svg>`;

  const CANTICHE = [
    { id: "Inferno", breve: "Inf.", canti: 34 },
    { id: "Purgatorio", breve: "Purg.", canti: 33 },
    { id: "Paradiso", breve: "Par.", canti: 33 }
  ];

  /* Dati: aree tarate (fase 3), luoghi e cammino (fase 2), Doré e versi (fase 4) */
  let AREE = {}, CAMMINI = {}, SOSTE = {}, PERNI = {};
  let LUOGHI = {}, ORDINE_LUOGHI = [], CAMMINO = { tappe: [], giorni: {} }, DORE = [], VERSI = { versi: [], servizio: [] };
  // La sequenza del poema: le incisioni di Doré in ordine di canto e di verso, e una voce per ogni luogo senza incisione
  let SEQ = [], I_BURELLA = 0;
  const NS = "http://www.w3.org/2000/svg";

  const stato = { scena: "copertina", aperto: false, inTransizione: false, viaggio: null, i: 0, capovolta: false };
  const visori = {};

  /* ---------- Numeri romani ---------- */
  const romano = n => { let s = ""; for (const [v, r] of [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { s += r; n -= v; } return s; };
  const daRomano = r => { const m = { I: 1, V: 5, X: 10, L: 50 }; let n = 0; for (let i = 0; i < r.length; i++) { const a = m[r[i]], b = m[r[i + 1]] || 0; n += a < b ? -a : a; } return n; };
  const cantoDi = cit => { const m = /^(\w+)\., ([IVXL]+)/.exec(cit); return m ? [m[1], m[2]] : []; };
  const indiceCantica = c => CANTICHE.findIndex(x => x.breve.startsWith(c) || x.id === c);

  /* ---------- Creazione dei visori ---------- */
  function opzioni(cop) {
    return {
      showNavigationControl: false,
      drawer: "canvas",
      animationTime: T(1.1),
      blendTime: 0.25,
      springStiffness: 6.5,
      maxZoomPixelRatio: 1.6,
      minZoomImageRatio: cop ? 0.5 : 0.85,
      visibilityRatio: cop ? 0.2 : 0.7,
      constrainDuringPan: true,
      mouseNavEnabled: !cop,
      gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true },
      // sul telefono i margini attorno alla tavola si stringono: lo schermo è poco
      viewportMargins: cop ? {} : STRETTO ? { top: 44, bottom: 64, left: 6, right: 6 } : { top: 64, bottom: 96, left: 56, right: 56 },
      crossOriginPolicy: false,
      immediateRender: false
    };
  }
  // Le frecce della tastiera guidano il cammino, non spostano la tavola
  const FRECCE = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  const senzaFrecce = viewer => viewer.addHandler("canvas-key", e => { if (FRECCE.includes(e.originalEvent.key)) e.preventDefaultAction = true; });

  function prepara(nome) {
    if (visori[nome]) return visori[nome];
    const conf = SCENE[nome];
    const div = document.createElement("section");
    div.className = "scena" + (conf.copertina ? " copertina" : "");
    div.id = "scena-" + nome;
    div.setAttribute("aria-label", conf.regno || (conf.copertina ? "Copertina" : "Figura universale della Divina Commedia"));
    const ombra = document.createElement("div"); ombra.className = "ombra";
    const el = document.createElement("div"); el.className = "visore";
    const svg = document.createElementNS(NS, "svg"); svg.classList.add("disegno");
    div.append(ombra, el, svg);
    const v = { nome, conf, div, el, svg, ombra, segno: null, fermi: [], W: 0, H: 0, posSegno: null };
    if (conf.copertina) ombra.remove();
    else {
      v.segno = creaSegno();
      div.append(v.segno);
      for (const f of FERMI[nome] || []) {
        const el2 = document.createElement("div"); el2.className = "fermo" + (f.chi === "caronte" || f.chi === "nocchiero" ? " barca" : "");
        const g = FIGURE.singolo(f.chi);
        el2.innerHTML = g.svg; el2.title = g.nome; el2.setAttribute("role", "img"); el2.setAttribute("aria-label", g.nome);
        const q = SOSTE[f.luogo]?.[nome];
        let pos = f.pos || (q && f.d && [q[0] + f.d[0], q[1] + f.d[1]]);
        if (q && f.margine) { const C = [2410, 3345], a = Math.atan2(q[1] - C[1], q[0] - C[0]) + f.margine[1]; pos = [C[0] + Math.cos(a) * f.margine[0], C[1] + Math.sin(a) * f.margine[0] + 150]; }
        // sul telefono la tavola si guarda da vicino: lontano dal suo luogo il personaggio uscirebbe dallo schermo,
        // o finirebbe accanto alla sosta sbagliata. Lì sta proprio sulla sua sosta, appena di fianco ai due poeti.
        if (STRETTO && q && !(f.d && !f.d[0])) {
          pos = q; const lato = f.lato ?? (f.d ? Math.sign(f.d[0]) : -1);
          const largo = +el2.querySelector("svg")?.getAttribute("width") || 50;
          el2.style.setProperty("--dx", lato * (34 + largo / 2) + "px"); el2.classList.add("accanto");
        }
        if (STRETTO && f.tel) pos = f.tel;
        if (!pos) continue;
        div.append(el2); v.fermi.push({ el: el2, pos });
      }
    }
    $("#palcoscenico").append(div);

    const viewer = OSD({ element: el, tileSources: "tasselli/" + conf.dzi + ".dzi", ...opzioni(conf.copertina) });
    senzaFrecce(viewer);
    Object.assign(v, { viewer });
    v.pronto = new Promise(ok => viewer.addHandler("open", () => {
      const s = viewer.world.getItemAt(0).getContentSize();
      v.W = s.x; v.H = s.y;
      svg.setAttribute("viewBox", `0 0 ${v.W} ${v.H}`);
      viewer.addHandler("update-viewport", () => allinea(v));
      viewer.addHandler("resize", () => allinea(v));
      if (AREE[nome]) preparaAree(v);
      if (CAMMINI[nome]) {
        v.filo = document.createElementNS(NS, "polyline"); v.filo.classList.add("filo");
        svg.append(v.filo);
      }
      allinea(v);
      if (stato.viaggio) posaSegno(v);
      ok(v);
    }));
    visori[nome] = v;
    return v;
  }

  // Il segnaposto: le figure, e sopra e sotto le frecce del cammino
  const CHEVRON = d => `<svg viewBox="0 0 24 14" width="30" height="17" aria-hidden="true"><path d="${d}"/></svg>`;
  function creaSegno() {
    const s = document.createElement("div"); s.className = "segnaposto"; s.hidden = true;
    s.innerHTML = `<button class="freccia su">${CHEVRON("M3 12 L12 3 L21 12")}</button>` +
      `<button class="figure" title="Apri la pagina (Invio)"></button>` +
      `<button class="freccia giu">${CHEVRON("M3 2 L12 11 L21 2")}</button>`;
    s.querySelector(".su").addEventListener("click", () => tasto("ArrowUp"));
    s.querySelector(".giu").addEventListener("click", () => tasto("ArrowDown"));
    s.querySelector(".figure").addEventListener("click", () => { if (!stato.inTransizione) apriSosta(); });
    return s;
  }

  // Tiene disegno, ombra, segnaposto e personaggi incollati alla tavola mentre si zooma, si sposta e si ruota
  function allinea(v) {
    const vp = v.viewer.viewport;
    const a = vp.imageToViewerElementCoordinates(new OSD.Point(0, 0));
    const b = vp.imageToViewerElementCoordinates(new OSD.Point(v.W, 0));
    const s = Math.hypot(b.x - a.x, b.y - a.y) / (v.W || 1);
    const rot = vp.getRotation ? vp.getRotation() : 0;
    for (const el of [v.svg, v.ombra]) {
      if (!el) continue;
      el.style.left = a.x + "px"; el.style.top = a.y + "px";
      el.style.width = v.W * s + "px"; el.style.height = v.H * s + "px";
      el.style.transform = rot ? `rotate(${rot}deg)` : "";
    }
    // le figure si rimpiccioliscono quando si guarda la tavola intera, fino a metà della loro misura
    const k = Math.max(0.5, Math.min(1, s * 420 / 90)).toFixed(3);
    if (v.segno) v.segno.style.setProperty("--k", k);
    for (const f of v.fermi) f.el.style.setProperty("--k", k);
    const metti = (el, p) => { const q = vp.imageToViewerElementCoordinates(new OSD.Point(...p)); el.style.left = q.x + "px"; el.style.top = q.y + "px"; };
    if (v.segno && v.posSegno) metti(v.segno, v.posSegno);
    for (const f of v.fermi) metti(f.el, f.pos);
  }

  const rettangolo = (v, x, y, w, h) => v.viewer.viewport.imageToViewportRectangle(x, y, w, h);
  function durata(v, s) {
    const vp = v.viewer.viewport;
    [vp.centerSpringX, vp.centerSpringY, vp.zoomSpring].forEach(m => { if (m) m.animationTime = T(s); });
  }
  const mostra = v => v.div.classList.add("attiva");
  const nascondi = v => v.div.classList.remove("attiva");

  /* ---------- Copertina ---------- */
  async function avvia() {
    const [dati, luoghi, cammino, dore, versi] = await Promise.all(
      ["aree", "luoghi", "cammino", "dore", "versi"].map(n => fetch(`dati/${n}.json`).then(r => r.json())));
    AREE = dati.aree; CAMMINI = dati.cammini; SOSTE = dati.soste; PERNI = dati.perni || {};
    ORDINE_LUOGHI = luoghi.luoghi; ORDINE_LUOGHI.forEach(l => { LUOGHI[l.id] = l; });
    CAMMINO = cammino; DORE = dore.filter(d => d.corsivo); VERSI = versi;
    costruisciSequenza();

    const cop = await prepara("copertina").pronto;
    cop.viewer.viewport.goHome(true);           // il libro intero: piatti e dorso
    // sul telefono in verticale il libro intero è minuscolo: si mostrano il dorso con il titolo e il piatto anteriore con i cerchi d’oro
    if (STRETTO && innerHeight > innerWidth) cop.viewer.viewport.fitBounds(rettangolo(cop, cop.W * .395, 0, cop.W * .605, cop.H), true);
    mostra(cop);
    // Nessun invito: i cerchi d'oro si scoprono da soli. Solo lì il cursore cambia e il clic apre il libro.
    const suiCerchi = e => {
      const r = cop.el.getBoundingClientRect();
      const p = cop.viewer.viewport.viewerElementToImageCoordinates(new OSD.Point(e.clientX - r.left, e.clientY - r.top));
      return Math.hypot(p.x - CERCHI.c[0], p.y - CERCHI.c[1]) <= CERCHI.r;
    };
    cop.el.addEventListener("mousemove", e => { cop.el.style.cursor = suiCerchi(e) ? "pointer" : "default"; });
    cop.el.addEventListener("click", e => { if (suiCerchi(e)) apri(); });
    // col dito il clic può non arrivare (il visore trattiene il tocco): basta sollevarlo sui cerchi
    cop.el.addEventListener("pointerup", e => { if (e.pointerType !== "mouse" && suiCerchi(e)) apri(); });

    // La Figura universale si prepara in silenzio
    prepara("universo");
  }

  async function apri() {
    if (stato.aperto) return;
    stato.aperto = true; stato.inTransizione = true;
    const cop = visori.copertina, uni = await visori.universo?.pronto ?? (await prepara("universo").pronto);
    const velo = $("#velo");
    // Ci si avvicina lentamente ai cerchi d'oro, senza superare la risoluzione della scansione
    const vp = cop.viewer.viewport;
    durata(cop, 5.5);
    vp.panTo(vp.imageToViewportCoordinates(new OSD.Point(...CERCHI.c)));
    vp.zoomTo(vp.imageToViewportZoom(0.85));
    await attendi(2600);
    // Mentre ci si avvicina al dettaglio, la pagina sbianca
    velo.classList.add("pieno");
    await finoA(velo, 4000);
    // Dietro il bianco: la Figura universale, intera, appena più vicina
    nascondi(cop);
    document.body.classList.remove("in-copertina");   // l'interfaccia compare solo dentro il libro
    document.body.classList.add("nel-libro", "in-universo");
    imposta(0);                                // il viaggio comincia nella selva
    uni.viewer.viewport.goHome(true);
    uni.viewer.viewport.zoomBy(1.06, null, true);
    mostra(uni);
    await attendi(300);
    durata(uni, 3.2);
    uni.viewer.viewport.goHome();
    velo.classList.remove("pieno");
    await finoA(velo, 4000);
    durata(uni, 1.1);
    stato.scena = "universo"; stato.inTransizione = false;
    aggiornaSegnalibro();
  }

  /* ---------- Aree sulle tavole (tarate nella fase 3): invisibili, si scoprono col cursore ---------- */
  const cerchio = (cx, cy, r) => `M${cx - r},${cy}a${r},${r} 0 1,0 ${r * 2},0a${r},${r} 0 1,0 ${-r * 2},0Z`;

  function dentro(a, x, y) {
    if (a.tipo === "poligono") {
      let s = false; const p = a.punti;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) s = !s;
      }
      return s;
    }
    const d = Math.hypot(x - a.centro[0], y - a.centro[1]);
    if (a.tipo === "cerchio") return d <= a.r;
    if (a.rettangolo) { const [x0, y0, x1, y1] = a.rettangolo; if (x < x0 || x > x1 || y < y0 || y > y1) return false; }
    return d >= a.rInterno && d <= a.rEsterno;
  }

  function limiti(a) {
    let x0, y0, x1, y1;
    if (a.tipo === "poligono") {
      const xs = a.punti.map(p => p[0]), ys = a.punti.map(p => p[1]);
      [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    } else {
      const r = a.tipo === "cerchio" ? a.r : a.rEsterno;
      [x0, y0, x1, y1] = [a.centro[0] - r, a.centro[1] - r, a.centro[0] + r, a.centro[1] + r];
      if (a.rettangolo) { const [rx0, ry0, rx1, ry1] = a.rettangolo; [x0, y0, x1, y1] = [Math.max(x0, rx0), Math.max(y0, ry0), Math.min(x1, rx1), Math.min(y1, ry1)]; }
    }
    return [x0, y0, x1 - x0, y1 - y0];
  }

  function preparaAree(v) {
    // Le forme piccole (poligoni, cerchi) hanno la precedenza sulle grandi corone
    const aree = [...AREE[v.nome]].sort((a, b) => (a.tipo === "anello") - (b.tipo === "anello"));
    const areaIn = (cx, cy) => {
      const box = v.el.getBoundingClientRect();
      const q = v.viewer.viewport.viewerElementToImageCoordinates(new OSD.Point(cx - box.left, cy - box.top));
      return aree.find(a => dentro(a, q.x, q.y)) || null;
    };
    // Nessun segno visibile sulle aree: cambia soltanto il cursore
    v.el.addEventListener("pointermove", e => {
      if (stato.scena !== v.nome || stato.inTransizione) return;
      const a = areaIn(e.clientX, e.clientY);
      v.el.style.cursor = a ? "pointer" : "";
      if (a && a.scena) prepara(a.scena);       // precarica la tavola di destinazione
    });
    v.viewer.addHandler("canvas-click", e => {
      if (!e.quick || stato.scena !== v.nome || stato.inTransizione) return;
      const a = areaIn(e.originalEvent.clientX, e.originalEvent.clientY);
      if (!a) return;
      e.preventDefaultAction = true;
      if (a.scena) { entra(v, a); return; }
      if (a.luogo) teletrasporta(a.luogo, true);
    });
  }

  /* ---------- Passaggi tra le tavole ---------- */
  async function entra(da, a) {
    stato.inTransizione = true;
    const dest = await prepara(a.scena).pronto;
    dest.viewer.viewport.goHome(true);
    durata(da, 1.2);
    da.viewer.viewport.fitBounds(rettangolo(da, ...limiti(a)));
    await attendi(380);
    nascondi(da); mostra(dest); lasciaScena(da);
    document.body.classList.toggle("in-universo", a.scena === "universo");
    stato.scena = a.scena;
    // Se l'area indica un luogo preciso (per esempio un cielo), Dante vi si trasferisce e la tavola vi si avvicina
    if (a.luogo && SOSTE[a.luogo]?.[a.scena]) {
      const i = primaVoce(a.luogo);
      if (i >= 0) imposta(i);
      await attendi(500);
      inquadra(dest, a.luogo, 1100);
    }
    aggiornaSegnalibro();
    await attendi(900);
    stato.inTransizione = false;
  }

  // Una tavola lasciata torna dritta (la capriola vale solo finché si resta sulla Veduta interna)
  function lasciaScena(v) {
    if (v && v.nome === "inferno-sezione") { $("#ripeti-capriola").hidden = true; if (stato.capovolta) raddrizza(); }
  }
  function raddrizza() {
    const v = visori["inferno-sezione"]; stato.capovolta = false; $("#ripeti-capriola").hidden = true;
    if (v && v.W) { v.viewer.viewport.setRotation(0, true); allinea(v); }
  }

  async function vaiAScena(nome) {
    if (nome === stato.scena) return visori[nome];
    const da = visori[stato.scena], a = await prepara(nome).pronto;
    a.viewer.viewport.goHome(true);
    if (da) { nascondi(da); lasciaScena(da); }
    mostra(a);
    document.body.classList.toggle("in-universo", nome === "universo");
    stato.scena = nome; aggiornaSegnalibro();
    await attendi(700);
    return a;
  }

  async function torna() {
    if (stato.inTransizione || stato.scena === "universo" || stato.scena === "copertina") return;
    stato.inTransizione = true;
    const da = visori[stato.scena], uni = visori.universo;
    nascondi(da); mostra(uni); lasciaScena(da);
    durata(uni, 1.4); uni.viewer.viewport.goHome();
    document.body.classList.add("in-universo");
    stato.scena = "universo";
    aggiornaSegnalibro();
    await attendi(1000);
    durata(uni, 1.1);
    stato.inTransizione = false;
  }

  async function cambiaVista(nome) {
    if (stato.inTransizione || nome === stato.scena) return;
    stato.inTransizione = true;
    const v = await vaiAScena(nome);
    if (stato.viaggio) inquadra(v, stato.viaggio.luogo);
    stato.inTransizione = false;
  }

  function aggiornaSegnalibro() {
    const conf = SCENE[stato.scena];
    $("#voce-regno").textContent = conf.regno || "";
    $("#viste").hidden = !conf.viste;
    const id = stato.viaggio && stato.scena !== "universo" ? stato.viaggio.luogo : null;
    $("#voce-luogo").textContent = id ? LUOGHI[id]?.nome || "" : "";
    document.querySelectorAll(".vista").forEach(b => b.classList.toggle("scelta", b.dataset.vista === stato.scena));
  }

  // La tavola si avvicina al luogo
  function inquadra(v, luogo, s) {
    const p = SOSTE[luogo]?.[v.nome]; if (!p) return;
    s = s || (v.nome === "paradiso" ? 900 : 700);
    durata(v, 1.6);
    v.viewer.viewport.fitBounds(rettangolo(v, p[0] - s, p[1] - s * 0.7, s * 2, s * 1.4));
  }
  // Se il luogo esce dalla parte centrale della vista, la tavola lo segue
  function segui(v, p) {
    const vp = v.viewer.viewport, b = vp.getBounds(), q = vp.imageToViewportCoordinates(new OSD.Point(...p));
    const mx = b.width * 0.22, my = b.height * 0.22;
    if (q.x < b.x + mx || q.x > b.x + b.width - mx || q.y < b.y + my || q.y > b.y + b.height - my) { durata(v, 1.5); vp.panTo(q); }
  }

  /* ---------- La sequenza del poema ---------- */
  const versoDi = d => parseInt(d.citazione.split(", ")[2], 10) || 0;
  function costruisciSequenza() {
    const ordine = id => ORDINE_LUOGHI.findIndex(l => l.id === id);
    const perCanto = {};
    for (const d of DORE) { const [ab, r] = cantoDi(d.citazione); (perCanto[indiceCantica(ab) + ":" + daRomano(r)] ||= []).push(d); }
    SEQ = [];
    CANTICHE.forEach((c, ci) => {
      for (let n = 1; n <= c.canti; n++) {
        const r = romano(n), tavole = perCanto[ci + ":" + n] || [];
        const voci = tavole.map(d => ({ ci, n, luogo: d.luogo, dore: d }));
        const qui = ORDINE_LUOGHI.filter(l => l.cantica === c.id && l.canti.includes(r));
        // i luoghi che il canto apre e che non hanno incisione hanno comunque la loro pagina
        for (const l of qui) if (l.canti[0] === r && !voci.some(v => v.luogo === l.id)) voci.push({ ci, n, luogo: l.id, dore: null });
        if (!tavole.length && qui.length && !voci.some(v => v.luogo === qui[0].id)) voci.push({ ci, n, luogo: qui[0].id, dore: null });
        voci.sort((a, b) => ordine(a.luogo) - ordine(b.luogo) || (a.dore ? versoDi(a.dore) : 0) - (b.dore ? versoDi(b.dore) : 0));
        SEQ.push(...voci);
      }
    });
    I_BURELLA = SEQ.findIndex(e => e.luogo === "inf-burella");
  }
  const chiave = e => `${e.ci}:${e.n}:${e.luogo}`;
  const primaVoce = luogo => SEQ.findIndex(e => e.luogo === luogo);
  const primaDelCanto = (ci, n) => SEQ.findIndex(e => e.ci === ci && e.n === n);
  // Sulla tavola si cammina di luogo in luogo e di canto in canto: le incisioni dello stesso luogo sono una sola sosta
  function sostaVicina(i, d) {
    const k = chiave(SEQ[i]);
    if (d > 0) { let j = i; while (j < SEQ.length && chiave(SEQ[j]) === k) j++; return j < SEQ.length ? j : -1; }
    let j = i; while (j > 0 && chiave(SEQ[j - 1]) === k) j--;
    if (j === 0) return -1;
    const k2 = chiave(SEQ[j - 1]); j--; while (j > 0 && chiave(SEQ[j - 1]) === k2) j--;
    return j;
  }
  // Fino al centro della Terra si scende (↓); dopo la capriola si sale (↑)
  const scende = i => i < I_BURELLA;

  /* ---------- Pagina: l'incisione di Doré a tutto schermo ----------
     Solo i luoghi con un'incisione hanno la pagina. Dalla pagina non si prosegue nel cammino:
     si scorrono soltanto le incisioni della stessa sosta. Per l'Inferno c'è in più l'ordinamento morale. */
  let visorePagina = null;
  const pagina = { i: 0, vista: "dore", turno: 0 };
  // le voci della stessa sosta (stesso canto e luogo) che hanno un'incisione
  const incisioniDellaSosta = i => { const j0 = primaDiSosta(i), k = chiave(SEQ[j0]), out = []; for (let j = j0; j < SEQ.length && chiave(SEQ[j]) === k; j++) if (SEQ[j].dore) out.push(j); return out; };
  const haPagina = i => !!SEQ[i]?.dore;

  function apriPagina(i, vista = "dore") {
    const e = SEQ[i]; if (!e) return;
    if (vista === "dore" && !e.dore) return;            // niente incisione, niente pagina
    if (vista === "morale" && e.ci !== 0) return;
    const l = LUOGHI[e.luogo];
    pagina.i = i; pagina.vista = vista;
    const P = $("#pagina");
    P.querySelector(".titolo").innerHTML = rubrica(l.nome);
    P.querySelector(".regno").textContent = `${CANTICHE[e.ci].id} · Canto ${romano(e.n)}`;
    const sx = [];
    if (l.colpa) sx.push(`<p class="colpa">${esc(l.colpa)}</p>`);
    if (l.custodi?.length) sx.push(`<p class="voce"><span class="etichetta">${l.custodi.length > 1 ? "Custodi" : "Custode"}</span>${esc(l.custodi.join(", "))}</p>`);
    if (l.personaggi?.length) sx.push(`<p class="voce"><span class="etichetta">Incontri</span>${esc(l.personaggi.join(", "))}</p>`);
    P.querySelector(".notizie").innerHTML = sx.join("");
    if (P.hidden) { P.hidden = false; requestAnimationFrame(() => P.classList.add("aperta")); }
    mostraVista();
  }
  // le altre incisioni della stessa sosta (il segnaposto non si muove)
  function scorriIncisioni(d) {
    const tutte = incisioniDellaSosta(pagina.i), k = tutte.indexOf(pagina.i);
    if (pagina.vista !== "dore" || k < 0 || !tutte[k + d]) return;
    pagina.i = tutte[k + d]; mostraVista();
  }

  const misura = (box, w, h) => {
    box.style.aspectRatio = `${w} / ${h}`;
    box.style.width = `min(var(--largo-incisione), calc(var(--alto-incisione) * ${(w / h).toFixed(4)}))`;
  };
  function dimensioni(d) { const [x0, y0, x1, y1] = d.riquadro; return d.rotazione ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0]; }

  function mostraVista() {
    const P = $("#pagina"), e = SEQ[pagina.i], box = P.querySelector(".incisione"), destra = P.querySelector(".corsivo");
    const vista = pagina.vista;
    P.dataset.vista = vista;
    // l'alternativa: per l'Inferno l'ordinamento morale di Caetani, sempre disponibile
    const alt = $("#pagina-vista");
    alt.hidden = !(e.ci === 0 && e.dore);           // senza incisione l'ordinamento si apre solo dal suo pulsante
    alt.textContent = vista === "morale" ? "Incisione di Doré" : "Ordinamento morale";
    let sorgente, inquadratura = null, segni = [];
    if (vista === "dore") {
      const d = e.dore;
      misura(box, ...dimensioni(d));
      sorgente = `tasselli/dore/${d.id}.dzi`;
      destra.innerHTML = `<p class="versi">${d.corsivo.map(esc).join("<br>")}</p><p class="citazione">${esc(d.citazione)}</p>`;
    } else if (vista === "morale") {
      misura(box, MORALE.W, MORALE.H);
      sorgente = { type: "image", url: MORALE.url, buildPyramid: false };
      const y = MORALE.righe[e.n - 1];
      inquadratura = [430, Math.max(0, Math.min(MORALE.H - 560, y - 280)), 1080, 560];
      segni.push({ html: MANICULA, p: [MORALE.x, y], dove: OSD.Placement.RIGHT });
      destra.innerHTML = `<p class="didascalia-tavola">Caetani, tav. II<br>Ordinamento morale dell'Inferno</p><p class="nota">La mano indica il canto ${romano(e.n)}.</p>`;
    }
    const tutte = vista === "dore" ? incisioniDellaSosta(pagina.i) : [], k = tutte.indexOf(pagina.i);
    P.querySelector(".scorri").hidden = tutte.length < 2;
    P.querySelector(".conta").textContent = `${k + 1} di ${tutte.length}`;
    $("#pagina-prec").disabled = k <= 0; $("#pagina-succ").disabled = k >= tutte.length - 1;
    // un visore nuovo per ogni immagine, creato quando il riquadro ha già la misura giusta
    if (visorePagina) { visorePagina.destroy(); visorePagina = null; }
    const turno = ++pagina.turno;
    requestAnimationFrame(() => {
      if (turno !== pagina.turno) return;
      if (visorePagina) visorePagina.destroy();
      const w = OSD({ element: $("#dore-visore"), tileSources: sorgente, showNavigationControl: false,
        drawer: "canvas", animationTime: T(1), maxZoomPixelRatio: vista === "morale" ? 2.5 : 2, minZoomImageRatio: 1, visibilityRatio: 1,
        constrainDuringPan: true, homeFillsViewer: false, gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true },
        crossOriginPolicy: false });
      senzaFrecce(w);
      w.addHandler("open", () => {
        const vp = w.viewport;
        if (inquadratura) { vp.fitBounds(vp.imageToViewportRectangle(...inquadratura), true); vp.applyConstraints(true); }
        for (const s of segni) {
          const el = document.createElement("div"); el.innerHTML = s.html; el.className = "segno-sovrapposto";
          w.addOverlay({ element: el, location: vp.imageToViewportCoordinates(new OSD.Point(...s.p)), placement: s.dove });
        }
      });
      visorePagina = w;
    });
  }

  async function chiudiPagina() {
    const P = $("#pagina"); P.classList.remove("aperta");
    setTimeout(() => { if (!P.classList.contains("aperta")) { P.hidden = true; if (visorePagina) { visorePagina.destroy(); visorePagina = null; } } }, 600);
  }
  const paginaAperta = () => !$("#pagina").hidden && $("#pagina").classList.contains("aperta");

  /* Annuncio: una riga che compare e svanisce in basso (il luogo raggiunto, i versi di un momento del cammino) */
  let timerAnnuncio = null;
  function annuncia(html, ms = 4500) {
    const a = $("#annuncio");
    a.innerHTML = html; a.classList.add("visibile");
    clearTimeout(timerAnnuncio);
    timerAnnuncio = setTimeout(() => a.classList.remove("visibile"), ms);
  }
  function annunciaLuogo(e, momenti = []) {
    const l = LUOGHI[e.luogo]; if (!l) return;
    const serv = momenti.map(m => VERSI.servizio.find(s => s.momento === m)).filter(Boolean);
    annuncia(`<span class="nome">${rubrica(l.nome)}</span><span class="canto">${CANTICHE[e.ci].id} · Canto ${romano(e.n)}</span>` +
      serv.map(v => `<span class="versi">${v.versi.map(esc).join(" / ")}</span><span class="citazione">${esc(v.citazione)}</span>`).join(""),
      serv.length ? 9000 : 3200);
  }
  const MOMENTI = { "t-stazio": "guida-stazio", "t-beatrice": "guida-beatrice", "t-bernardo": "guida-bernardo" };

  /* ---------- Il cammino: tappe, segnaposto, filo rosso, quadrante ---------- */
  function chiaveTappa(t) {
    const [ab, r] = cantoDi(t.rif); if (!ab) return null;
    return [indiceCantica(ab), daRomano(r)];
  }
  function tappaPer(ci, n) {
    let scelta = null;
    for (const t of CAMMINO.tappe) {
      const k = chiaveTappa(t); if (!k) continue;
      if (k[0] < ci || (k[0] === ci && k[1] <= n)) scelta = t;
    }
    return scelta || CAMMINO.tappe[0];
  }
  function tappaDi(e) {
    if (e.luogo === "inf-giudecca") return CAMMINO.tappe.find(t => t.id === "t-centro");
    if (e.luogo === "inf-burella") return CAMMINO.tappe.find(t => t.id === "t-capovolta");
    return tappaPer(e.ci, e.n);
  }
  function scenaPer(luogo, cantica) {
    const s = SOSTE[luogo] || {};
    if (cantica === "Inferno") return s["inferno-pianta"] && !["inf-burella", "inf-giudecca"].includes(luogo) ? (stato.scena === "inferno-sezione" && s["inferno-sezione"] ? "inferno-sezione" : "inferno-pianta") : "inferno-sezione";
    return cantica === "Purgatorio" ? "purgatorio" : "paradiso";
  }

  // Chi ascolta il cammino (la vista 3D): riceve "passo" a ogni sosta e "capriola" quando comincia
  const ascoltatori = [];
  const segnala = ev => ascoltatori.forEach(f => { try { f(ev); } catch (err) { console.error(err); } });

  // Dante (e chi lo accompagna) si trova alla voce i della sequenza
  function imposta(i, posa = true) {
    const e = SEQ[i], t = tappaDi(e);
    stato.i = i;
    stato.viaggio = { cantica: CANTICHE[e.ci].id, ci: e.ci, n: e.n, luogo: e.luogo, tappa: t };
    if (stato.capovolta && e.luogo !== "inf-burella") raddrizza();
    if (posa) Object.values(visori).forEach(v => { if (v.W) posaSegno(v); });
    aggiornaQuadrante(t);
    $("#canto-attuale").textContent = `${CANTICHE[e.ci].breve} ${romano(e.n)}`;
    $("#canto-prec").disabled = sostaVicina(i, -1) < 0;
    $("#canto-succ").disabled = sostaVicina(i, 1) < 0;
    $("#morale").hidden = e.ci !== 0;
    aggiornaSegnalibro();
    segnala("passo");
  }

  // Il segnaposto si posa dove la voce ha una sosta su quella tavola; il filo rosso segna il cammino già fatto
  function posaSegno(v, pos) {
    if (!v.segno || !stato.viaggio) return;
    const { luogo, tappa, ci } = stato.viaggio;
    const p = pos || (luogo && SOSTE[luogo] && SOSTE[luogo][v.nome]);
    const guida = tappa?.guida || "";
    if (v.segno.dataset.guida !== guida) {
      const g = FIGURE.gruppo(guida);
      v.segno.querySelector(".figure").innerHTML = g.svg;
      v.segno.querySelector(".figure").setAttribute("aria-label", g.nome + ": apri la pagina");
      v.segno.dataset.guida = guida;
    }
    // la freccia che prosegue il cammino è quella piena; l'altra torna indietro
    const avanti = scende(stato.i) ? "giu" : "su", dietro = avanti === "giu" ? "su" : "giu";
    const fa = v.segno.querySelector("." + avanti), fd = v.segno.querySelector("." + dietro);
    fa.classList.add("avanti"); fd.classList.remove("avanti");
    fa.hidden = sostaVicina(stato.i, 1) < 0 && v.nome !== "universo";
    fd.hidden = sostaVicina(stato.i, -1) < 0 || v.nome === "universo";
    fa.title = (v.nome === "universo" ? (avanti === "giu" ? "Scendi" : "Sali") : "Prosegui") + (avanti === "giu" ? " (↓)" : " (↑)");
    fd.title = "Torna indietro" + (dietro === "giu" ? " (↓)" : " (↑)");
    const conPagina = incisioniDellaSosta(stato.i).length > 0;
    v.segno.classList.toggle("senza-pagina", !conPagina);
    v.segno.querySelector(".figure").title = conPagina ? "Apri l'incisione (Invio)" : "";
    if (p) { v.posSegno = p; v.segno.hidden = false; } else { v.posSegno = null; v.segno.hidden = true; }
    allinea(v);
    if (v.filo) {
      const pts = CAMMINI[v.nome];
      const cantTavola = v.nome.startsWith("inferno") ? 0 : v.nome === "purgatorio" ? 1 : 2;
      let fatti = [];
      if (p) fatti = pts.slice(0, vicino(pts, p)[0] + 1);
      else if (ci > cantTavola) fatti = pts;
      v.filo.setAttribute("points", fatti.map(q => q.join(",")).join(" "));
    }
  }
  // il punto del cammino più vicino a p: [indice, distanza]
  function vicino(pts, p) {
    let best = 0, bd = Infinity;
    pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = i; } });
    return [best, bd];
  }

  function aggiornaQuadrante(t) {
    const q = $("#quadrante");
    const giorno = t.giorno ? (CAMMINO.giorni[t.giorno] || "") : "";
    let astro = "☉", cielo = "giorno";
    // dopo il Primo Mobile il tempo resta spento anche nelle tappe senza indicazione oraria
    const spento = t.evento === "tempo-spento" ||
      (!t.giorno && !t.tempo && CAMMINO.tappe.indexOf(t) > CAMMINO.tappe.findIndex(x => x.evento === "tempo-spento"));
    if (spento) t = { ...t, evento: "tempo-spento" };
    if (t.evento === "tempo-spento") { astro = "✦"; cielo = "eterno"; }
    else if (t.ora != null && (t.ora < 6 || t.ora >= 18)) { astro = "☾"; cielo = "notte"; }
    else if (t.ora == null && /notte|sera/.test(t.tempo || "")) { astro = "☾"; cielo = "notte"; }
    q.dataset.cielo = cielo;
    q.querySelector(".astro").textContent = astro;
    q.querySelector(".giorno").textContent = giorno.split(" · ")[0] || (t.evento === "tempo-spento" ? "Fuori dal tempo" : "");
    q.querySelector(".ora").textContent = t.evento === "tempo-spento" ? "" : (t.tempo || "");
    q.title = [giorno, t.tempo, t.rif].filter(Boolean).join(" · ");
  }

  /* ---------- Movimento del segnaposto ---------- */
  const easing = k => (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  function lungoLaLinea(v, linea, ms) {
    return new Promise(ok => {
      if (RIDOTTO || linea.length < 2) { posaSegno(v, linea[linea.length - 1]); return ok(); }
      const tratti = [0];
      for (let i = 1; i < linea.length; i++) tratti.push(tratti[i - 1] + Math.hypot(linea[i][0] - linea[i - 1][0], linea[i][1] - linea[i - 1][1]));
      const L = tratti[tratti.length - 1] || 1, t0 = performance.now();
      const f = now => {
        const k = Math.min(1, (now - t0) / ms), d = easing(k) * L;
        let j = 1; while (j < linea.length - 1 && tratti[j] < d) j++;
        const u = (d - tratti[j - 1]) / ((tratti[j] - tratti[j - 1]) || 1), a = linea[j - 1], b = linea[j];
        posaSegno(v, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
        k < 1 ? requestAnimationFrame(f) : ok();
      };
      requestAnimationFrame(f);
    });
  }
  const animaSegno = (v, da, a, ms) => lungoLaLinea(v, [da, a], ms);
  // il tratto di cammino tra due soste (se le soste stanno sul filo, lo si segue)
  function tracciato(v, p0, p1) {
    const pts = CAMMINI[v.nome];
    if (!pts) return [p0, p1];
    const [a, da] = vicino(pts, p0), [b, db] = vicino(pts, p1);
    if (da > 150 || db > 150) return [p0, p1];
    const tratto = a <= b ? pts.slice(a, b + 1) : pts.slice(b, a + 1).reverse();
    return [p0, ...tratto, p1];
  }
  const lunghezza = l => l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);

  // Un passo del cammino (o un salto) fino alla voce i
  async function vai(i, modo = "passo") {
    const e = SEQ[i]; if (!e) return;
    stato.modo = modo;
    stato.inTransizione = true;
    document.body.classList.add("in-moto");
    const prima = stato.viaggio?.tappa;
    try {
      const scena = scenaPer(e.luogo, CANTICHE[e.ci].id);
      if (scena !== stato.scena) {
        imposta(i);
        const v = await vaiAScena(scena);
        inquadra(v, e.luogo);
        await attendi(900);
      } else {
        const v = visori[scena], p0 = v.posSegno, p1 = SOSTE[e.luogo]?.[scena];
        imposta(i, false);
        Object.values(visori).forEach(w => { if (w !== v && w.W) posaSegno(w); });
        if (p0 && p1 && (p0[0] !== p1[0] || p0[1] !== p1[1])) {
          segui(v, p1);
          if (modo === "salto") {
            v.segno.classList.add("svanito"); await attendi(320);
            posaSegno(v, p1); await attendi(60);
            v.segno.classList.remove("svanito"); await attendi(250);
          } else {
            const linea = tracciato(v, p0, p1);
            await lungoLaLinea(v, linea, Math.max(700, Math.min(2600, 450 + lunghezza(linea) * 0.35)));
          }
        }
        posaSegno(v);
      }
      const t = stato.viaggio.tappa;
      annunciaLuogo(e, t !== prima && MOMENTI[t.id] ? [MOMENTI[t.id]] : []);
    } finally { stato.inTransizione = false; document.body.classList.remove("in-moto"); stato.modo = "passo"; }
  }

  // Un passo avanti (+1) o indietro (-1) lungo il cammino
  async function avanza(d) {
    if (!stato.aperto || stato.inTransizione || paginaAperta() || stato.scena === "copertina") return;
    document.body.classList.add("esperto");
    // dalla Figura universale si entra nel regno dove si trova Dante
    if (stato.scena === "universo" && !document.body.classList.contains("in-3d")) return vai(stato.i);
    const j = sostaVicina(stato.i, d); if (j < 0) return;
    if (SEQ[j].luogo === "inf-burella" && SEQ[stato.i].luogo === "inf-giudecca") return capriola();
    return vai(j);
  }
  // ↓ e ↑ hanno il verso del cammino: si scende fino al centro della Terra, poi si sale
  function tasto(k) {
    if (k === "ArrowDown") return avanza(scende(stato.i) ? 1 : -1);
    if (k === "ArrowUp") return avanza(scende(stato.i) ? -1 : 1);
    if (k === "ArrowRight") return avanza(1);
    if (k === "ArrowLeft") return avanza(-1);
  }

  // Un clic su un luogo: Dante vi si trasferisce e si apre la pagina
  async function teletrasporta(luogo, pagina) {
    // se Dante è già in quel luogo resta dov'è; altrimenti va alla prima voce del luogo
    // (se il luogo ha incisioni, alla prima di esse: è quella che si apre)
    const conDore = SEQ.findIndex(e => e.luogo === luogo && e.dore);
    const i = SEQ[stato.i]?.luogo === luogo ? stato.i : conDore >= 0 ? conDore : primaVoce(luogo);
    if (i < 0) return;
    if (i !== stato.i) await vai(i, "salto");
    const j = incisioniDellaSosta(stato.i)[0];
    if (pagina && j != null) { await attendi(250); apriPagina(j); }
  }
  // dal 3D: Dante va al canto (e al luogo) indicati; con pagina, si apre anche l'incisione
  async function apriCanto(ci, n, luogo, conPagina) {
    let i = SEQ.findIndex(e => e.ci === ci && e.n === n && e.luogo === luogo && (!conPagina || e.dore));
    if (i < 0) i = SEQ.findIndex(e => e.ci === ci && e.n === n && e.luogo === luogo);
    if (i < 0) i = primaDelCanto(ci, n);
    if (i < 0) return;
    if (i !== stato.i || !visori[stato.scena]?.posSegno) await vai(i, "salto");
    if (conPagina) { const j = incisioniDellaSosta(stato.i).find(k => SEQ[k].n === n) ?? incisioniDellaSosta(stato.i)[0]; if (j != null) { await attendi(150); apriPagina(j); } }
  }
  // apre l'incisione della sosta in cui si trova Dante, se c'è
  function apriSosta() { const j = incisioniDellaSosta(stato.i)[0]; if (j != null) apriPagina(j); }
  const primaDiSosta = i => { const k = chiave(SEQ[i]); while (i > 0 && chiave(SEQ[i - 1]) === k) i--; return i; };

  /* ---------- La capriola al centro della Terra (Inf., XXXIV) ---------- */
  async function capriola() {
    if (stato.inTransizione) return;
    stato.inTransizione = true;
    document.body.classList.add("in-moto");
    segnala("capriola");
    try {
      const v = await vaiAScena("inferno-sezione");
      const vp = v.viewer.viewport;
      const perno = PERNI["centro-terra"]["inferno-sezione"];
      const giu = SOSTE["inf-giudecca"]["inferno-sezione"], burella = SOSTE["inf-burella"]["inferno-sezione"];
      const dopo = CAMMINO.tappe.find(t => t.id === "t-capovolta");
      // si riparte dritti, da Lucifero, la sera del Sabato santo
      raddrizza();
      imposta(primaDiSosta(I_BURELLA - 1));
      posaSegno(v, giu);
      durata(v, 1.6);
      vp.fitBounds(rettangolo(v, perno[0] - 900, perno[1] - 800, 1800, 1600));
      await attendi(1700);
      // 1. discesa lungo Lucifero fino al centro
      await animaSegno(v, giu, perno, 1600);
      await attendi(300);
      // 2. la tavola intera si capovolge attorno al segnaposto
      const pivot = vp.imageToViewportCoordinates(new OSD.Point(...perno));
      if (RIDOTTO) {
        v.div.classList.add("dissolvenza"); await new Promise(r => setTimeout(r, 250));
        vp.setRotationWithPivot(180, pivot, true); allinea(v);
        v.div.classList.remove("dissolvenza");
      } else {
        if (vp.degreesSpring) vp.degreesSpring.animationTime = 3.2;
        vp.setRotationWithPivot(180, pivot, false);
        await attendi(1500);
      }
      // 3. il tempo si capovolge: dalla sera del Sabato alla «mezza terza» della Domenica
      const q = $("#quadrante"); q.classList.add("gira");
      await attendi(400);
      aggiornaQuadrante(dopo);
      await attendi(400); q.classList.remove("gira");
      await attendi(RIDOTTO ? 0 : 1400);
      stato.capovolta = true;
      if (vp.degreesSpring) vp.degreesSpring.animationTime = T(1.1);
      // 4. risalita per la burella, che ora sale
      stato.i = I_BURELLA;                       // da qui le frecce si invertono
      await animaSegno(v, perno, burella, 1800);
      imposta(I_BURELLA);
      annunciaLuogo(SEQ[I_BURELLA], ["capovolta"]);
      $("#ripeti-capriola").hidden = false;
    } finally { stato.inTransizione = false; document.body.classList.remove("in-moto"); }
  }

  /* ---------- Scelta del canto ---------- */
  function apriScelta() {
    const s = $("#scelta");
    const ci = stato.viaggio ? stato.viaggio.ci : 0;
    const disegna = c => {
      s.querySelectorAll(".scheda").forEach((b, i) => b.classList.toggle("scelta", i === c));
      s.querySelector(".numeri").innerHTML = Array.from({ length: CANTICHE[c].canti }, (_, i) =>
        `<button data-c="${c}" data-n="${i + 1}" class="${stato.viaggio && stato.viaggio.ci === c && stato.viaggio.n === i + 1 ? "qui" : ""}">${romano(i + 1)}</button>`).join("");
      s.querySelectorAll(".numeri button").forEach(b => b.onclick = () => portami(+b.dataset.c, +b.dataset.n));
    };
    s.querySelector(".schede").innerHTML = CANTICHE.map((c, i) => `<button class="scheda" data-i="${i}">${c.id}</button>`).join("");
    s.querySelectorAll(".scheda").forEach(b => b.onclick = () => disegna(+b.dataset.i));
    disegna(ci);
    s.hidden = false;
  }
  const chiudiScelta = () => { $("#scelta").hidden = true; };
  async function portami(ci, n) {
    chiudiScelta();
    if (!stato.aperto || stato.inTransizione) return;
    const i = primaDelCanto(ci, n);
    if (i >= 0) await vai(i, "salto");
  }

  /* ---------- Comandi ---------- */
  $("#indietro").addEventListener("click", torna);
  $("#adatta").addEventListener("click", () => { const v = visori[stato.scena]; if (v) v.viewer.viewport.goHome(); });
  document.querySelector('[data-va="universo"]').addEventListener("click", torna);
  document.querySelectorAll(".vista").forEach(b => b.addEventListener("click", () => cambiaVista(b.dataset.vista)));
  $("#canto-prec").addEventListener("click", () => avanza(-1));
  $("#canto-succ").addEventListener("click", () => avanza(1));
  $("#canto-attuale").addEventListener("click", () => ($("#scelta").hidden ? apriScelta() : chiudiScelta()));
  $("#morale").addEventListener("click", () => { if (!stato.inTransizione) apriPagina(stato.i, "morale"); });
  $("#pagina-chiudi").addEventListener("click", chiudiPagina);
  $("#pagina-prec").addEventListener("click", () => scorriIncisioni(-1));
  $("#pagina-succ").addEventListener("click", () => scorriIncisioni(1));
  $("#pagina-vista").addEventListener("click", () => { pagina.vista = pagina.vista === "morale" ? "dore" : "morale"; mostraVista(); });
  $("#ripeti-capriola").addEventListener("click", () => capriola());
  $("#segnalibro").addEventListener("click", e => { if (e.target.closest("#voce-luogo") && stato.viaggio) apriSosta(); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (!$("#scelta").hidden) return chiudiScelta();
      if (paginaAperta()) return chiudiPagina();
      if (window.TRE?.aperto) return window.TRE.chiudi();
      return torna();
    }
    if (paginaAperta()) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); scorriIncisioni(e.key === "ArrowLeft" ? -1 : 1); }
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && stato.scena === "copertina" && document.activeElement === document.body) { e.preventDefault(); apri(); return; }
    if (stato.scena === "copertina" || !stato.aperto) return;
    if (FRECCE.includes(e.key)) { e.preventDefault(); tasto(e.key); return; }
    if (e.key === "Enter" && !e.target.closest?.("button")) { e.preventDefault(); apriSosta(); }
  });

  // La vista 3D si carica solo la prima volta che la si apre
  $("#tre-d").addEventListener("click", () => {
    if (window.TRE?.aperto) return window.TRE.chiudi();
    import("./tre.js?v=20261207b").then(m => m.apri()).catch(err => console.error(err));
  });
  $("#tre-chiudi").addEventListener("click", () => window.TRE?.chiudi());
  window.UNIVERSO = {
    get i() { return stato.i; }, get viaggio() { return stato.viaggio; }, get modo() { return stato.modo; },
    get soste() { return SOSTE; }, scende,
    su: f => ascoltatori.push(f),
    apriSosta, teletrasporta: l => teletrasporta(l, true),
    occupato: () => stato.inTransizione || paginaAperta(),
    nome: id => LUOGHI[id]?.nome || "",
    conDore: id => SEQ.some(e => e.luogo === id && e.dore),
    luogo: id => LUOGHI[id],
    verso: id => [...VERSI.versi, ...VERSI.servizio].find(v => v.id === id),
    conDoreNelCanto: (ci, n, luogo) => SEQ.some(e => e.ci === ci && e.n === n && e.luogo === luogo && e.dore),
    apriCanto
  };

  avvia();
})();
