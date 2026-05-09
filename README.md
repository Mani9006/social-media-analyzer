# Social Media Content Analyzer

> a Node.js CLI tool and web dashboard for analyzing social media post performance, engagement rates, hashtag trends, sentiment analysis, and optimal posting recommendations.

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D16.0.0-green.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-Jest-red.svg)](https://jestjs.io/)
[![ESLint](https://img.shields.io/badge/Lint-ESLint-blue.svg)](https://eslint.org/)

---

## Features

- **Mock Data Generator**: Generate realistic social media posts with likes, shares, comments, timestamps, and hashtags.
- **Engagement Rate Calculator**: Compute per-post and aggregate engagement metrics (likes, shares, comments, reach).
- **Hashtag Analyzer**: Identify trending tags, compute performance per hashtag, and discover optimal tag combinations.
- **Optimal Timing Advisor**: Recommend the best days and hours to post based on historical engagement patterns.
- **Sentiment Analysis**: Analyze comment sentiment (positive, neutral, negative) with confidence scoring.
- **Competitor Comparison**: Simulate competitor benchmarking to compare your performance against industry peers.
- **Report Generation**: Export detailed analytics reports in JSON or console-friendly formats.
- **Web Dashboard**: Interactive Express.js dashboard with charts and visual insights.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 16+ |
| CLI | Custom `process.argv` parser |
| Web Server | Express.js 4 |
| Frontend | Vanilla HTML5 / CSS3 / ES6+ |
| Testing | Jest |
| Linting | ESLint |

---

## Quick Start

```bash
# 1. Clone or create the project
cd project_10_social_analyzer

# 2. Install dependencies
npm install

# 3. Generate sample data
npm run generate-data

# 4. Run CLI report
npm run cli -- report --input data/sample_posts.json

# 5. Start the web dashboard
npm start
```

---

## CLI Usage

```bash
# General help
node src/cli.js --help

# Generate mock data
node src/cli.js generate --count 200 --output data/my_posts.json

# Full analytics report
node src/cli.js report --input data/sample_posts.json --format json

# Engagement summary only
node src/cli.js engagement --input data/sample_posts.json

# Hashtag analysis
node src/cli.js hashtags --input data/sample_posts.json --top 10

# Optimal posting times
node src/cli.js timing --input data/sample_posts.json

# Sentiment analysis
node src/cli.js sentiment --input data/sample_posts.json

# Competitor comparison
node src/cli.js competitor --input data/sample_posts.json

# Export report to file
node src/cli.js report --input data/sample_posts.json --output reports/analysis.json
```

### CLI Options

| Flag | Description | Default |
|------|-------------|---------|
| `--input, -i` | Path to posts JSON file | `data/sample_posts.json` |
| `--output, -o` | Path to write report | stdout |
| `--format, -f` | Output format: `json`, `table`, `csv` | `table` |
| `--count, -c` | Number of posts to generate | `100` |
| `--top, -t` | Limit top results | `10` |

---

## Web Dashboard

```bash
npm start
# Server running at http://localhost:3000
```

### Dashboard Sections

1. **Overview Cards** — Total posts, avg engagement rate, best performing post, follower count.
2. **Engagement Chart** — Bar chart of likes, shares, comments per post.
3. **Hashtag Cloud** — Visual tag frequency with performance coloring.
4. **Heatmap** — Day/hour engagement heatmap for optimal timing.
5. **Sentiment Distribution** — Pie chart of positive, neutral, negative sentiment.
6. **Competitor Table** — Side-by-side comparison with simulated competitors.

---

## Screenshots

> ![Dashboard Overview](docs/screenshots/dashboard-overview.png)
> *Dashboard overview with engagement metrics and charts.*

> ![Hashtag Analysis](docs/screenshots/hashtag-analysis.png)
> *Hashtag performance analysis section.*

> ![Timing Heatmap](docs/screenshots/timing-heatmap.png)
> *Optimal posting time heatmap visualization.*

---

## Project Structure

```
project_10_social_analyzer/
├── src/
│   ├── cli.js              # CLI entry point with command routing
│   ├── dataGenerator.js    # Mock social media data generator
│   ├── engagement.js       # Engagement rate calculations
│   ├── hashtagAnalyzer.js  # Hashtag trend & performance analysis
│   ├── timingAdvisor.js    # Optimal posting time recommender
│   ├── sentiment.js        # Comment sentiment analysis engine
│   ├── competitor.js       # Competitor comparison simulator
│   ├── reporter.js         # Report generation & formatting
│   └── server.js           # Express web dashboard server
├── public/
│   ├── index.html          # Dashboard HTML
│   ├── css/
│   │   └── dashboard.css   # Dashboard styles
│   └── js/
│       └── dashboard.js    # Dashboard client logic & charts
├── tests/
│   ├── test_engagement.js
│   ├── test_hashtagAnalyzer.js
│   ├── test_timingAdvisor.js
│   └── test_sentiment.js
├── data/
│   └── sample_posts.json   # Auto-generated sample data
├── docs/
│   └── architecture.md     # System architecture documentation
├── package.json
├── README.md
├── LICENSE
├── .gitignore
```

---

## Architecture

See [docs/architecture.md](docs/architecture.md) for detailed system design, data flow diagrams, and module interaction patterns.

### High-Level Flow

```
[Data Generator] --> [Posts JSON] --> [Analyzers]
                                         |
                    +--------------------+--------------------+
                    |                    |                    |
              [Engagement]      [Hashtag/Timing]      [Sentiment]
                    |                    |                    |
                    +--------------------+--------------------+
                                         |
                                   [Reporter]
                                         |
                              +----------+----------+
                              |                     |
                         [CLI Output]        [Dashboard API]
                                                   |
                                             [Web Frontend]
```

---

## Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

---

## Future Improvements

- [ ] Connect to real social media APIs (Twitter/X, Instagram, LinkedIn)
- [ ] Add time-series trend forecasting with moving averages
- [ ] Implement user authentication and multi-account support
- [ ] Add data persistence with MongoDB or PostgreSQL
- [ ] Export reports to PDF and Excel formats
- [ ] Add real-time WebSocket updates to dashboard
- [ ] Machine learning-based sentiment analysis model
- [ ] A/B testing framework for post content
- [ ] Scheduled report generation with email delivery
- [ ] Docker containerization for easy deployment

---

## License

[MIT](LICENSE) © 2024 Social Media Content Analyzer

---

<!-- showcase:start -->

## Research Report

**Engagement and Influence Metrics on Social Media Posts**

_An empirical study of micro-influence dynamics over the Reddit Pushshift submissions corpus_

A self-contained research-grade report (Abstract, Introduction, Research Problem, Research Questions, Literature Review, Research Method, Data Description, Analysis, Discussion, Conclusion, Future Work, References) is published with this repository.

[Read the full report (PDF)](docs/research_report.pdf)

**Keywords:** social media analytics, engagement, influence, virality, Pushshift

![Research metrics](docs/research_metrics.png)

## Architecture

```mermaid
flowchart LR
    A[Posts Input] --> B[Engagement Analyzer]
    B --> C1[Reach Metrics]
    B --> C2[Sentiment]
    B --> C3[Hashtag Trends]
    C1 & C2 & C3 --> D[Insights Report]
    D --> E[Visualization]
```

## Test Results

![Test results](docs/test_results.png)

**96 passing**, **0 failing**, **0 skipped** (total 96, framework: Jest)

## References & Further Reading

- Cha, M. et al. (2010). *Measuring User Influence in Twitter: The Million Follower Fallacy.* ICWSM-10. [↗](https://ojs.aaai.org/index.php/ICWSM/article/view/14033)

## Author

**Manikanta Reddy Mandadhi** — Senior Data Scientist (RAG / Agentic AI)

GitHub: [@Mani9006](https://github.com/Mani9006/social-media-analyzer) · LinkedIn: [reddy1999](https://www.linkedin.com/in/reddy1999) · Portfolio: [manikantabio.com](https://www.manikantabio.com)

<!-- showcase:end -->
