(function () {
  const D = window.CAN;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const pct = (x, d = 1) => (x * 100).toFixed(d).replace(".", ",") + " %";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const baseline = D.model.classes.find((c) => c.key === "W").support / D.dataset.test;

  // ---------- Tabs (keyboard: arrows) ----------
  const tabs = $$('[role="tab"]');
  function select(tab, push = true) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      $("#" + t.getAttribute("aria-controls")).hidden = !on;
    });
    if (push) history.replaceState(null, "", "#" + tab.getAttribute("aria-controls"));
    window.scrollTo({ top: 0 });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); select(n);
    });
  });
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => select($("#" + b.dataset.go))));
  const initial = tabs.find((t) => "#" + t.getAttribute("aria-controls") === location.hash);
  if (initial) select(initial, false);

  // ---------- Overview KPIs ----------
  $("#kpis").innerHTML = [
    [D.dataset.matches.toLocaleString("fr-FR"), "matchs d'entraînement et de test", ""],
    [D.model.allFeatures, "variables par match", ""],
    [pct(D.model.accuracy.test), "précision sur le test", "règle naïve : " + pct(baseline)],
    [D.model.f1Macro.test.toFixed(2).replace(".", ","), "F1 macro (test)", "nuls difficiles à prédire"]
  ].map(([b, s, e]) => `<div class="kpi"><b>${b}</b><span>${s}</span>${e ? `<em>${e}</em>` : ""}</div>`).join("");

  // ---------- Model ----------
  const rows = [
    ["Règle naïve", baseline, "color-mix(in srgb, var(--muted) 60%, transparent)"],
    ["Validation croisée (5 plis)", D.model.accuracy.cv, "var(--violet)"],
    ["Validation", D.model.accuracy.val, "var(--gold)"],
    ["Test", D.model.accuracy.test, "var(--accent)"]
  ];
  $("#baseline").innerHTML = `<div class="cmp">${rows.map(([l, v, c]) =>
    `<div class="row"><span>${l}</span><div class="track" role="img" aria-label="${l} ${pct(v)}"><div class="fill" style="width:${v * 100}%;background:${c}"></div></div><b>${pct(v)}</b></div>`).join("")}</div>`;

  const cm = D.model.confusion, names = { D: "Nul", L: "Défaite", W: "Victoire" }, cmMax = Math.max(...cm.rows.flat());
  $("#confusion").innerHTML = `<div class="cm" role="grid" aria-label="Matrice de confusion : lignes = résultat réel, colonnes = prédiction">
    <div class="h">réel ↓ / prédit →</div>${cm.labels.map((l) => `<div class="h">${names[l]}</div>`).join("")}
    ${cm.rows.map((row, i) => `<div class="h">${names[cm.labels[i]]}</div>${row.map((v, j) => {
      const a = 0.12 + 0.75 * (v / cmMax);
      const bg = i === j ? `color-mix(in srgb, var(--accent) ${a * 100}%, transparent)` : `color-mix(in srgb, var(--red) ${a * 70}%, transparent)`;
      return `<button style="background:${bg}" data-i="${i}" data-j="${j}" aria-pressed="false" aria-label="${v} matchs ${names[cm.labels[i]]} prédits ${names[cm.labels[j]]}">${v}</button>`;
    }).join("")}`).join("")}</div>`;
  function cmInfo(el) {
    const i = +el.dataset.i, j = +el.dataset.j, v = cm.rows[i][j], tot = cm.rows[i].reduce((a, b) => a + b, 0);
    $$(".cm button").forEach((b) => b.setAttribute("aria-pressed", b === el));
    $("#cm-info").textContent = `${v} des ${tot} matchs réellement « ${names[cm.labels[i]]} » ont été prédits « ${names[cm.labels[j]]} » (${pct(v / tot, 0)}).`;
  }
  $$(".cm button").forEach((b) => { b.addEventListener("mouseenter", () => cmInfo(b)); b.addEventListener("focus", () => cmInfo(b)); b.addEventListener("click", () => cmInfo(b)); });

  $("#classes").innerHTML = `<table class="cls"><thead><tr><th>Classe</th><th>Précision</th><th>Rappel</th><th>F1</th><th>Matchs</th></tr></thead><tbody>
    ${D.model.classes.map((c) => `<tr><td>${c.label}</td><td class="n">${c.precision.toFixed(2)}</td><td class="n">${c.recall.toFixed(2)}</td><td class="n"><b>${c.f1.toFixed(2)}</b></td><td class="n">${c.support}</td></tr>`).join("")}
    </tbody></table><p class="note">Confiance moyenne des prédictions : ${pct(D.model.confidence.mean, 0)} ; ${pct(D.model.confidence.lowShare, 0)} des prédictions ont une confiance inférieure à 50 %.</p>`;

  $("#features").innerHTML = D.model.topFeatures.map(([f, d]) => `<li><code>${f}</code><span>${esc(d)}</span></li>`).join("");

  // ---------- Tournament ----------
  const rounds = { r16: D.bracket.r16, qf: D.bracket.qf, sf: D.bracket.sf, final: [D.bracket.final, D.bracket.third] };
  const roundLabel = { "Finale": "Finale", "3e": "Match pour la 3ᵉ place" };
  function realLine(m) {
    if (m.actual) {
      const ok = m.actual === m.pick;
      return `<div class="real"><span class="res ${ok ? "ok" : "ko"}">${ok ? "✓ conforme" : "✗ différent"}</span><span>Réalité : <b>${esc(m.actual)}</b> qualifié</span></div>`;
    }
    return `<div class="real"><span class="res na">non joué</span><span>${esc(m.actualNote || "Cette affiche n'a pas eu lieu.")}</span></div>`;
  }
  function renderRound(key) {
    $$("[data-round]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.round === key));
    $("#matches").innerHTML = rounds[key].map((m) => `
      <article class="match ${m.decision === "draw" ? "draw" : ""}">
        <div class="match-h"><span>${roundLabel[m.id] || m.id}</span><span>${m.decision === "model" ? "Choix du modèle" : "Nul prédit · tirage au sort"}</span></div>
        ${[m.a, m.b].map((t) => `<div class="team ${t === m.pick ? "win" : "lose"}"><span>${esc(t)}</span>${t === m.pick ? `<span class="pick">${m.decision === "model" ? "vainqueur prédit" : "tiré au sort"}</span>` : ""}</div>`).join("")}
        ${realLine(m)}
      </article>`).join("");
  }
  $$("[data-round]").forEach((b) => b.addEventListener("click", () => renderRound(b.dataset.round)));
  $("#show-real").addEventListener("change", (e) => $("#bracket").classList.toggle("hide-real", !e.target.checked));

  const all = Object.values(rounds).flat(), known = all.filter((m) => m.actual);
  const mod = known.filter((m) => m.decision === "model"), coin = known.filter((m) => m.decision === "draw");
  const ok = (a) => a.filter((m) => m.actual === m.pick).length;
  $("#scorecard").innerHTML = `
    <div><b>${ok(mod)} / ${mod.length}</b><span>matchs tranchés par le modèle conformes à la réalité (huitièmes, souvent favori contre outsider)</span></div>
    <div><b>${ok(coin)} / ${coin.length}</b><span>tirages au sort « justes » : de la chance, pas une compétence du modèle</span></div>
    <div><b>${all.length - known.length}</b><span>affiches simulées qui n'ont jamais eu lieu</span></div>`;
  renderRound("r16");

  // ---------- Simulation ----------
  const flags = {
    champion: "Six équipes (Soudan, Tanzanie, Bénin, Mozambique, RD Congo, Burkina Faso) n'apparaissent pas : elles perdaient leur huitième dans 100 % des simulations.",
    finalist: "Égypte : 0 % finaliste perdante alors qu'elle gagne 36,8 % des tournois — impossible avec un vrai tirage aléatoire.",
    third: "Égypte : 37,7 % de 3ᵉ place — elle gagnait toujours la petite finale après une demi-finale perdue au tirage au sort."
  };
  function renderMC(k) {
    $$("[data-k]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === k));
    const list = [...D.monteCarlo].sort((a, b) => b[k] - a[k]);
    const max = Math.max(...list.map((r) => r[k]), 1);
    $("#mc-bars").innerHTML = list.map((r) => {
      const flag = r.team === "Égypte" && k !== "champion";
      return `<div class="bar ${flag ? "flag" : ""}"><span>${esc(r.team)}</span><div class="track"><div class="fill" style="width:${(r[k] / max) * 100}%"></div></div><span class="v">${r[k].toFixed(1).replace(".", ",")} %</span></div>`;
    }).join("");
    $("#mc-flag").textContent = flags[k];
  }
  $$("[data-k]").forEach((b) => b.addEventListener("click", () => renderMC(b.dataset.k)));
  renderMC("champion");

  $("#sources").innerHTML = "Résultats réels : " + D.sources.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label.split(" — ")[0])}</a>`).join("");
})();
