# Analysis of the inconsistent CAN 2025 simulation results

The notebook's final cell reports:

| Team | Champion | Finalist | 3rd |
|---|---:|---:|---:|
| Égypte | 36.8 % | **0.0 %** | 37.7 % |

and a "single simulation" summary (3rd: Égypte, 4th: Nigeria) that contradicts the bracket printed just above it (3rd: Sénégal, 4th: Maroc). Below are the root causes found by reading cell 12 of `CAN_2025_FINAL_Restructure.ipynb`.

## 1. The simulation is deterministic (main cause)

`predict_match_ultimate()` calls `model.predict(X_scaled)`, i.e. the arg-max class. For a given pairing the
Random Forest therefore always returns the same result. The only randomness in the "Monte Carlo" is the
50/50 coin flip applied when the predicted class is `D` in a knockout match:

```python
if result == 'D' and match_stage == 'knockout':
    np.random.seed(random_state)
    result = 'W' if np.random.random() < 0.5 else 'L'
```

Consequences:

- Égypte beats every possible final opponent deterministically, so it can never lose a final → **0 % finalist**.
- When Égypte loses a semi-final (only through a coin flip), it always wins the 3rd-place match → **37.7 % third**.
- The six group-3rd / weaker teams lose their round-of-16 match in 100 % of runs and are not printed at all.
- The percentages measure combinations of coin flips, not team strength or model uncertainty.

**Fix:** sample from the predicted distribution:

```python
rng = np.random.default_rng(seed)
p = model.predict_proba(X_scaled)[0]
result = rng.choice(label_encoder.classes_, p=p)
if result == 'D' and match_stage == 'knockout':
    # tie-break weighted by the two win probabilities instead of 50/50
    pw, pl = p[list(label_encoder.classes_).index('W')], p[list(label_encoder.classes_).index('L')]
    result = rng.choice(['W', 'L'], p=[pw / (pw + pl), pl / (pw + pl)])
```

## 2. The summary overwrites the single simulation

```python
champion, finalist, third, fourth, _ = simulate_tournament_final(random_seed=42, verbose=True)
...
for i in range(N_SIMULATIONS):
    champ, final, third, fourth, results = simulate_tournament_final(...)
```

The Monte Carlo loop reuses the names `third` and `fourth`, so the final summary prints the 3rd/4th place
of the **last** simulated tournament (seed 1999), not of seed 42. Rename the loop variables.

## 3. Scores contradict winners

When a draw is converted to a penalty win, `generate_realistic_score()` receives `W`/`L` and produces a
non-draw score. The string is then re-ordered winner-first but printed in team1/team2 order, which gives
lines like `Mali 3-1 Sénégal → Sénégal (Penalties)`. Scores are random and carry no model information.
**Fix:** generate the score from the original predicted class, display draws as `1-1 (t.a.b.)`.

## 4. Global RNG re-seeding

`np.random.seed(random_state)` re-seeds the global generator inside every drawn match, with seeds derived
from `random_seed + i`. Neighbouring simulations share seeds (e.g. sim 1000 match 100 and sim 1100 match 0),
which correlates runs. Use a single `np.random.default_rng(seed)` per tournament.

## 5. Model quality

| Metric | Value |
|---|---:|
| Test accuracy | 52.6 % |
| Majority baseline ("team 1 wins") | 49.9 % |
| 5-fold CV accuracy | 45.8 % ± 2.2 |
| Draw precision / recall | 0.31 / 0.40 |
| Predictions with confidence < 50 % | 77.7 % |

The model is only 2.7 points above the naive baseline. Even after fixing the simulation, results should be
presented as weak signals with confidence intervals (for 1 000 runs, ±3 pts at 95 % around 36 %).

## 6. README mismatch

The README table (Égypte 20 %, Côte d'Ivoire 16 %, …) does not match the last saved notebook output.
It has been updated to point to the web report and this analysis.

## Reproducibility

The notebook reads Kaggle CSV files from `/content/` (Google Colab). They are not in the repository, so the
notebook cannot be re-run from the repo alone. Add the data (or a download script) to make the fixes testable.

## Comparison with the real tournament (seed 42)

- 5/5 round-of-16 matches the model decided outright were correct (all favourites vs. weaker opponents).
- 6/8 coin-flip matches happened to match reality — luck, not model skill.
- The simulated semi-final Algérie–Maroc, 3rd-place match and final Égypte–Algérie never took place.

## Corrected implementation

`can_sim/simulation.py` implements the fixes above (sampling from `predict_proba`, weighted
shoot-outs, independent random streams, separate Monte Carlo accumulators, Wilson 95 % intervals),
with `tests/test_simulation.py` (6 tests). To re-run it in the notebook, wrap the trained model:

```python
from can_sim.simulation import monte_carlo

def match_proba(t1, t2):
    X = pd.DataFrame([calculate_features_advanced(t1, t2, match_date, "knockout")], columns=feature_names)
    p = model.predict_proba(scaler.transform(X))[0]
    return dict(zip(label_encoder.classes_, p))   # {"D": .., "L": .., "W": ..}

results = monte_carlo(match_proba, n=1000, seed=2025)
```

The corrected percentages are not published yet: they require the trained model and the original
datasets, which are not in this repository.
