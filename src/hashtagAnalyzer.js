/**
 * hashtagAnalyzer.js — Hashtag Performance Analysis Engine
 *
 * Extracts hashtag statistics, identifies trending tags,
 * computes performance metrics, and discovers optimal combinations.
 */

'use strict';

const { calculateEngagementRate } = require('./engagement');

// ------------------------------------------------------------------
// Core Analysis
// ------------------------------------------------------------------

function extractHashtagStats(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const tagMap = new Map();

  for (const post of posts) {
    const hashtags = Array.isArray(post.hashtags) ? post.hashtags : [];
    const engagement = calculateEngagementRate(post);

    for (const tag of hashtags) {
      const normalized = normalizeTag(tag);
      if (!normalized) continue;

      if (!tagMap.has(normalized)) {
        tagMap.set(normalized, {
          tag: normalized,
          count: 0,
          totalLikes: 0,
          totalShares: 0,
          totalComments: 0,
          totalReach: 0,
          totalEngagementRate: 0,
          posts: []
        });
      }

      const stats = tagMap.get(normalized);
      stats.count++;
      stats.totalLikes += engagement.likes;
      stats.totalShares += engagement.shares;
      stats.totalComments += engagement.commentCount;
      stats.totalReach += engagement.reach;
      stats.totalEngagementRate += engagement.rateByReach;
      stats.posts.push(post.id);
    }
  }

  // Compute averages
  const results = [];
  for (const stats of tagMap.values()) {
    results.push({
      tag: stats.tag,
      count: stats.count,
      avgLikes: round(stats.totalLikes / stats.count),
      avgShares: round(stats.totalShares / stats.count),
      avgComments: round(stats.totalComments / stats.count),
      avgReach: round(stats.totalReach / stats.count),
      avgEngagementRate: round(stats.totalEngagementRate / stats.count),
      totalReach: stats.totalReach,
      postCount: stats.count
    });
  }

  return results.sort((a, b) => b.count - a.count);
}

function getTrendingHashtags(posts, limit = 10) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const stats = extractHashtagStats(posts);
  return stats.slice(0, limit).map((s, index) => ({
    rank: index + 1,
    tag: s.tag,
    count: s.count,
    avgEngagementRate: s.avgEngagementRate,
    trend: s.count > stats.length / 10 ? 'rising' : 'stable'
  }));
}

function getBestPerformingHashtags(posts, limit = 10) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const stats = extractHashtagStats(posts);

  // Filter tags with minimum usage (at least 2 posts) for statistical relevance
  const filtered = stats.filter(s => s.count >= 2);

  return filtered
    .sort((a, b) => b.avgEngagementRate - a.avgEngagementRate)
    .slice(0, limit)
    .map((s, index) => ({
      rank: index + 1,
      tag: s.tag,
      avgEngagementRate: s.avgEngagementRate,
      avgReach: s.avgReach,
      postCount: s.postCount,
      performanceTier: getPerformanceTier(s.avgEngagementRate)
    }));
}

function getHashtagCombinations(posts, limit = 10) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const comboMap = new Map();

  for (const post of posts) {
    const hashtags = Array.isArray(post.hashtags) ? post.hashtags : [];
    if (hashtags.length < 2) continue;

    const normalized = hashtags.map(normalizeTag).filter(Boolean).sort();
    if (normalized.length < 2) continue;

    // Generate all pairs
    for (let i = 0; i < normalized.length; i++) {
      for (let j = i + 1; j < normalized.length; j++) {
        const pair = `${normalized[i]}+${normalized[j]}`;

        if (!comboMap.has(pair)) {
          comboMap.set(pair, {
            tags: [normalized[i], normalized[j]],
            count: 0,
            totalEngagementRate: 0,
            posts: new Set()
          });
        }

        const combo = comboMap.get(pair);
        combo.count++;
        combo.totalEngagementRate += calculateEngagementRate(post).rateByReach;
        combo.posts.add(post.id);
      }
    }
  }

  const results = [];
  for (const combo of comboMap.values()) {
    results.push({
      tags: combo.tags,
      count: combo.count,
      avgEngagementRate: round(combo.totalEngagementRate / combo.count),
      uniquePosts: combo.posts.size,
      cooccurrence: round(combo.count / posts.length, 4)
    });
  }

  return results
    .sort((a, b) => b.avgEngagementRate - a.avgEngagementRate)
    .slice(0, limit);
}

