# System Architecture

## Overview

The Social Media Content Analyzer is a modular Node.js application designed with separation of concerns across data generation, analysis, reporting, and presentation layers.

---

## Design Principles

1. **Single Responsibility** — Each module handles one analytical domain.
2. **Pure Functions** — Analysis functions are deterministic and side-effect free.
3. **CLI/Web Duality** — Core logic is platform-agnostic; CLI and server are thin adapters.
4. **Testability** — All analyzers are independently unit-testable with mock data.

---

## Module Dependency Graph

```
                    cli.js  server.js
                       |      |
                       v      v
                    reporter.js
                       |
       +---------------+---------------+---------------+
       |               |               |               |
       v               v               v               v
 engagement.js  hashtagAnalyzer.js  timingAdvisor.js  sentiment.js
       ^               ^               ^               ^
       |               |               |               |
       +---------------+---------------+---------------+
                               |
                         dataGenerator.js
                               |
                               v
                         data/sample_posts.json
                               ^
                               |
                         competitor.js
```

---

## Data Model

### Post Schema

```javascript
{
  id: string,           // Unique post identifier (UUID)
  platform: string,     // "instagram", "twitter", "facebook", "linkedin"
  content: string,      // Post text content
  author: string,       // Username of poster
  timestamp: string,    // ISO 8601 datetime
  likes: number,        // Count of likes
  shares: number,       // Count of shares/retweets
  comments: Comment[],  // Array of comment objects
  hashtags: string[],   // Extracted hashtag strings
  reach: number,        // Estimated impressions
  mediaType: string     // "image", "video", "text", "carousel"
}
```

### Comment Schema

```javascript
{
  id: string,
  author: string,
  text: string,
  timestamp: string,
  likes: number
}
```

---

## Analysis Modules

### Engagement Module (`engagement.js`)

**Responsibility**: Calculate engagement metrics.

**Key Functions**:
- `calculateEngagementRate(post, followers)` — (likes + shares + comments) / reach * 100
- `calculateAggregateStats(posts)` — Mean, median, stddev across all posts
- `rankPostsByEngagement(posts)` — Sort posts by engagement score
- `getEngagementTrend(posts, granularity)` — Group by day/week/month

**Output Format**:
```javascript
{
  perPost: [...],
  aggregate: { meanRate, medianRate, stdDev, totalLikes, totalShares, totalComments },
  topPosts: [...],
  trend: [...]
}
```

### Hashtag Analyzer (`hashtagAnalyzer.js`)

**Responsibility**: Tag performance and trend detection.

**Key Functions**:
- `extractHashtagStats(posts)` — Frequency, avg engagement per tag
- `getTrendingHashtags(posts, limit)` — Top N tags by frequency
- `getBestPerformingHashtags(posts, limit)` — Top N tags by engagement
- `getHashtagCombinations(posts)` — Co-occurrence analysis

**Output Format**:
```javascript
{
  trending: [{ tag, count, avgEngagement }],
  bestPerforming: [{ tag, avgEngagement, totalReach }],
  combinations: [{ tags, count, avgEngagement }],
  recommendations: [...]
}
```

### Timing Advisor (`timingAdvisor.js`)

**Responsibility**: Optimal posting time recommendation.

**Key Functions**:
- `buildEngagementHeatmap(posts)` — 7x24 matrix of avg engagement
- `getBestDays(posts)` — Rank days by performance
- `getBestHours(posts)` — Rank hours by performance
- `getOptimalTimeSlots(posts, limit)` — Top N day-hour combinations

**Output Format**:
```javascript
{
  heatmap: [[hour0Day0, hour1Day0, ...], ...],  // 7 rows (days) x 24 cols (hours)
  bestDays: [{ day, avgEngagement }],
  bestHours: [{ hour, avgEngagement }],
  optimalSlots: [{ day, hour, score }]
}
```

### Sentiment Module (`sentiment.js`)

**Responsibility**: Comment sentiment classification.

**Algorithm**: Lexicon-based analysis with word matching.

**Key Functions**:
- `analyzeComment(text)` — Classify single comment
- `analyzePostComments(post)` — Aggregate sentiment for a post
- `analyzeAllComments(posts)` — Global sentiment distribution
- `getSentimentTrend(posts)` — Sentiment over time

**Output Format**:
```javascript
{
  distribution: { positive: 0.45, neutral: 0.35, negative: 0.20 },
  confidence: 0.82,
  byPost: [...],
  topPositive: [...],
  topNegative: [...]
}
```

### Competitor Module (`competitor.js`)

**Responsibility**: Simulated competitor benchmarking.

**Key Functions**:
- `generateCompetitorProfiles(count)` — Create mock competitors
- `comparePerformance(userPosts, competitors)` — Side-by-side metrics
- `getCompetitiveInsights(userPosts, competitors)` — Gap analysis

**Output Format**:
```javascript
{
  competitors: [{ name, followers, avgEngagement, postFrequency }],
  comparison: { yourRank, percentile, gapAnalysis },
  insights: [...]
}
```

---

## Reporter Module (`reporter.js`)

**Responsibility**: Aggregate all analysis outputs into a unified report.

**Pipeline**:
```
posts JSON --> engagement --> hashtags --> timing --> sentiment --> competitor
                                                            |
                                                            v
                                                     [report object]
                                                            |
                                                    +-------+-------+
                                                    |               |
                                                  format()       format()
                                                    |               |
                                                  JSON           Table
```

---

## Web Dashboard (`server.js` + `public/`)

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/posts` | Raw posts data |
| GET | `/api/engagement` | Engagement analysis |
| GET | `/api/hashtags` | Hashtag analytics |
| GET | `/api/timing` | Timing recommendations |
| GET | `/api/sentiment` | Sentiment distribution |
| GET | `/api/competitors` | Competitor comparison |
| GET | `/api/report` | Full aggregated report |

### Frontend Architecture

- **HTML**: Semantic sections for each dashboard panel.
- **CSS**: CSS Grid layout, CSS variables for theming, responsive breakpoints.
- **JS**: Fetch API calls, SVG chart rendering, DOM manipulation (no external chart library).

---

## Testing Strategy

| Module | Test File | Coverage Focus |
|--------|-----------|---------------|
| engagement | `test_engagement.js` | Rate calc, aggregation, ranking |
| hashtagAnalyzer | `test_hashtagAnalyzer.js` | Frequency, performance, combinations |
| timingAdvisor | `test_timingAdvisor.js` | Heatmap, slot ranking, edge cases |
| sentiment | `test_sentiment.js` | Classification, confidence, distribution |

---

## Error Handling

All modules follow consistent error handling:

```javascript
function analyze(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }
  if (posts.length === 0) {
    return { /* empty result with defaults */ };
  }
  // ... analysis logic
}
```

Input validation at module boundaries ensures downstream functions receive valid data.

---

## Performance Considerations

- O(n) algorithms for single-pass analysis over posts.
- O(n * m) for hashtag extraction where m = avg hashtags per post (typically small).
- Sentiment analysis uses pre-built lexicon maps for O(1) word lookup.
- Heatmap generation uses Array(7).fill(Array(24)) for constant-time matrix ops.
