/**
 * engagement.js — Engagement Rate Calculation Engine
 *
 * Computes per-post engagement rates, aggregate statistics,
 * ranking, and trend analysis over time.
 */

'use strict';

// ------------------------------------------------------------------
// Core Calculations
// ------------------------------------------------------------------

function calculateEngagementRate(post, followers = null) {
  if (!post || typeof post !== 'object') {
    throw new TypeError('Post must be a valid object');
  }

  const likes = Number(post.likes) || 0;
  const shares = Number(post.shares) || 0;
  const commentCount = Array.isArray(post.comments) ? post.comments.length : 0;
  const reach = Number(post.reach) || 1;
  const followerCount = followers || post.followersAtPost || 1;

  // Engagement rate by reach: total interactions / reach * 100
  const rateByReach = ((likes + shares + commentCount) / reach) * 100;

  // Engagement rate by followers: total interactions / followers * 100
  const rateByFollowers = ((likes + shares + commentCount) / followerCount) * 100;

  // Weighted engagement score (likes=1, shares=2, comments=3)
  const weightedScore = (likes * 1) + (shares * 2) + (commentCount * 3);

  return {
    postId: post.id,
    rateByReach: round(rateByReach),
    rateByFollowers: round(rateByFollowers),
    weightedScore,
    likes,
    shares,
    commentCount,
    reach,
    followerCount
  };
}

function calculateAggregateStats(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  if (posts.length === 0) {
    return {
      meanRate: 0,
      medianRate: 0,
      stdDev: 0,
      totalLikes: 0,
      totalShares: 0,
      totalComments: 0,
      totalReach: 0,
      avgLikesPerPost: 0,
      avgSharesPerPost: 0,
      avgCommentsPerPost: 0,
      postCount: 0
    };
  }

  const rates = posts.map(p => calculateEngagementRate(p));
  const rateValues = rates.map(r => r.rateByReach);

  const totalLikes = rates.reduce((sum, r) => sum + r.likes, 0);
  const totalShares = rates.reduce((sum, r) => sum + r.shares, 0);
  const totalComments = rates.reduce((sum, r) => sum + r.commentCount, 0);
  const totalReach = rates.reduce((sum, r) => sum + r.reach, 0);

  const meanRate = rateValues.reduce((sum, v) => sum + v, 0) / rateValues.length;
  const medianRate = calculateMedian(rateValues);
  const stdDev = calculateStdDev(rateValues, meanRate);

  return {
    meanRate: round(meanRate),
    medianRate: round(medianRate),
    stdDev: round(stdDev),
    totalLikes,
    totalShares,
    totalComments,
    totalReach,
    avgLikesPerPost: round(totalLikes / posts.length),
    avgSharesPerPost: round(totalShares / posts.length),
    avgCommentsPerPost: round(totalComments / posts.length),
    postCount: posts.length
  };
}

function rankPostsByEngagement(posts, metric = 'rateByReach', limit = null) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const rates = posts
    .map(p => calculateEngagementRate(p))
    .sort((a, b) => b[metric] - a[metric]);

  return limit ? rates.slice(0, limit) : rates;
}

function getEngagementTrend(posts, granularity = 'day') {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  if (posts.length === 0) return [];

  const grouped = {};

  for (const post of posts) {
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
    const stats = calculateAggregateStats(grouped[key]);
    return {
      period: key,
      ...stats
    };
  });
}

function compareByPlatform(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const byPlatform = {};

  for (const post of posts) {
    const platform = post.platform || 'unknown';
    if (!byPlatform[platform]) {
      byPlatform[platform] = [];
    }
    byPlatform[platform].push(post);
  }

  const result = {};
  for (const [platform, platformPosts] of Object.entries(byPlatform)) {
    result[platform] = calculateAggregateStats(platformPosts);
  }

  return result;
}

function compareByMediaType(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const byMedia = {};

  for (const post of posts) {
    const mediaType = post.mediaType || 'unknown';
    if (!byMedia[mediaType]) {
      byMedia[mediaType] = [];
    }
    byMedia[mediaType].push(post);
  }

  const result = {};
  for (const [mediaType, mediaPosts] of Object.entries(byMedia)) {
    result[mediaType] = calculateAggregateStats(mediaPosts);
  }

  return result;
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function round(value, decimals = 2) {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

function calculateMedian(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function calculateStdDev(values, mean) {
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ------------------------------------------------------------------
// Exports
// ------------------------------------------------------------------

module.exports = {
  calculateEngagementRate,
  calculateAggregateStats,
  rankPostsByEngagement,
  getEngagementTrend,
  compareByPlatform,
  compareByMediaType
};
