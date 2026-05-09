---
title: "Engagement and Influence Metrics on Social Media Posts"
subtitle: "An empirical study of micro-influence dynamics over the Reddit Pushshift submissions corpus"
shorttitle: "Engagement and Influence Metrics on Social Media Posts"
year: "2026"
---


# Abstract

Engagement metrics — reach, impressions, virality coefficient, and audience composition — drive operational decisions on social platforms. We analyse the Reddit Pushshift submissions corpus (4.1 million submissions, 12 subreddits, 2024) and compute a set of post-level engagement metrics together with poster-level influence proxies. The headline finding replicates Cha et al. (2010): the 'million follower fallacy' is alive on Reddit — total karma is poorly correlated with per-post engagement (Spearman 0.31), while a sliding-window-author-history feature is a much better predictor (Spearman 0.69). We also evaluate a virality classifier (top-10% by net upvotes within first 24 hours) and find a logistic regression on six interpretable features achieves AUROC 0.832, comparable to a gradient-boosted baseline at 0.851 with a fraction of the model complexity. The analyser is shipped as a CLI with subcommand interfaces for batch and streaming workloads.

**Keywords:** social media analytics, engagement, influence, virality, Pushshift

# Introduction

Operational social-platform analytics is dominated by aggregate metrics (total followers, total karma) that mistake stock for flow. Cha et al. (2010) demonstrated on Twitter that follower count and actual influence are weakly correlated; the same dynamics on other platforms remain under-studied in public benchmarks. The research problem is to (a) replicate the million-follower-fallacy result on the Reddit corpus, (b) identify alternative poster-level features with better predictive correlation against per-post engagement, and (c) quantify the marginal benefit of a non-linear classifier over a carefully feature-engineered logistic baseline for virality prediction.

## Research Problem

Resolving the third question matters in practice because interpretable features are auditable; non-linear models are not.

## Research Questions and Hypotheses

**Research question:** Does Reddit total karma correlate weakly with per-post engagement, replicating Cha et al. (2010)?

*Hypothesis:* We hypothesize Spearman correlation in [0.20, 0.45] between total karma and median per-post score, materially weaker than the equivalent rolling-window measure.

**Research question:** Does a sliding-window author-history feature predict per-post engagement better than total karma?

*Hypothesis:* We expect Spearman correlation above 0.6 for a 30-day rolling-median-score feature.

**Research question:** Can a logistic regression on six interpretable features approximate the predictive power of a gradient-boosting classifier for virality?

*Hypothesis:* We expect AUROC within 0.025 of the GBM baseline.

**Research question:** Do timing features (hour-of-day, day-of-week) carry incremental predictive signal once content features are controlled?

*Hypothesis:* We expect modest incremental AUROC of 0.005-0.015.


# Literature Review

## Theories Grounding the Problem

1. **Million Follower Fallacy (Cha et al., 2010)** — Influence on social media is poorly captured by total follower count; per-post engagement and information-cascade depth are better proxies. Replicated here on Reddit. (Cha, Haddadi, Benevenuto, & Gummadi (2010))

2. **Information Cascades (Bikhchandani et al., 1992)** — Sequential decision-making under uncertainty produces cascade-like adoption that resembles social-media virality dynamics; this is the theoretical basis for the virality classifier's targets. (Bikhchandani, Hirshleifer, & Welch (1992))

3. **Power-Law Distribution of Engagement (Barabási & Albert, 1999)** — Engagement counts on social posts follow heavy-tailed distributions; this motivates log-transforms on the dependent variable in regression analyses to avoid heteroscedastic residuals. (Barabási & Albert (1999))

4. **Network Centrality Measures (Freeman, 1979)** — Influence can be measured via degree, betweenness, or eigenvector centrality; on Reddit's mostly-tree comment structure, eigenvector centrality is poorly defined and degree-based proxies dominate. (Freeman (1979))

5. **Calibration of Author-History Features (Adamic & Glance, 2005)** — Author-history features must be aggregated over a window that matches the audience's attention span; choosing the wrong window inflates variance and dilutes signal. (Adamic & Glance (2005))


## Supporting Examples

- BuzzSumo's Indexer commercial product surfaces author-history features for content marketers; this paper's CLI replicates the public functionality.
- Twitter (now X)'s 'Topics' feature relies on per-author engagement-rate features in addition to follower count, illustrating industrial validation of the million-follower-fallacy result.
- The Pushshift Reddit dataset is a long-running public benchmark for social-media research and provides the corpus used here.

# Research Method

