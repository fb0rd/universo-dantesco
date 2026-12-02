/* L'universo di Dante — figure dei segnaposto, disegnate come piccole miniature.
   Dante: veste rossa, sottocappuccio bianco, cappuccio rosso, corona d'alloro.
   Virgilio: veste blu, alloro, barba. Stazio: veste bruna, alloro, barba.
   Beatrice (Purg., XXX, 31-33): velo candido cinto d'olivo, manto verde, veste color di fiamma viva.
   San Bernardo: tutto candido, capelli e barba bianchi, aureola d'oro.
   Catone (Purg., I, 31-39): veglio dalla lunga barba bianca mista, i capelli in doppia lista sul petto,
   il viso fregiato dai raggi delle quattro luci sante. */
(() => {
  "use strict";
  const PELLE = "#ecc9a3", PELLE_OMBRA = "#c99a72", INCH = "#3a2418";

  // Una figura in piedi, alta 100 unità, larga 40, con i piedi in (20, 98)
  function figura(o) {
    const s = [];
    // ombra sotto i piedi
    s.push(`<ellipse cx="20" cy="97" rx="13" ry="2.6" fill="rgba(30,15,5,.35)"/>`);
    // aureola
    if (o.aureola) s.push(`<circle cx="20" cy="19" r="12.5" fill="#f3d77e" stroke="#b8862b" stroke-width="1.2"/>`);
    // veste lunga, svasata
    s.push(`<path d="M12.5 34 Q10 60 6 95 Q20 98.5 34 95 Q30 60 27.5 34 Q20 31 12.5 34Z" fill="${o.veste}" stroke="${INCH}" stroke-width="1.1" stroke-linejoin="round"/>`);
    // pieghe della veste
    s.push(`<path d="M17 40 Q15.5 68 13 94 M23 40 Q24.5 68 27 94" fill="none" stroke="${o.piega}" stroke-width="1" opacity=".8"/>`);
    // manto (scende da una spalla)
    if (o.manto) s.push(`<path d="M11.5 33 Q6 55 7.5 92 Q13 94 17 93 Q15 62 21 36 Z" fill="${o.manto}" stroke="${INCH}" stroke-width="1" stroke-linejoin="round"/>`);
    // braccio e mano davanti al petto
    s.push(`<path d="M25.5 37 Q29 48 22 53" fill="none" stroke="${o.manica || o.veste}" stroke-width="5" stroke-linecap="round"/>`);
    s.push(`<path d="M25.5 37 Q29 48 22 53" fill="none" stroke="${INCH}" stroke-width="5.9" stroke-linecap="round" opacity=".25"/>`);
    s.push(`<circle cx="21.5" cy="53.3" r="2.3" fill="${PELLE}" stroke="${PELLE_OMBRA}" stroke-width=".6"/>`);
    // collo
    s.push(`<rect x="17.8" y="27" width="4.4" height="6" fill="${PELLE_OMBRA}"/>`);
    // capo: velo o sottocappuccio dietro al viso
    if (o.velo) s.push(`<path d="M11 18 Q11 7 20 7 Q29 7 29 18 L31 40 Q20 44 9 40 Z" fill="${o.velo}" stroke="${INCH}" stroke-width="1"/>`);
    if (o.cuffia) s.push(`<path d="M12 21 Q12 9.5 20 9.5 Q28 9.5 28 21 L27.5 31 Q20 34 12.5 31 Z" fill="${o.cuffia}" stroke="${INCH}" stroke-width="1"/>`);
    // capelli lunghi (dietro)
    if (o.capelli) s.push(`<path d="M13 17 Q12 9 20 9 Q28 9 27 17 L27.5 30 Q20 31 12.5 30 Z" fill="${o.capelli}"/>`);
    // viso
    s.push(`<ellipse cx="20" cy="19.5" rx="5.6" ry="6.6" fill="${PELLE}" stroke="${PELLE_OMBRA}" stroke-width=".7"/>`);
    // barba lunga, «di pel bianco mista», e i capelli che cadono al petto in «doppia lista»
    if (o.liste) s.push(`<path d="M13.4 20 Q12 33 14.6 45 M26.6 20 Q28 33 25.4 45" fill="none" stroke="${o.liste}" stroke-width="2.6" stroke-linecap="round"/>`);
    if (o.barbaLunga) s.push(`<path d="M14.8 21 Q13.8 37 20 47 Q26.2 37 25.2 21 Q22.5 25 20 25 Q17.5 25 14.8 21Z" fill="${o.barbaLunga}" stroke="#8d877c" stroke-width=".6"/><path d="M18 27 Q17.6 36 19.4 43 M22 27 Q22.4 36 20.8 43" fill="none" stroke="#8d877c" stroke-width=".6" opacity=".8"/>`);
    // barba
    if (o.barba) s.push(`<path d="M14.8 21 Q15 29.5 20 31 Q25 29.5 25.2 21 Q22.5 25 20 25 Q17.5 25 14.8 21Z" fill="${o.barba}"/>`);
    // tratti del viso, appena accennati
    s.push(`<path d="M17.4 18.3h1.5M21.1 18.3h1.5" stroke="${INCH}" stroke-width=".9" stroke-linecap="round"/>`);
    if (!o.barba && !o.barbaLunga) s.push(`<path d="M18.6 23.6 Q20 24.3 21.4 23.6" fill="none" stroke="#a0524a" stroke-width=".8" stroke-linecap="round"/>`);
    // cappuccio rosso di Dante, che lascia vedere il bordo bianco
    if (o.cappuccio) s.push(`<path d="M12.3 16.5 Q12 6.5 20 6 Q28.5 6.5 28 16.5 Q25 11.5 20 11.8 Q15 11.5 12.3 16.5Z" fill="${o.cappuccio}" stroke="${INCH}" stroke-width="1"/>`);
    // corona di foglie (alloro, o olivo per Beatrice)
    if (o.corona) {
      const f = [];
      for (let i = 0; i < 7; i++) {
        const x = 13.2 + i * 2.27, y = 12.4 - Math.sin(i / 6 * Math.PI) * 2.3;
        f.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="1.6" ry="2.6" transform="rotate(${-55 + i * 18} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${o.corona}" stroke="#1f3a12" stroke-width=".45"/>`);
      }
      s.push(f.join(""));
    }
    // le quattro stelle che illuminano il volto di Catone
    if (o.stelle) for (const [x, y] of [[8, 9], [32, 9], [5.5, 21], [34.5, 21]]) {
      s.push(`<path d="M${x} ${y - 3}L${x + .8} ${y - .8}L${x + 3} ${y}L${x + .8} ${y + .8}L${x} ${y + 3}L${x - .8} ${y + .8}L${x - 3} ${y}L${x - .8} ${y - .8}Z" fill="#fbe6a0" stroke="#b8862b" stroke-width=".5"/>`);
    }
    return s.join("");
  }

  const PERSONE = {
    dante:    { veste: "#b3261e", piega: "#7e160f", manica: "#a12019", cuffia: "#f7f3ea", cappuccio: "#b3261e", corona: "#4f7a2a" },
    virgilio: { veste: "#2f4f8f", piega: "#1d3361", manto: "#23396b", corona: "#4f7a2a", barba: "#8a8378", capelli: "#8a8378" },
    stazio:   { veste: "#7a4e2a", piega: "#523319", manto: "#5e3a1d", corona: "#4f7a2a", barba: "#5b4636", capelli: "#5b4636" },
    beatrice: { veste: "#d8401c", piega: "#a52a10", manica: "#d8401c", manto: "#3f7d3a", velo: "#fbfaf4", corona: "#7d9a4a" },
    bernardo: { veste: "#f8f6ef", piega: "#cfc8b6", manto: "#ece8dc", barba: "#ffffff", capelli: "#ffffff", aureola: true },
    catone:   { veste: "#e2d9c4", piega: "#b9ab8c", manto: "#6b4f73", capelli: "#dcd8cf", liste: "#dcd8cf", barbaLunga: "#e3dfd6", stelle: true }
  };
  const NOMI = { dante: "Dante", virgilio: "Virgilio", stazio: "Stazio", beatrice: "Beatrice", bernardo: "san Bernardo", catone: "Catone" };
  const COMPAGNIE = {
    "": ["dante"],
    virgilio: ["virgilio", "dante"],
    "virgilio-stazio": ["virgilio", "dante", "stazio"],
    beatrice: ["beatrice", "dante"],
    bernardo: ["bernardo", "dante"]
  };

  // Il gruppo: le figure si sovrappongono un poco, Dante davanti
  function gruppo(guida) {
    const chi = COMPAGNIE[guida] || COMPAGNIE[""];
    const passo = 25, w = 40 + passo * (chi.length - 1);
    const ordine = chi.map((p, i) => ({ p, i })).sort((a, b) => (a.p === "dante") - (b.p === "dante"));
    const corpi = ordine.map(({ p, i }) => `<g transform="translate(${i * passo} ${p === "dante" ? 0 : -1})">${figura(PERSONE[p])}</g>`).join("");
    return {
      svg: `<svg viewBox="0 0 ${w} 100" width="${(w * 0.9).toFixed(1)}" height="90" aria-hidden="true">${corpi}</svg>`,
      nome: chi.map(p => NOMI[p]).sort((a, b) => (a !== "Dante") - (b !== "Dante")).join(chi.length > 2 ? ", " : " e ").replace(/, ([^,]+)$/, " e $1")
    };
  }

  // Le barche delle anime: Caronte, «bianco per antico pelo», con gli occhi di fiamme (Inf., III);
  // l'angelo nocchiero, con le ali dritte verso il cielo, sul «vasello snelletto e leggero» (Purg., II)
  PERSONE.caronte = { veste: "#4b4440", piega: "#2f2a27", manto: "#2f2a27", capelli: "#e9e5dc", barbaLunga: "#ece8e0" };
  PERSONE.angelo = { veste: "#fbfaf4", piega: "#d9d3c4", manica: "#fbfaf4", capelli: "#e3c46e", aureola: true };
  NOMI.caronte = "Caronte e le anime sull'Acheronte"; NOMI.nocchiero = "L'angelo nocchiero e le anime che arrivano al Purgatorio";
  const anima = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#f1ebde" stroke="#8f8778" stroke-width=".7"><circle cx="0" cy="-15" r="3.4"/><path d="M-4.2 -10.5 Q0 -13 4.2 -10.5 L3.6 0 L-3.6 0Z"/></g>`;
  function barca(chi) {
    if (chi === "caronte") {
      const anime = [22, 32, 42, 52, 62, 72].map((x, i) => anima(x, 68, .9 + (i % 2) * .12)).join("");
      return `<svg viewBox="0 0 140 100" width="126" height="90" aria-hidden="true">
        <path d="M4 92 Q70 98 136 92" fill="none" stroke="#5f8f98" stroke-width="2" opacity=".6"/>${anime}
        <g transform="translate(85.6 3.2) scale(.62)">${figura(PERSONE.caronte)}</g>
        <circle cx="96.4" cy="14.5" r="1.4" fill="none" stroke="#d2401c" stroke-width=".9"/><circle cx="98.7" cy="14.5" r="1.4" fill="none" stroke="#d2401c" stroke-width=".9"/>
        <path d="M113 22 L95 94" stroke="#6b4a2b" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M6 62 Q70 76 130 58 L122 72 Q70 88 16 76 Z" fill="#4a3424" stroke="${INCH}" stroke-width="1.2" stroke-linejoin="round"/>
      </svg>`;
    }
    const anime = [18, 26, 34, 42, 50, 58, 66, 74, 82].map((x, i) => anima(x, 74, .78 + (i % 3) * .06)).join("");
    return `<svg viewBox="0 0 150 100" width="135" height="90" aria-hidden="true">
      <path d="M2 94 Q75 99 148 92" fill="none" stroke="#5f8f98" stroke-width="2" opacity=".6"/>${anime}
      <path d="M117 40 Q96 24 98 2 Q108 18 119 34Z" fill="#fffdf6" stroke="#b9b09c" stroke-width=".8"/>
      <path d="M121 40 Q142 24 141 1 Q131 18 120 34Z" fill="#fffdf6" stroke="#b9b09c" stroke-width=".8"/>
      <g transform="translate(108 18.1) scale(.55)">${figura(PERSONE.angelo)}</g>
      <path d="M6 72 Q75 82 144 66 L137 75 Q75 90 13 81 Z" fill="#dccca6" stroke="${INCH}" stroke-width="1.1" stroke-linejoin="round"/>
    </svg>`;
  }

  /* I custodi e le scene chiave, per le tavole: piccole miniature nello stesso stile delle figure */
  const svg = (w, h, corpo, alto = h <= 100 ? h * .9 : 96) => `<svg viewBox="0 0 ${w} ${h}" width="${(alto * w / h).toFixed(1)}" height="${alto}" aria-hidden="true">${corpo}</svg>`;
  const ombra = (cx, rx, y = 97) => `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="2.6" fill="rgba(30,15,5,.35)"/>`;
  const SPECIALI = {
    // Minosse, che giudica e si cinge con la coda (Inf., V, 4-12)
    minosse: { nome: "Minosse, che giudica le anime", disegno: () => svg(56, 100, `${ombra(28, 18)}
      <g transform="translate(8 0)">${figura({ veste: "#4a372c", piega: "#2e2119", manto: "#5b2f22", barba: "#2a1f18", capelli: "#2a1f18" })}</g>
      <path d="M21 12 L22.5 5.5 L25 11 L28 4.5 L31 11 L33.5 5.5 L35 12 Z" fill="#d4a446" stroke="${INCH}" stroke-width=".8"/>
      <path d="M28 46 C6 48 6 58 28 60 C50 62 50 72 28 74 C8 76 8 86 28 88 C44 89.5 52 90 54 96" fill="none" stroke="#3d4a2b" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M28 46 C6 48 6 58 28 60 C50 62 50 72 28 74 C8 76 8 86 28 88 C44 89.5 52 90 54 96" fill="none" stroke="#7d9a4a" stroke-width="1.2" stroke-dasharray="2 3" stroke-linecap="round"/>`) },
    // Cerbero, fiera crudele e diversa, con tre gole (Inf., VI, 13-18)
    cerbero: { nome: "Cerbero, con tre gole", alto: 64, disegno: () => svg(96, 64, `${ombra(52, 30, 61)}
      <path d="M30 34 Q52 22 80 30 Q92 33 90 44 L86 58 M80 46 L78 58 M44 46 L42 58 M36 44 L32 58" fill="none" stroke="${INCH}" stroke-width="5" stroke-linecap="round"/>
      <path d="M28 30 Q54 18 82 28 Q94 33 88 46 Q60 52 34 46 Q22 40 28 30Z" fill="#2a201b" stroke="${INCH}" stroke-width="1"/>
      <path d="M88 34 Q98 30 94 20" fill="none" stroke="#2a201b" stroke-width="3" stroke-linecap="round"/>
      ${[[10, 22, -10], [20, 10, 0], [32, 18, 8]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">
        <path d="M14 14 Q12 6 18 4" fill="none" stroke="#2a201b" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="9" cy="4" rx="8" ry="6" fill="#2a201b" stroke="${INCH}" stroke-width=".8"/><path d="M1 3 L-5 6 L1 8Z" fill="#2a201b"/>
        <path d="M5 -1 L7 -7 L10 -1Z" fill="#2a201b"/><circle cx="6" cy="2.5" r="1.4" fill="#e8401c"/><path d="M-4 6.5 L0 9 L2 7" fill="none" stroke="#f3ead6" stroke-width=".9"/></g>`).join("")}`) },
    // Pluto, il gran nemico, «maledetto lupo», con la voce chioccia (Inf., VII, 1-15)
    pluto: { nome: "Pluto, il gran nemico", disegno: () => svg(50, 100, `${ombra(25, 16)}
      <path d="M10 44 Q6 70 12 95 Q25 99 38 95 Q44 70 40 44 Q25 34 10 44Z" fill="#5a3e2c" stroke="${INCH}" stroke-width="1.1"/>
      <path d="M10 48 Q2 62 6 74 M40 48 Q48 62 44 74" fill="none" stroke="#5a3e2c" stroke-width="5" stroke-linecap="round"/>
      <path d="M14 24 Q14 12 25 12 Q36 12 36 24 Q36 34 25 38 Q14 34 14 24Z" fill="#6b4a33" stroke="${INCH}" stroke-width="1"/>
      <path d="M16 15 L14 4 L21 12 M34 15 L36 4 L29 12" fill="#6b4a33" stroke="${INCH}" stroke-width="1" stroke-linejoin="round"/>
      <path d="M20 28 Q25 40 30 28 Q25 32 20 28Z" fill="#3a2418"/><circle cx="20.5" cy="22" r="1.3" fill="#e8b23a"/><circle cx="29.5" cy="22" r="1.3" fill="#e8b23a"/>`) },
    // le tre Furie infernali, di sangue tinte, cinte d'idre verdissime, sulla torre (Inf., IX, 37-42)
    furie: { nome: "Le tre Furie sulla torre di Dite", disegno: () => svg(70, 100, `${ombra(35, 22)}
      <rect x="12" y="56" width="46" height="41" fill="#8a7e72" stroke="${INCH}" stroke-width="1.1"/>
      <path d="M12 56 v-5 h7 v5 h8 v-5 h8 v5 h8 v-5 h8 v5 h7 v-5" fill="#8a7e72" stroke="${INCH}" stroke-width="1"/>
      <path d="M20 66 h6 M44 66 h6 M30 80 h10" stroke="${INCH}" stroke-width="1" opacity=".5"/>
      ${[[11, 10], [26, 6], [41, 10]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.46)">${figura({ veste: "#9a1f14", piega: "#5e120b", capelli: "#2c1810" })}
        <path d="M8 12 q-6 -4 -3 -10 M32 12 q6 -4 3 -10 M14 8 q-2 -8 4 -10 M26 8 q2 -8 -4 -10 M10 26 q-8 2 -9 -6 M30 26 q8 2 9 -6" fill="none" stroke="#3f8a3a" stroke-width="2.4" stroke-linecap="round"/></g>`).join("")}`) },
    // Gerione, sozza imagine di froda: faccia d'uomo giusto, branche pilose, dosso dipinto di nodi e rotelle, coda forcuta (Inf., XVII, 7-27)
    gerione: { nome: "Gerione, che porta i poeti giù nel burrato", alto: 62, disegno: () => svg(130, 62, `
      <path d="M22 30 C40 18 62 40 84 30 C100 22 110 26 116 14" fill="none" stroke="${INCH}" stroke-width="15" stroke-linecap="round"/>
      <path d="M22 30 C40 18 62 40 84 30 C100 22 110 26 116 14" fill="none" stroke="#b8843f" stroke-width="13" stroke-linecap="round"/>
      <path d="M22 30 C40 18 62 40 84 30 C100 22 110 26 116 14" fill="none" stroke="#3a2a1a" stroke-width="13" stroke-dasharray="3 6" />
      <path d="M22 30 C40 18 62 40 84 30 C100 22 110 26 116 14" fill="none" stroke="#e8c98a" stroke-width="4" stroke-dasharray="1.5 7.5" stroke-dashoffset="4"/>
      <path d="M114 15 L124 4 M117 16 L128 12" stroke="#2a1d12" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M26 36 Q22 48 16 52 M36 34 Q34 46 30 52" fill="none" stroke="#6b5440" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="14" cy="26" rx="8.5" ry="9.5" fill="#ecc9a3" stroke="#c99a72" stroke-width=".8"/>
      <path d="M6 22 Q8 14 16 15 Q22 16 22 22" fill="#6b4a2b"/><path d="M10 25h2M15 25h2" stroke="${INCH}" stroke-width=".9"/><path d="M11 30 Q13.5 31 16 30" fill="none" stroke="#a0524a" stroke-width=".8"/>
      <g transform="translate(44 4) scale(.24)">${figura({ veste: "#b3261e", piega: "#7e160f", cuffia: "#f7f3ea", cappuccio: "#b3261e" })}</g>
      <g transform="translate(54 3) scale(.25)">${figura({ veste: "#2f4f8f", piega: "#1d3361", barba: "#8a8378", capelli: "#8a8378" })}</g>`) },
    // Lucifero confitto nel ghiaccio: tre facce, sei ali di vipistrello, Giuda nella bocca di mezzo (Inf., XXXIV, 28-67)
    lucifero: { nome: "Lucifero, confitto nel ghiaccio", alto: 96, disegno: () => svg(150, 110, `
      ${[-1, 1].map(s => `<g transform="translate(75 0) scale(${s} 1)">
        <path d="M6 40 L66 14 Q60 26 64 34 Q54 32 52 44 Q44 38 38 50 Q30 44 20 56 Z" fill="#2b2420" stroke="${INCH}" stroke-width="1"/>
        <path d="M6 40 L66 14 M10 44 L52 44 M14 50 L38 50" stroke="#14100e" stroke-width="1.4"/>
        <path d="M8 52 L60 52 Q54 60 56 68 Q46 64 42 72 Q34 66 26 74 Z" fill="#231d1a" stroke="${INCH}" stroke-width="1"/></g>`).join("")}
      <path d="M56 84 Q56 52 62 42 L88 42 Q94 52 94 84Z" fill="#2b2420" stroke="${INCH}" stroke-width="1.1"/>
      <path d="M58 70 Q40 74 30 86 M92 70 Q110 74 120 86" fill="none" stroke="#2b2420" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="62" cy="26" rx="9" ry="11" fill="#151211" stroke="${INCH}" stroke-width="1"/>
      <ellipse cx="88" cy="26" rx="9" ry="11" fill="#c9bc8c" stroke="${INCH}" stroke-width="1"/>
      <ellipse cx="75" cy="27" rx="11" ry="13" fill="#8a2015" stroke="${INCH}" stroke-width="1.1"/>
      <path d="M69 23h4M77 23h4" stroke="#f0b040" stroke-width="1.6" stroke-linecap="round"/><path d="M58 23h3M88 23h3" stroke="#f0b040" stroke-width="1.2" stroke-linecap="round"/>
      <ellipse cx="75" cy="33" rx="5" ry="2.6" fill="#1a0a06"/><path d="M73 35 L71 44 M77 35 L79 44" stroke="#e8dcc8" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M62 34 L61 42 M88 34 L89 42" stroke="#e8dcc8" stroke-width="1.6" stroke-linecap="round"/><circle cx="61" cy="44" r="1.8" fill="#e8dcc8"/><circle cx="89" cy="44" r="1.8" fill="#e8dcc8"/>
      <path d="M0 84 Q75 78 150 84 L150 110 L0 110Z" fill="#cfe2e8" stroke="#8fb3c0" stroke-width="1"/>
      <path d="M20 92 l10 3 M60 96 l14 -2 M104 92 l12 4 M128 100 l8 -2" stroke="#9fbccb" stroke-width="1"/>`) },
    // l'angelo portiere sul terzo grado, la veste color di cenere, la spada nuda (Purg., IX, 76-84 e 112-114)
    portiere: { nome: "L'angelo portiere, con la spada nuda", disegno: () => svg(60, 100, `
      <path d="M26 38 Q8 26 6 4 Q16 18 27 30Z" fill="#fbf8ef" stroke="#b9b09c" stroke-width=".8"/>
      <path d="M34 38 Q52 26 54 4 Q44 18 33 30Z" fill="#fbf8ef" stroke="#b9b09c" stroke-width=".8"/>
      <g transform="translate(10 0)">${figura({ veste: "#a39d90", piega: "#7e786d", manica: "#a39d90", capelli: "#e3c46e", aureola: true })}</g>
      <path d="M33 54 L50 8" stroke="#dfe6f2" stroke-width="2.4" stroke-linecap="round"/><path d="M33 54 L50 8" stroke="#ffffff" stroke-width=".8"/>
      <path d="M29 52 L37 57" stroke="#7a5a2a" stroke-width="2" stroke-linecap="round"/>
      <path d="M46 4 l2 4 l4 -1 l-3 3 l2 4 l-4 -2 l-3 3 l1 -4 l-4 -2 l4 0Z" fill="#fff2c0" opacity=".9"/>`) },
    // i due angeli della valletta, verdi come fogliette pur mo nate, con le spade affocate e spuntate (Purg., VIII, 25-36)
    valletta: { nome: "I due angeli verdi e la valletta dei principi", disegno: () => svg(96, 100, `${ombra(48, 34)}
      ${[0, 52].map(x => `<g transform="translate(${x} 4)">
        <path d="M16 36 Q2 22 4 2 Q12 18 18 30Z" fill="#9cc77a" stroke="#4f7a2a" stroke-width=".8"/><path d="M26 36 Q40 22 38 2 Q30 18 24 30Z" fill="#9cc77a" stroke="#4f7a2a" stroke-width=".8"/>
        <g transform="translate(1 0) scale(.96)">${figura({ veste: "#5f9a4f", piega: "#3d6b33", manica: "#5f9a4f", capelli: "#f0d58a" })}</g>
        <path d="M24 52 L34 26" stroke="#e86a2a" stroke-width="2.2" stroke-linecap="round"/><path d="M33 28 q3 -6 0 -10 q-2 4 -3 6" fill="#ffb84a"/></g>`).join("")}
      <path d="M20 96 q8 -6 16 0 t16 0 t16 0" fill="none" stroke="#2f4a26" stroke-width="2.4" stroke-linecap="round"/>`) },
    // un superbo, curvo sotto il masso (Purg., X, 130-135)
    superbo: { nome: "I superbi, curvi sotto i massi", alto: 70, disegno: () => svg(64, 70, `${ombra(32, 20, 67)}
      <path d="M16 66 Q15 54 20 46 Q28 38 42 40 Q50 42 52 50 L46 54 Q38 50 32 54 Q26 60 28 66Z" fill="#cfc4ad" stroke="${INCH}" stroke-width="1"/>
      <path d="M22 52 Q24 60 22 66 M34 54 Q36 60 36 66" fill="none" stroke="#a89e8c" stroke-width=".9"/>
      <circle cx="53" cy="55" r="5" fill="#ecc9a3" stroke="#c99a72" stroke-width=".7"/>
      <path d="M40 44 Q46 36 44 30 M24 44 Q20 36 22 30" fill="none" stroke="#cfc4ad" stroke-width="4" stroke-linecap="round"/>
      <path d="M8 30 Q6 12 30 9 Q56 9 54 28 Q52 40 30 40 Q8 40 8 30Z" fill="#d9d2c2" stroke="${INCH}" stroke-width="1.1"/>
      <path d="M16 20 l9 4 M36 15 l7 7 M22 32 l11 -2 M42 30 l6 2" stroke="#a89e8c" stroke-width="1"/>`) },
    // Matelda, di là dal Letè, che va cantando e scegliendo fior da fiore (Purg., XXVIII, 40-42)
    matelda: { nome: "Matelda, che sceglie fior da fiore", disegno: () => svg(52, 100, `
      <g transform="translate(6 0)">${figura({ veste: "#c45a7a", piega: "#93405a", manica: "#c45a7a", manto: "#7aa64f", capelli: "#b5813a", corona: "#e7a3b8" })}</g>
      ${[[6, 92, "#d4af37"], [12, 96, "#f6f2ea"], [40, 94, "#a3192d"], [46, 97, "#d4af37"], [30, 56, "#a3192d"], [34, 60, "#f6f2ea"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${c}" stroke="#6b5a2a" stroke-width=".5"/>`).join("")}
      <path d="M2 98 q4 -6 8 0 M36 98 q4 -6 8 0" fill="none" stroke="#4f7a2a" stroke-width="1.2"/>`) },
    // l'aquila di Giove, fatta delle anime luminose (Par., XVIII-XX)
    // la fiamma «cornuta» dell'ottava bolgia: dentro, Ulisse e Diomede; il corno maggiore è Ulisse (Inf., XXVI, 52-54 e 85-90)
    ulisse: { nome: "Ulisse e Diomede nella fiamma a due corna", disegno: () => svg(50, 100, `${ombra(25, 15)}
      <path d="M12 93 Q4 74 10 58 Q14 44 17 8 Q30 30 27 50 Q31 40 37 25 Q46 46 41 66 Q44 82 38 93 Q25 98 12 93Z" fill="#e8742a" stroke="${INCH}" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M16 90 Q10 74 15 60 Q18 48 19 28 Q27 44 25 60 Q30 52 35 42 Q40 56 37 70 Q38 84 34 90 Q25 94 16 90Z" fill="#f6c64a"/>
      <path d="M20 88 Q16 76 20 66 Q22 74 25 70 Q29 62 32 68 Q34 80 30 88 Q25 91 20 88Z" fill="#fff1b8"/>`) },
    aquila: { nome: "L'aquila delle anime giuste", alto: 70, disegno: () => {
      const punti = [];
      const tratto = (x0, y0, x1, y1, n) => { for (let i = 0; i <= n; i++) punti.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
      tratto(50, 14, 50, 60, 9); tratto(50, 60, 40, 72, 3); tratto(50, 60, 60, 72, 3);
      for (const s of [-1, 1]) { tratto(50, 30, 50 + s * 22, 18, 5); tratto(50 + s * 22, 18, 50 + s * 42, 22, 4); tratto(50 + s * 42, 22, 50 + s * 36, 38, 3); tratto(50 + s * 36, 38, 50 + s * 14, 44, 4); }
      tratto(50, 14, 56, 10, 2);
      return svg(100, 80, `<circle cx="50" cy="12" r="5" fill="#f6d37a" opacity=".5"/>` + punti.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1" fill="#e0a62c" stroke="#9a6a14" stroke-width=".4"/>`).join(""), 70);
    } }
  };
  for (const [k, v] of Object.entries(SPECIALI)) NOMI[k] = v.nome;

  // Una figura sola (per i personaggi fermi sulle tavole, come Catone) o una barca con le anime
  function singolo(p) {
    if (p === "caronte" || p === "nocchiero") return { svg: barca(p), nome: NOMI[p] };
    if (SPECIALI[p]) return { svg: SPECIALI[p].disegno(), nome: SPECIALI[p].nome };
    return { svg: `<svg viewBox="0 0 40 100" width="36" height="90" aria-hidden="true">${figura(PERSONE[p])}</svg>`, nome: NOMI[p] };
  }

  window.FIGURE = { gruppo, singolo };
})();
