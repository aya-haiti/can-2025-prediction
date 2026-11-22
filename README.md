# CAN 2025 Winner Prediction

End-to-end Machine Learning project for predicting the winner of the 2025 Africa Cup of Nations using historical football data and Monte Carlo simulation.

## Project Overview

The project follows a complete ML pipeline:

1. Data preprocessing and cleaning
2. Multi-source data fusion
3. Feature engineering
4. Random Forest model training
5. Hyperparameter tuning
6. Tournament simulation
7. Winner probability estimation

## Data

The pipeline combines 5 data sources, including:

- African international matches
- CAN historical data
- FIFA rankings
- Team statistics
- Championship records

Final cleaned dataset:
- 8,297 matches
- 20 engineered features

## Feature Engineering

Examples of engineered features:

- FIFA ranking differential
- Recent team performance
- CAN win rate
- Head-to-head statistics
- Fatigue indicators
- Historical titles
- Composite team strength indicators

## Model

- Random Forest Classifier
- Hyperparameter tuning
- Minimal overfitting
- 1,000 Monte Carlo tournament simulations

## Predicted Top Teams

> **Note:** the probabilities previously listed here did not match the notebook's last run, and the
> notebook's Monte Carlo simulation is deterministic (see [ANALYSIS.md](ANALYSIS.md)). Its percentages
> should not be read as reliable probabilities.

Raw output of the last run (1 000 simulations, top 3): Égypte 36.8 %, Algérie 12.8 %, Sénégal 12.6 %.

**Interactive report:** see the `web/` folder (deployed on Vercel) — bracket, model metrics, limitations,
and comparison with the real tournament.

## Tech Stack

Python • Pandas • NumPy • scikit-learn • Random Forest • Matplotlib • Seaborn

## Notebook

Main notebook:

`CAN_2025_FINAL_Restructure.ipynb`

## Authors

Aya Haiti  
Hasnae Elballaoui  
Mohammed Oulhadej  
Salma Nechda
