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

  // Una figura sola (per i personaggi fermi sulle tavole, come Catone) o una barca con le anime
  function singolo(p) {
    if (p === "caronte" || p === "nocchiero") return { svg: barca(p), nome: NOMI[p] };
    return { svg: `<svg viewBox="0 0 40 100" width="36" height="90" aria-hidden="true">${figura(PERSONE[p])}</svg>`, nome: NOMI[p] };
  }

  window.FIGURE = { gruppo, singolo };
})();
