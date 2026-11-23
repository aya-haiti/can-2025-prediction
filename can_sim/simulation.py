"""
Corrected CAN 2025 knockout simulation.

Fixes the issues documented in ANALYSIS.md:
  1. Results are SAMPLED from the classifier's predicted distribution (predict_proba),
     instead of always taking the arg-max class (which made the "Monte Carlo" deterministic).
  2. A knockout draw is resolved by a second draw weighted by the two win probabilities
     (instead of a 50/50 coin flip), and is reported as a penalty shoot-out.
  3. One local random generator per tournament (np.random.default_rng) — no global re-seeding.
  4. Single-run results and Monte Carlo accumulators use separate variables.
  5. Frequencies are returned for every team, with a 95 % confidence interval.

The model is injected through `match_proba(team1, team2) -> {"W": p, "D": p, "L": p}`,
so the notebook can plug in the trained Random Forest (feature building + scaler + predict_proba)
and the tests can use a deterministic stand-in.
"""
from __future__ import annotations

import math
from collections import Counter
from dataclasses import dataclass, field
from typing import Callable, Dict, List, Optional, Tuple

import numpy as np

MatchProba = Callable[[str, str], Dict[str, float]]

# Official AFCON 2025 round-of-16 bracket used in the notebook (R1..R8) and the pairing rules.
ROUND_OF_16: List[Tuple[str, str, str]] = [
    ("R1", "Sénégal", "Soudan"),
    ("R2", "Mali", "Tunisie"),
    ("R3", "Maroc", "Tanzanie"),
    ("R4", "Afrique du Sud", "Cameroun"),
    ("R5", "Égypte", "Bénin"),
    ("R6", "Nigeria", "Mozambique"),
    ("R7", "Algérie", "RD Congo"),
    ("R8", "Côte d'Ivoire", "Burkina Faso"),
]
QF_PAIRS = [("QF1", 1, 0), ("QF2", 3, 2), ("QF3", 6, 5), ("QF4", 4, 7)]  # winner indexes of R16
SF_PAIRS = [("SF1", 0, 3), ("SF2", 2, 1)]                              # winner indexes of QF


@dataclass
class Match:
    id: str
    team1: str
    team2: str
    winner: str
    loser: str
    outcome: str          # "W" (team1 wins), "L" (team2 wins), "D" (draw -> penalties)
    proba: Dict[str, float]


@dataclass
class Tournament:
    matches: List[Match] = field(default_factory=list)
    champion: str = ""
    finalist: str = ""
    third: str = ""
    fourth: str = ""


def _normalise(p: Dict[str, float]) -> Dict[str, float]:
    total = sum(max(p.get(k, 0.0), 0.0) for k in ("W", "D", "L"))
    if total <= 0:
        raise ValueError(f"invalid probabilities: {p}")
    return {k: max(p.get(k, 0.0), 0.0) / total for k in ("W", "D", "L")}


def play_knockout(match_id: str, t1: str, t2: str, match_proba: MatchProba, rng: np.random.Generator) -> Match:
    p = _normalise(match_proba(t1, t2))
    outcome = rng.choice(["W", "D", "L"], p=[p["W"], p["D"], p["L"]])
    if outcome == "W":
        winner = t1
    elif outcome == "L":
        winner = t2
    else:  # draw after extra time -> shoot-out weighted by the win probabilities
        pw = p["W"] / (p["W"] + p["L"]) if (p["W"] + p["L"]) > 0 else 0.5
        winner = t1 if rng.random() < pw else t2
    loser = t2 if winner == t1 else t1
    return Match(match_id, t1, t2, winner, loser, str(outcome), p)


def simulate_tournament(match_proba: MatchProba, seed: Optional[int] = None,
                        bracket: List[Tuple[str, str, str]] = ROUND_OF_16) -> Tournament:
    rng = np.random.default_rng(seed)
    t = Tournament()
    r16 = [play_knockout(mid, a, b, match_proba, rng) for mid, a, b in bracket]
    qf = [play_knockout(mid, r16[i].winner, r16[j].winner, match_proba, rng) for mid, i, j in QF_PAIRS]
    sf = [play_knockout(mid, qf[i].winner, qf[j].winner, match_proba, rng) for mid, i, j in SF_PAIRS]
    third = play_knockout("3e", sf[0].loser, sf[1].loser, match_proba, rng)
    final = play_knockout("Finale", sf[0].winner, sf[1].winner, match_proba, rng)
    t.matches = r16 + qf + sf + [third, final]
    t.champion, t.finalist = final.winner, final.loser
    t.third, t.fourth = third.winner, third.loser
    return t


def wilson_interval(k: int, n: int, z: float = 1.96) -> Tuple[float, float]:
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    den = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / den
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return (max(0.0, centre - half), min(1.0, centre + half))


def monte_carlo(match_proba: MatchProba, n: int = 1000, seed: int = 0,
                bracket: List[Tuple[str, str, str]] = ROUND_OF_16) -> Dict[str, Dict[str, object]]:
    """Returns, for every team of the bracket, the frequency of each final position with a 95 % CI."""
    teams = [team for _, a, b in bracket for team in (a, b)]
    counters = {k: Counter() for k in ("champion", "finalist", "third", "fourth", "semi")}
    seeds = np.random.SeedSequence(seed).spawn(n)  # independent streams, no overlap between runs
    for s in seeds:
        tour = simulate_tournament(match_proba, seed=s, bracket=bracket)
        counters["champion"][tour.champion] += 1
        counters["finalist"][tour.finalist] += 1
        counters["third"][tour.third] += 1
        counters["fourth"][tour.fourth] += 1
        for team in (tour.champion, tour.finalist, tour.third, tour.fourth):
            counters["semi"][team] += 1
    out = {}
    for team in teams:
        out[team] = {}
        for key, c in counters.items():
            k = c[team]
            lo, hi = wilson_interval(k, n)
            out[team][key] = {"p": k / n, "ci95": (lo, hi)}
    return out
