/**
 * competitor.js — Competitor Comparison Simulator
 *
 * Generates mock competitor profiles and performs benchmarking
 * analysis against user content performance.
 */

'use strict';

const { calculateAggregateStats } = require('./engagement');

// ------------------------------------------------------------------
// Competitor Generation
// ------------------------------------------------------------------

const COMPETITOR_NAMES = [
  'TechInsights Daily', 'CodeCraft Media', 'DevTrends Weekly',
  'ByteSize Content', 'StackStories', 'GitHub Chronicles',
  'The Dev Digest', 'Frontend Focus', 'Backend Brief',
  'Cloud Native Daily', 'API Academy', 'JavaScript Junction'
];

const NICHE_TAGS = [
  'webdev', 'javascript', 'react', 'nodejs', 'cloud',
  'ai', 'startup', 'tutorial', 'career', 'productivity'
];

function generateCompetitorProfiles(count = 5) {
  if (typeof count !== 'number' || count < 1 || count > 20) {
    throw new TypeError('Count must be between 1 and 20');
  }

  const shuffled = [...COMPETITOR_NAMES].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, count);

  return selected.map((name, index) => {
    const followers = randomInt(5000, 100000);
    const postFrequency = randomInt(3, 21); // Posts per week
    const avgEngagement = randomFloat(1.5, 12.5);
    const growthRate = randomFloat(-2.5, 15.5);
    const niche = [...NICHE_TAGS].sort(() => Math.random() - 0.5).slice(0, 3);

    return {
      id: `comp_${index + 1}`,
      name,
      followers,
      postFrequency,
      avgEngagementRate: round(avgEngagement),
      growthRate: round(growthRate),
      niche,
      contentFocus: niche.join(', '),
      establishedMonths: randomInt(6, 48),
      isSimulated: true
    };
  });
}

// ------------------------------------------------------------------
// Comparison Logic
// ------------------------------------------------------------------

function comparePerformance(userPosts, competitors) {
  if (!Array.isArray(userPosts)) {
    throw new TypeError('User posts must be an array');
  }

  if (!Array.isArray(competitors) || competitors.length === 0) {
    throw new TypeError('Competitors must be a non-empty array');
  }

  const userStats = calculateAggregateStats(userPosts);

  const userProfile = {
    id: 'user',
    name: 'Your Account',
    followers: estimateFollowers(userPosts),
    postFrequency: estimatePostFrequency(userPosts),
    avgEngagementRate: userStats.meanRate,
    growthRate: calculateGrowthRate(userPosts),
    totalPosts: userPosts.length,
    totalLikes: userStats.totalLikes,
    totalShares: userStats.totalShares,
    totalComments: userStats.totalComments,
    avgLikesPerPost: userStats.avgLikesPerPost,
    avgCommentsPerPost: userStats.avgCommentsPerPost,
    isSimulated: false
  };

  const allProfiles = [userProfile, ...competitors];

  // Calculate percentile rankings
  const sortedByEngagement = [...allProfiles].sort(
    (a, b) => b.avgEngagementRate - a.avgEngagementRate
  );
  const sortedByFollowers = [...allProfiles].sort(
    (a, b) => b.followers - a.followers
  );
  const sortedByFrequency = [...allProfiles].sort(
    (a, b) => b.postFrequency - a.postFrequency
  );

  const engagementRank = sortedByEngagement.findIndex(p => p.id === 'user') + 1;
  const followerRank = sortedByFollowers.findIndex(p => p.id === 'user') + 1;
  const frequencyRank = sortedByFrequency.findIndex(p => p.id === 'user') + 1;

  const comparison = {
    totalCompared: allProfiles.length,
    yourRank: {
      engagement: engagementRank,
      followers: followerRank,
      frequency: frequencyRank
    },
    percentiles: {
      engagement: round(((allProfiles.length - engagementRank) / (allProfiles.length - 1)) * 100),
      followers: round(((allProfiles.length - followerRank) / (allProfiles.length - 1)) * 100),
      frequency: round(((allProfiles.length - frequencyRank) / (allProfiles.length - 1)) * 100)
    },
    gapAnalysis: calculateGapAnalysis(userProfile, competitors),
    profiles: allProfiles.map(p => ({
      ...p,
      engagementRank: sortedByEngagement.findIndex(s => s.id === p.id) + 1,
      followerRank: sortedByFollowers.findIndex(s => s.id === p.id) + 1
    }))
  };

  return comparison;
}

