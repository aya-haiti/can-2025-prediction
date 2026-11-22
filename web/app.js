(function () {
  const D = window.CAN;
  const $ = (s) => document.querySelector(s);
  const pct = (x, d = 1) => (x * 100).toFixed(d).replace(".", ",") + " %";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let view = "model";

  // ---------- Hero stats ----------
  const baseline = D.model.classes.find((c) => c.key === "W").support / D.dataset.test;
  $("#hero-stats").innerHTML = [
    [D.dataset.matches.toLocaleString("fr-FR"), "matchs historiques", ""],
    [D.dataset.features, "variables construites", ""],
    [pct(D.model.accuracy.test), "précision (test)", "règle naïve : " + pct(baseline)],
    ["1 000", "tournois simulés", "méthode à corriger"]
  ].map(([b, s, e]) => `<div class="stat"><b>${b}</b><span>${s}</span>${e ? `<em>${e}</em>` : ""}</div>`).join("");

  // ---------- Bracket ----------
  const rounds = [
    ["Huitièmes", D.bracket.r16],
    ["Quarts", D.bracket.qf],
    ["Demi-finales", D.bracket.sf],
    ["Finale & 3ᵉ place", [D.bracket.final, D.bracket.third]]
  ];
  const all = rounds.flatMap((r) => r[1]);

  function badge(m) {
    if (view === "model") {
      return m.decision === "model"
        ? '<span class="badge model">Modèle</span>'
        : '<span class="badge draw">Pile ou face</span>';
    }
    if (!m.actual) return '<span class="badge na">Affiche non jouée</span>';
    return m.actual === m.pick ? '<span class="badge ok">✓ Correct</span>' : '<span class="badge ko">✗ Faux</span>';
  }

  function renderBracket() {
    $("#bracket-grid").innerHTML = rounds.map(([name, ms], ri) => `
      <div class="round ${ri === 3 ? "final-col" : ""}">
        <h4>${name}</h4>
        <div class="col">
          ${ms.map((m) => `
            <button class="match" data-id="${m.id}" aria-label="${esc(m.a)} contre ${esc(m.b)}">
              ${[m.a, m.b].map((t) => `<div class="team ${t === m.pick ? "win" : "lose"}"><span>${esc(t)}</span>${t === m.pick ? "▸" : ""}</div>`).join("")}
              <div class="meta"><span class="mid">${m.id}</span>${badge(m)}</div>
            </button>`).join("")}
        </div>
      </div>`).join("");
    document.querySelectorAll(".match").forEach((el) => el.addEventListener("click", () => showDetail(el.dataset.id)));
  }

  function showDetail(id) {
    const m = all.find((x) => x.id === id);
    document.querySelectorAll(".match").forEach((el) => el.classList.toggle("sel", el.dataset.id === id));
    const how = m.decision === "model"
      ? `Le Random Forest a prédit une <b>victoire de ${esc(m.pick)}</b> (classe la plus probable).`
      : `Le Random Forest a prédit un <b>match nul</b>. En phase à élimination directe, le notebook désigne alors le vainqueur par un tirage 50/50 : ici <b>${esc(m.pick)}</b>. Ce choix ne reflète aucune information du modèle.`;
    let real = "";
    if (m.actual) real = `<p><b>Réalité :</b> ${esc(m.actual)} s'est qualifié — ${m.actual === m.pick ? "conforme à la simulation." : "différent de la simulation."}</p>`;
    else if (m.actualNote) real = `<p><b>Réalité :</b> ${esc(m.actualNote)}</p>`;
    $("#match-detail").innerHTML = `<h3>${m.id} · ${esc(m.a)} – ${esc(m.b)}</h3><p>${how}</p>${real}`;
  }

  function renderScorecard() {
    const known = all.filter((m) => m.actual);
    const mod = known.filter((m) => m.decision === "model");
    const coin = known.filter((m) => m.decision === "draw");
    const ok = (arr) => arr.filter((m) => m.actual === m.pick).length;
    $("#scorecard").innerHTML = `
      <div class="stat"><b>${ok(mod)}/${mod.length}</b><span>matchs tranchés par le modèle et conformes à la réalité</span><em>tous en 1/8, souvent face à un adversaire plus faible</em></div>
      <div class="stat"><b>${ok(coin)}/${coin.length}</b><span>matchs décidés à pile ou face « justes »</span><em>chance, pas compétence du modèle</em></div>
      <div class="stat"><b>${all.length - known.length}</b><span>affiches simulées qui n'ont jamais eu lieu</span><em>non évaluables</em></div>`;
  }

  document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
    view = b.dataset.view;
    document.querySelectorAll("[data-view]").forEach((x) => x.classList.toggle("active", x === b));
    document.body.classList.toggle("view-actual", view === "actual");
    renderBracket();
    $("#match-detail").innerHTML = "";
  }));

  // ---------- Monte Carlo ----------
  const flags = {
    champion: "Les 6 autres équipes (Soudan, Tanzanie, Bénin, Mozambique, RD Congo, Burkina Faso) n'ont jamais été affichées : avec un modèle déterministe, elles perdent leur 1/8 dans 100 % des simulations.",
    finalist: "Égypte : 0 % finaliste alors qu'elle est championne dans 36,8 % des cas. Le modèle la fait gagner contre n'importe quel adversaire en finale : elle ne peut mathématiquement jamais perdre une finale.",
    third: "Égypte : 37,7 % de 3ᵉ place — elle gagne systématiquement la petite finale quand elle perd sa demi-finale (perdue uniquement sur pile ou face)."
  };
  function renderMC(k) {
    const rows = [...D.monteCarlo].sort((a, b) => b[k] - a[k]);
    const max = Math.max(...rows.map((r) => r[k]), 1);
    $("#mc-bars").innerHTML = rows.map((r) => {
      const flagged = r.team === "Égypte" && (k === "finalist" || k === "third");
      return `<div class="bar ${flagged ? "flag" : ""}">
        <span>${esc(r.team)}${flagged ? ' <span class="flag-mark">⚠</span>' : ""}</span>
        <div class="track"><div class="fill" style="width:${(r[k] / max) * 100}%"></div></div>
        <span class="v">${r[k].toFixed(1).replace(".", ",")} %</span></div>`;
    }).join("");
    $("#mc-flag").innerHTML = "<strong>⚠ Anomalie</strong>" + flags[k];
  }
  document.querySelectorAll("#mc-tabs button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#mc-tabs button").forEach((x) => x.classList.toggle("active", x === b));
    renderMC(b.dataset.k);
  }));

  // ---------- Model ----------
  const cmpRows = [
    ["Règle naïve", baseline, "#64748b"],
    ["Validation croisée", D.model.accuracy.cv, "#60a5fa"],
    ["Validation", D.model.accuracy.val, "#a78bfa"],
    ["Test", D.model.accuracy.test, "#22c55e"]
  ];
  $("#baseline").innerHTML = `<div class="cmp">${cmpRows.map(([l, v, c]) => `
    <div class="row"><span>${l}</span><div class="track"><div class="fill" style="width:${v * 100}%;background:${c}"></div></div><b>${pct(v)}</b></div>`).join("")}</div>`;

  const cm = D.model.confusion; const cmMax = Math.max(...cm.rows.flat());
  const names = { D: "Nul", L: "Défaite", W: "Victoire" };
  $("#confusion").innerHTML = `<div class="cm"><div class="h"></div>${cm.labels.map((l) => `<div class="h">${names[l]}</div>`).join("")}
    ${cm.rows.map((row, i) => `<div class="h">${names[cm.labels[i]]}</div>${row.map((v, j) => {
      const a = 0.12 + 0.88 * (v / cmMax);
      const bg = i === j ? `rgba(34,197,94,${a})` : `rgba(239,68,68,${a * 0.7})`;
      return `<div class="c" style="background:${bg}" data-i="${i}" data-j="${j}">${v}</div>`;
    }).join("")}`).join("")}</div><div class="cm-info" id="cm-info"></div>`;
  document.querySelectorAll(".cm .c").forEach((el) => el.addEventListener("mouseenter", () => {
    const i = +el.dataset.i, j = +el.dataset.j, v = cm.rows[i][j], tot = cm.rows[i].reduce((a, b) => a + b, 0);
    $("#cm-info").textContent = `${v} matchs réellement « ${names[cm.labels[i]]} » prédits « ${names[cm.labels[j]]} » (${pct(v / tot)} de la ligne).`;
  }));

  $("#classes").innerHTML = `<table class="cls"><thead><tr><th>Classe</th><th>Précision</th><th>Rappel</th><th>F1</th><th>Matchs</th></tr></thead><tbody>
    ${D.model.classes.map((c) => `<tr><td>${c.label}</td>${["precision", "recall", "f1"].map((k) => `<td>${c[k].toFixed(2)}<span class="mini" style="width:${c[k] * 40}px"></span></td>`).join("")}<td>${c.support}</td></tr>`).join("")}
    </tbody></table><p class="small">F1 macro (test) : ${D.model.f1Macro.test.toFixed(3)}. Les matchs nuls sont la principale faiblesse.</p>`;

  const cf = D.model.confidence;
  $("#confidence").innerHTML = `<p>Confiance moyenne : <b>${pct(cf.mean)}</b></p>
    <div class="gauge"><div style="width:${cf.lowShare * 100}%;background:#ef4444"></div><div style="width:${(1 - cf.lowShare - cf.highShare) * 100}%;background:#f5b82e"></div><div style="width:${cf.highShare * 100}%;background:#22c55e"></div></div>
    <p class="small"><span style="color:#fca5a5">■</span> ${cf.lowCount} prédictions &lt; 50 % (${pct(cf.lowShare)}) · <span style="color:#fde68a">■</span> 50–70 % · <span style="color:#86efac">■</span> ${cf.highCount} prédictions ≥ 70 % (${pct(cf.highShare)})</p>`;

  $("#features").innerHTML = D.model.topFeatures.map((f) => `<li>${f}</li>`).join("");
  $("#sources").innerHTML = D.sources.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)} ↗</a></li>`).join("");

  renderBracket(); renderScorecard(); renderMC("champion");
})();
