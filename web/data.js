// Every number in this file is copied from the saved outputs of
// CAN_2025_FINAL_Restructure.ipynb (cells 10 and 12). Nothing is recomputed or invented.
// Real-world results (field `actual`) come from public match reports, listed in SOURCES.

window.CAN = {
  dataset: { matches: 8297, features: 20, train: 6139, val: 1343, test: 815 },

  model: {
    name: "Random Forest (régularisé)",
    params: { n_estimators: 100, max_depth: 8, min_samples_split: 50, min_samples_leaf: 20,
              max_features: "sqrt", class_weight: "balanced", max_leaf_nodes: 50 },
    gridBest: { max_depth: 6, min_samples_leaf: 15, min_samples_split: 30, n_estimators: 120, cv: 0.4685 },
    accuracy: { train: 0.5224, val: 0.5153, test: 0.5264, cv: 0.4584, cvStd: 0.0219 },
    f1Macro: { val: 0.4768, test: 0.5036 },
    // Test-set class report
    classes: [
      { key: "W", label: "Victoire équipe 1", precision: 0.688, recall: 0.568, f1: 0.622, support: 407 },
      { key: "L", label: "Défaite équipe 1",  precision: 0.521, recall: 0.557, f1: 0.539, support: 219 },
      { key: "D", label: "Match nul",         precision: 0.310, recall: 0.402, f1: 0.350, support: 189 }
    ],
    // Confusion matrix on the test set, rows = true class, cols = predicted (order D, L, W)
    confusion: { labels: ["D", "L", "W"], rows: [[76, 49, 64], [56, 122, 41], [113, 63, 231]] },
    confidence: { mean: 0.446, lowShare: 0.777, lowCount: 633, highShare: 0.010, highCount: 8 },
    // Ranking read from the notebook's "Top 10 Features" chart (order only)
    topFeatures: [
      ["form_momentum_diff", "Écart de forme : différence de buts sur les 5 derniers matchs (équipe 1 − équipe 2)"],
      ["fifa_rank_diff", "Écart au classement FIFA"],
      ["team1_last5_goal_diff", "Différence de buts de l'équipe 1 sur ses 5 derniers matchs"],
      ["team2_last5_goal_diff", "Différence de buts de l'équipe 2 sur ses 5 derniers matchs"],
      ["team1_last5_points", "Points pris par l'équipe 1 sur ses 5 derniers matchs"],
      ["team2_last5_points", "Points pris par l'équipe 2 sur ses 5 derniers matchs"],
      ["can_performance_diff", "Écart de taux de victoire historique en CAN"],
      ["days_since_last_match_team2", "Jours de repos de l'équipe 2"],
      ["days_since_last_match_team1", "Jours de repos de l'équipe 1"],
      ["team2_can_win_rate", "Taux de victoire historique en CAN de l'équipe 2"]
    ],
    allFeatures: 20
  },

  // Single simulation (seed = 42) exactly as printed by the notebook.
  // decision: "model" = the classifier picked a winner, "draw" = the classifier predicted a draw
  // and the winner was chosen by a 50/50 coin flip.
  bracket: {
    r16: [
      { id: "R1", a: "Sénégal", b: "Soudan", pick: "Sénégal", decision: "model", actual: "Sénégal" },
      { id: "R2", a: "Mali", b: "Tunisie", pick: "Mali", decision: "draw", actual: "Mali" },
      { id: "R3", a: "Maroc", b: "Tanzanie", pick: "Maroc", decision: "model", actual: "Maroc" },
      { id: "R4", a: "Afrique du Sud", b: "Cameroun", pick: "Cameroun", decision: "draw", actual: "Cameroun" },
      { id: "R5", a: "Égypte", b: "Bénin", pick: "Égypte", decision: "model", actual: "Égypte" },
      { id: "R6", a: "Nigeria", b: "Mozambique", pick: "Nigeria", decision: "model", actual: "Nigeria" },
      { id: "R7", a: "Algérie", b: "RD Congo", pick: "Algérie", decision: "model", actual: "Algérie" },
      { id: "R8", a: "Côte d'Ivoire", b: "Burkina Faso", pick: "Côte d'Ivoire", decision: "draw", actual: "Côte d'Ivoire" }
    ],
    qf: [
      { id: "QF1", a: "Mali", b: "Sénégal", pick: "Sénégal", decision: "draw", actual: "Sénégal" },
      { id: "QF2", a: "Cameroun", b: "Maroc", pick: "Maroc", decision: "draw", actual: "Maroc" },
      { id: "QF3", a: "Algérie", b: "Nigeria", pick: "Algérie", decision: "draw", actual: "Nigeria" },
      { id: "QF4", a: "Égypte", b: "Côte d'Ivoire", pick: "Égypte", decision: "draw", actual: "Égypte" }
    ],
    sf: [
      { id: "SF1", a: "Sénégal", b: "Égypte", pick: "Égypte", decision: "draw", actual: "Sénégal" },
      { id: "SF2", a: "Algérie", b: "Maroc", pick: "Algérie", decision: "draw", actual: null,
        actualNote: "Affiche réelle : Nigeria – Maroc (Maroc qualifié aux tirs au but)" }
    ],
    third: { id: "3e", a: "Sénégal", b: "Maroc", pick: "Sénégal", decision: "draw", actual: null,
             actualNote: "Affiche réelle différente (Égypte – Nigeria)" },
    final: { id: "Finale", a: "Égypte", b: "Algérie", pick: "Égypte", decision: "model", actual: null,
             actualNote: "Finale réelle : Sénégal – Maroc. Le statut officiel du titre a fait l'objet de sanctions et d'un recours auprès de la CAF — se référer à cafonline.com." }
  },

  // Monte Carlo table exactly as printed (top 10 only; the 6 other teams were never printed).
  monteCarlo: [
    { team: "Égypte",         champion: 36.8, finalist: 0.0,  third: 37.7 },
    { team: "Algérie",        champion: 12.8, finalist: 26.6, third: 3.3 },
    { team: "Sénégal",        champion: 12.6, finalist: 13.7, third: 12.4 },
    { team: "Nigeria",        champion: 8.1,  finalist: 16.6, third: 7.9 },
    { team: "Maroc",          champion: 7.2,  finalist: 15.0, third: 8.2 },
    { team: "Mali",           champion: 6.8,  finalist: 6.4,  third: 9.0 },
    { team: "Côte d'Ivoire",  champion: 6.1,  finalist: 5.4,  third: 6.3 },
    { team: "Tunisie",        champion: 5.5,  finalist: 6.7,  third: 5.8 },
    { team: "Afrique du Sud", champion: 2.8,  finalist: 4.6,  third: 5.4 },
    { team: "Cameroun",       champion: 1.3,  finalist: 5.0,  third: 4.0 }
  ],

  sources: [
    { label: "CAF — Morocco edge past Tanzania (1/8)", url: "https://www.cafonline.com/afcon2025/news/morocco-edge-past-tanzania-as-diaz-sends-hosts-into-afcon-quarter-finals/" },
    { label: "beIN Sports — Teams in the quarter-finals", url: "https://www.beinsports.com/en-us/soccer/africa-cup-of-nations/articles/afcon-2025-which-teams-have-reached-the-quarter-finals-2026-01-07" },
    { label: "Sahara Football — Round of 16 results", url: "https://www.saharafootball.net/afcon-2025-round-of-16-results-morocco-nigeria-egypt-senegal-reach-quarter-finals" }
  ]
};
