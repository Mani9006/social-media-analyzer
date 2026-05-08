/**
 * server.js — Express Web Dashboard Server
 *
 * Serves the analytics dashboard and provides REST API endpoints
 * for all analysis modules.
 */

'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');

const dataGenerator = require('./dataGenerator');
const engagement = require('./engagement');
const hashtagAnalyzer = require('./hashtagAnalyzer');
const timingAdvisor = require('./timingAdvisor');
const sentiment = require('./sentiment');
const competitor = require('./competitor');
const reporter = require('./reporter');

// ------------------------------------------------------------------
// Configuration
// ------------------------------------------------------------------

const PORT = process.env.PORT || 3000;
const DATA_PATH = process.env.DATA_PATH || path.join(__dirname, '..', 'data', 'sample_posts.json');

// ------------------------------------------------------------------
// App Setup
// ------------------------------------------------------------------

const app = express();
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.json());

// ------------------------------------------------------------------
// Data Loader Middleware
// ------------------------------------------------------------------

function loadPosts() {
  if (!fs.existsSync(DATA_PATH)) {
    console.log('No data found. Generating sample posts...');
    dataGenerator.generateAndSave(100, DATA_PATH);
  }

  const raw = fs.readFileSync(DATA_PATH, 'utf8');
  const posts = JSON.parse(raw);

  if (!Array.isArray(posts)) {
    throw new Error('Invalid data format: expected array of posts');
  }

  return posts;
}

// ------------------------------------------------------------------
// API Routes
// ------------------------------------------------------------------

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Raw posts data
app.get('/api/posts', (req, res) => {
  try {
    const posts = loadPosts();
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : posts.length;
    res.json(posts.slice(0, limit));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Engagement analysis
app.get('/api/engagement', (req, res) => {
  try {
    const posts = loadPosts();
    const aggregate = engagement.calculateAggregateStats(posts);
    const topPosts = engagement.rankPostsByEngagement(posts, 'rateByReach', 10);
    const trend = engagement.getEngagementTrend(posts, 'week');
    const byPlatform = engagement.compareByPlatform(posts);
    const byMediaType = engagement.compareByMediaType(posts);

    res.json({
      aggregate,
      topPosts,
      trend,
      byPlatform,
      byMediaType
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Hashtag analysis
app.get('/api/hashtags', (req, res) => {
  try {
    const posts = loadPosts();
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 10;
    const recommendations = hashtagAnalyzer.getHashtagRecommendations(posts, limit);
    res.json(recommendations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Timing analysis
app.get('/api/timing', (req, res) => {
  try {
    const posts = loadPosts();
    const insights = timingAdvisor.getTimingInsights(posts);
    res.json(insights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sentiment analysis
app.get('/api/sentiment', (req, res) => {
  try {
    const posts = loadPosts();
    const analysis = sentiment.analyzeAllComments(posts);
    const trend = sentiment.getSentimentTrend(posts, 'week');
    res.json({ ...analysis, trend });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Competitor comparison
app.get('/api/competitors', (req, res) => {
  try {
    const posts = loadPosts();
    const count = req.query.count ? parseInt(req.query.count, 10) : 5;
    const competitors = competitor.generateCompetitorProfiles(count);
    const insights = competitor.getCompetitiveInsights(posts, competitors);
    res.json(insights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Full report
app.get('/api/report', (req, res) => {
  try {
    const posts = loadPosts();
    const report = reporter.generateReport(posts);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Regenerate data
app.post('/api/generate', (req, res) => {
  try {
    const count = req.body.count || 100;
    const result = dataGenerator.generateAndSave(count, DATA_PATH);
    res.json({
      message: `Generated ${result.count} posts`,
      path: result.path,
      count: result.count
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------
// Dashboard Route
// ------------------------------------------------------------------

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ------------------------------------------------------------------
// Error Handling
// ------------------------------------------------------------------

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ------------------------------------------------------------------
// Start Server
// ------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`Social Media Analyzer Dashboard`);
  console.log(`================================`);
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`API endpoints available at http://localhost:${PORT}/api/`);
  console.log('');
  console.log('Available endpoints:');
  console.log('  GET  /api/health');
  console.log('  GET  /api/posts');
  console.log('  GET  /api/engagement');
  console.log('  GET  /api/hashtags');
  console.log('  GET  /api/timing');
  console.log('  GET  /api/sentiment');
  console.log('  GET  /api/competitors');
  console.log('  GET  /api/report');
  console.log('  POST /api/generate');
});

module.exports = app;
