"""Invariants of the corrected simulation (run: python -m pytest tests)."""
import os
import sys

import numpy as np
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from can_sim.simulation import (ROUND_OF_16, monte_carlo, play_knockout,  # noqa: E402
                                simulate_tournament, wilson_interval)

TEAMS = [t for _, a, b in ROUND_OF_16 for t in (a, b)]
STRENGTH = {t: 1.0 + (len(TEAMS) - i) * 0.15 for i, t in enumerate(TEAMS)}  # stand-in for the trained model


def stand_in(t1, t2):
    """Bradley-Terry style W/D/L probabilities — only used to test the simulation mechanics."""
    s1, s2 = STRENGTH[t1], STRENGTH[t2]
    draw = 0.25
    w = (1 - draw) * s1 / (s1 + s2)
    return {"W": w, "D": draw, "L": 1 - draw - w}


def dominant(t1, t2):
    """Égypte always predicted as the most likely winner (like the original arg-max model)."""
    if t1 == "Égypte":
        return {"W": 0.55, "D": 0.25, "L": 0.20}
    if t2 == "Égypte":
        return {"W": 0.20, "D": 0.25, "L": 0.55}
    return stand_in(t1, t2)


def test_tournament_positions_are_distinct_and_consistent():
    for seed in range(200):
        t = simulate_tournament(stand_in, seed=seed)
        podium = [t.champion, t.finalist, t.third, t.fourth]
        assert len(set(podium)) == 4, podium
        final = t.matches[-1]
        assert {final.team1, final.team2} == {t.champion, t.finalist}
        assert len(t.matches) == 16


def test_frequencies_sum_to_one_for_each_position():
    res = monte_carlo(stand_in, n=500, seed=1)
    for key in ("champion", "finalist", "third", "fourth"):
        assert sum(res[t][key]["p"] for t in TEAMS) == pytest.approx(1.0)
    assert sum(res[t]["semi"]["p"] for t in TEAMS) == pytest.approx(4.0)


def test_a_favourite_can_lose_a_final_now():
    """Regression for the '0 % finalist' bug: with sampling, the favourite sometimes loses the final."""
    res = monte_carlo(dominant, n=2000, seed=2)
    egy = res["Égypte"]
    assert egy["champion"]["p"] > 0.2
    assert egy["finalist"]["p"] > 0.0
    # a team cannot be both champion and third in the same run, so P(champion)+P(third) <= P(semi)
    assert egy["champion"]["p"] + egy["finalist"]["p"] + egy["third"]["p"] + egy["fourth"]["p"] == pytest.approx(egy["semi"]["p"])


def test_reproducible_with_seed_and_varies_without():
    a = simulate_tournament(stand_in, seed=42).champion
    b = simulate_tournament(stand_in, seed=42).champion
    assert a == b
    champions = {simulate_tournament(stand_in, seed=s).champion for s in range(100)}
    assert len(champions) > 1


def test_draw_is_resolved_by_weighted_shootout():
    rng = np.random.default_rng(0)
    wins = sum(play_knockout("x", "A", "B", lambda a, b: {"W": 0.0, "D": 1.0, "L": 0.0}, rng).winner == "A"
               for _ in range(2000))
    assert 900 < wins < 1100  # equal win probabilities -> ~50/50
    rng = np.random.default_rng(0)
    m = play_knockout("x", "A", "B", lambda a, b: {"W": 0.3, "D": 0.7, "L": 0.0}, rng)
    assert m.winner == "A"     # if B can never win, A wins the shoot-out too


def test_wilson_interval():
    lo, hi = wilson_interval(368, 1000)
    assert lo < 0.368 < hi and hi - lo < 0.07