function getHashtagRecommendations(posts, limit = 10) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const trending = getTrendingHashtags(posts, limit * 2);
  const best = getBestPerformingHashtags(posts, limit * 2);
  const combos = getHashtagCombinations(posts, limit);

  // Score: balance of popularity and performance
  const trendingMap = new Map(trending.map(t => [t.tag, t]));
  const bestMap = new Map(best.map(b => [b.tag, b]));

  const allTags = new Set([...trendingMap.keys(), ...bestMap.keys()]);
  const scored = [];

  for (const tag of allTags) {
    const t = trendingMap.get(tag);
    const b = bestMap.get(tag);

    const popularityScore = t ? Math.log(t.count + 1) / Math.log(100) : 0;
    const performanceScore = b ? b.avgEngagementRate / 100 : 0;
    const combinedScore = (popularityScore * 0.4) + (performanceScore * 0.6);

    scored.push({
      tag,
      score: round(combinedScore, 4),
      popularity: t?.count || 0,
      performance: b?.avgEngagementRate || 0,
      tier: getPerformanceTier(b?.avgEngagementRate || 0)
    });
  }

  return {
    recommended: scored.sort((a, b) => b.score - a.score).slice(0, limit),
    trending: trending.slice(0, limit),
    bestPerforming: best.slice(0, limit),
    topCombinations: combos
  };
}

function getHashtagTrendOverTime(posts, tag, granularity = 'week') {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  if (!tag || typeof tag !== 'string') {
    throw new TypeError('Tag must be a non-empty string');
  }

  const normalized = normalizeTag(tag);
  const filtered = posts.filter(p =>
    Array.isArray(p.hashtags) && p.hashtags.some(h => normalizeTag(h) === normalized)
  );

  const grouped = {};

  for (const post of filtered) {
    const date = new Date(post.timestamp);
    let key;

    if (granularity === 'day') {
      key = date.toISOString().split('T')[0];
    } else if (granularity === 'week') {
      const weekStart = getWeekStart(date);
      key = weekStart.toISOString().split('T')[0];
    } else if (granularity === 'month') {
      key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    } else {
      throw new Error(`Unknown granularity: ${granularity}`);
    }

    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(post);
  }

  const sortedKeys = Object.keys(grouped).sort();
  return sortedKeys.map(key => {
    const postsInPeriod = grouped[key];
    const rates = postsInPeriod.map(p => calculateEngagementRate(p));
    const avgRate = rates.reduce((s, r) => s + r.rateByReach, 0) / rates.length;

    return {
      period: key,
      postCount: postsInPeriod.length,
      avgEngagementRate: round(avgRate),
      totalLikes: rates.reduce((s, r) => s + r.likes, 0),
      totalShares: rates.reduce((s, r) => s + r.shares, 0)
    };
  });
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function normalizeTag(tag) {
  if (typeof tag !== 'string') return '';
  return tag.toLowerCase().replace(/^#/, '').trim();
}

function getPerformanceTier(rate) {
  if (rate >= 8) return 'excellent';
  if (rate >= 5) return 'good';
  if (rate >= 3) return 'average';
  if (rate >= 1) return 'below_average';
  return 'poor';
}

function round(value, decimals = 2) {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ------------------------------------------------------------------
// Exports
// ------------------------------------------------------------------

module.exports = {
  extractHashtagStats,
  getTrendingHashtags,
  getBestPerformingHashtags,
  getHashtagCombinations,
  getHashtagRecommendations,
  getHashtagTrendOverTime,
  // Helpers
  normalizeTag,
  getPerformanceTier
};