function getCompetitiveInsights(userPosts, competitors) {
  const comparison = comparePerformance(userPosts, competitors);
  const user = comparison.profiles.find(p => p.id === 'user');
  const insights = [];

  // Engagement insights
  if (comparison.percentiles.engagement >= 80) {
    insights.push('Your engagement rate is in the top 20% — excellent performance!');
  } else if (comparison.percentiles.engagement >= 50) {
    insights.push(`Your engagement rate is above average at ${comparison.percentiles.engagement}th percentile. Focus on content quality to break into the top tier.`);
  } else {
    insights.push(`Your engagement rate is at ${comparison.percentiles.engagement}th percentile. Consider experimenting with different content formats and posting times.`);
  }

  // Frequency insights
  if (comparison.percentiles.frequency < 30) {
    insights.push('You post less frequently than most competitors. Increasing post frequency could boost overall reach.');
  } else if (comparison.percentiles.frequency > 80) {
    insights.push('You are posting more frequently than most competitors. Ensure quality is not being sacrificed for quantity.');
  }

  // Gap analysis insights
  const gaps = comparison.gapAnalysis;
  if (gaps.engagementGap > 3) {
    insights.push(`The top competitor has a ${round(gaps.engagementGap)}% higher engagement rate. Analyze their top-performing content for patterns.`);
  }

  if (gaps.followerGap > 0.5) {
    insights.push(`You have ${round(gaps.followerGap * 100)}% fewer followers than the average competitor. Consider cross-promotion and collaboration strategies.`);
  }

  // Growth insights
  const avgCompetitorGrowth = competitors.reduce((s, c) => s + c.growthRate, 0) / competitors.length;
  if (user.growthRate > avgCompetitorGrowth) {
    insights.push(`Your growth trajectory (${user.growthRate}%/month) outpaces the competitor average (${round(avgCompetitorGrowth)}%/month). Keep this momentum!`);
  } else {
    insights.push(`Competitors are growing at ${round(avgCompetitorGrowth)}%/month on average. Analyze their content strategy for growth opportunities.`);
  }

  // Top competitor to watch
  const topCompetitor = competitors.reduce(
    (best, c) => c.avgEngagementRate > best.avgEngagementRate ? c : best,
    competitors[0]
  );
  insights.push(`Top competitor to watch: ${topCompetitor.name} with ${topCompetitor.avgEngagementRate}% engagement rate and ${topCompetitor.followers.toLocaleString()} followers.`);

  return {
    comparison,
    insights,
    recommendations: generateRecommendations(comparison, user, competitors)
  };
}

// ------------------------------------------------------------------
// Helper Functions
// ------------------------------------------------------------------

function calculateGapAnalysis(user, competitors) {
  const avgEngagement = competitors.reduce(
    (s, c) => s + c.avgEngagementRate, 0
  ) / competitors.length;

  const avgFollowers = competitors.reduce(
    (s, c) => s + c.followers, 0
  ) / competitors.length;

  const engagementGap = avgEngagement - user.avgEngagementRate;
  const followerGap = avgFollowers > 0
    ? (avgFollowers - user.followers) / avgFollowers
    : 0;

  return {
    engagementGap: round(engagementGap),
    followerGap: round(followerGap, 4),
    avgCompetitorEngagement: round(avgEngagement),
    avgCompetitorFollowers: Math.round(avgFollowers)
  };
}

function generateRecommendations(comparison, user, competitors) {
  const recommendations = [];

  if (comparison.gapAnalysis.engagementGap > 0) {
    recommendations.push('Study top-performing competitor content to identify successful format patterns');
    recommendations.push('Increase use of video and carousel content — these formats typically drive higher engagement');
  }

  if (comparison.yourRank.frequency > competitors.length / 2) {
    recommendations.push('Optimize posting schedule using timing analysis to maximize each post\'s impact');
  }

  const topNiche = competitors
    .flatMap(c => c.niche)
    .reduce((acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {});

  const popularNiches = Object.entries(topNiche)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tag]) => tag);

  if (popularNiches.length > 0) {
    recommendations.push(`Competitors frequently cover: ${popularNiches.join(', ')}. Consider content in these areas.`);
  }

  recommendations.push('Use the hashtag analysis to discover underutilized high-performing tags');
  recommendations.push('Engage with competitor audiences through thoughtful comments on their top posts');

  return recommendations;
}

function estimateFollowers(posts) {
  if (!Array.isArray(posts) || posts.length === 0) return 0;
  const followers = posts
    .filter(p => p.followersAtPost)
    .map(p => p.followersAtPost);
  if (followers.length === 0) return 10000;
  return Math.round(followers.reduce((s, f) => s + f, 0) / followers.length);
}

function estimatePostFrequency(posts) {
  if (!Array.isArray(posts) || posts.length === 0) return 0;

  const timestamps = posts
    .map(p => new Date(p.timestamp).getTime())
    .sort((a, b) => a - b);

  const daysSpan = (timestamps[timestamps.length - 1] - timestamps[0]) / (1000 * 60 * 60 * 24);
  if (daysSpan < 1) return posts.length * 7; // Extrapolate to weekly

  return round((posts.length / daysSpan) * 7, 1); // Posts per week
}

function calculateGrowthRate(posts) {
  // Simulate growth rate based on engagement trend
  if (!Array.isArray(posts) || posts.length < 5) {
    return round(randomFloat(0, 10));
  }

  const sorted = [...posts].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );

  const firstHalf = sorted.slice(0, Math.floor(sorted.length / 2));
  const secondHalf = sorted.slice(Math.floor(sorted.length / 2));

  const firstEngagement = firstHalf.reduce(
    (s, p) => s + (p.likes || 0) + (p.shares || 0) + (Array.isArray(p.comments) ? p.comments.length : 0),
    0
  ) / firstHalf.length;

  const secondEngagement = secondHalf.reduce(
    (s, p) => s + (p.likes || 0) + (p.shares || 0) + (Array.isArray(p.comments) ? p.comments.length : 0),
    0
  ) / secondHalf.length;

  if (firstEngagement === 0) return round(randomFloat(0, 5));

  return round(((secondEngagement - firstEngagement) / firstEngagement) * 100);
}

// ------------------------------------------------------------------
// Utility Functions
// ------------------------------------------------------------------

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max) {
  return min + Math.random() * (max - min);
}

function round(value, decimals = 2) {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

// ------------------------------------------------------------------
// Exports
// ------------------------------------------------------------------

module.exports = {
  generateCompetitorProfiles,
  comparePerformance,
  getCompetitiveInsights,
  // Helpers
  estimateFollowers,
  estimatePostFrequency,
  calculateGrowthRate
};