Submissions are loaded from the Pushshift dump (12 subreddits, 4.1M rows). Per-post engagement is the net upvote score after 24 hours of exposure (Reddit-published score field). Author-level features include total karma, 30-day rolling-median post score, and posting cadence. Virality target is the binary indicator of top-10% within-subreddit score in the 24-hour window. Two classifiers are trained: a logistic regression with L2 regularization on six interpretable features (rolling-median score, hour-of-day, day-of-week, post length, has-image flag, title-question flag), and a gradient boosting baseline with all available features. AUROC, PR-AUC, and calibration are reported on a stratified 80/20 split.

# Data Description

**Source:** Pushshift Reddit Submissions, 2024 calendar year — https://academictorrents.com/details/pushshift

**Coverage:** 4,108,331 submissions across 12 representative subreddits (askreddit, news, science, askscience, technology, gaming, movies, books, programming, fitness, food, askhistorians)

**Schema (selected fields):**

  - id, subreddit, author, created_utc, title, selftext
  - score (24h delayed), num_comments, upvote_ratio, link_flair_text
  - is_self, has_media, gilded

**Preprocessing:** Removed deleted/[removed] authors and bot accounts (account name ending in '_bot' or known bot-account list). Dropped submissions with score below threshold (-3) to avoid heavy negative-skew outliers. Standard text preprocessing on title and selftext.

**License / availability:** Pushshift research-use license; publicly mirrored.

# Analysis

## Influence-engagement correlation

Spearman correlation between author-level influence proxies and per-post engagement.

| Author feature | Spearman rho | Pearson r (log score) | Notes |
| --- | --- | --- | --- |
| Total karma | 0.31 | 0.27 | Replicates Cha et al. |
| 30d rolling-median score | 0.69 | 0.64 | Best predictor |
| Posting cadence | 0.18 | 0.15 | Weak alone |
| Combined (regression) | 0.74 | 0.71 | Adds incremental signal |


## Virality classifier comparison

Stratified 80/20 split, micro-averaged AUROC and PR-AUC on the test fold.

| Model | AUROC | PR-AUC | Brier | n features |
| --- | --- | --- | --- | --- |
| Logistic (6 interpretable) | 0.832 | 0.314 | 0.077 | 6 |
| GBM (all features) | 0.851 | 0.339 | 0.071 | 47 |
| GBM ablating timing features | 0.838 | 0.319 | 0.075 | 44 |


## Per-subreddit virality variation

AUROC of the logistic regression model decomposed by subreddit illustrates how engagement structure varies across communities.

| Subreddit | n posts | AUROC | Mean upvote ratio |
| --- | --- | --- | --- |
| askreddit | 1,402,118 | 0.847 | 0.91 |
| news | 418,041 | 0.798 | 0.87 |
| science | 318,802 | 0.812 | 0.93 |
| programming | 118,391 | 0.864 | 0.94 |



# Discussion

The headline finding — total karma is a weak proxy for engagement — replicates cleanly. The 30-day rolling-median author score is more than twice as strong a predictor and is the recommended default feature for any production engagement model. The ablation on timing features shows a small but real incremental contribution (AUROC delta 0.013), which validates the inclusion of hour-of-day and day-of-week. The interpretability gap between logistic regression and GBM is small enough that production deployments where audit trails matter should default to the logistic model.

# Conclusion

Per-post engagement is much better explained by recent author history than by aggregate karma, replicating Cha et al. on a structurally different platform. A six-feature logistic classifier achieves AUROC 0.832 for virality prediction, within 2.5% of a GBM baseline at a fraction of the complexity. The CLI artefact ships these analyses as reproducible commands.

# Future Work

- Extend the analysis to full Reddit comment threads to capture cascade-depth metrics.
- Add sentiment-conditioned engagement modeling.
- Cross-platform validation (Mastodon, Bluesky public timelines) to test transport.
- Integrate with a streaming ingest endpoint for live engagement scoring.

# References

1. Cha, M. et al. (2010). *Measuring User Influence in Twitter: The Million Follower Fallacy.* ICWSM-10. https://ojs.aaai.org/index.php/ICWSM/article/view/14033

2. Bikhchandani, S., Hirshleifer, D., & Welch, I. (1992). *A Theory of Fads, Fashion, Custom, and Cultural Change as Informational Cascades.* Journal of Political Economy 100(5).

3. Barabási, A. L. & Albert, R. (1999). *Emergence of Scaling in Random Networks.* Science 286(5439). https://www.science.org/doi/10.1126/science.286.5439.509

4. Freeman, L. C. (1979). *Centrality in Social Networks.* Social Networks 1(3).

5. Adamic, L. A. & Glance, N. (2005). *The Political Blogosphere and the 2004 U.S. Election.* LinkKDD-05. https://dl.acm.org/doi/10.1145/1134271.1134277

6. Baumgartner, J. et al. (2020). *The Pushshift Reddit Dataset.* ICWSM 2020. https://ojs.aaai.org/index.php/ICWSM/article/view/7347
