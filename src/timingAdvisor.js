/**
 * timingAdvisor.js — Optimal Posting Time Recommendation Engine
 *
 * Analyzes historical engagement data to recommend the best
 * days and hours for posting content based on audience activity.
 */

'use strict';

const { calculateEngagementRate } = require('./engagement');

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// ------------------------------------------------------------------
// Core Analysis
// ------------------------------------------------------------------

function buildEngagementHeatmap(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  // Initialize 7x24 matrix: rows = days (0=Monday), cols = hours (0-23)
  const heatmap = Array.from({ length: 7 }, () =>
    Array.from({ length: 24 }, () => ({
      totalEngagement: 0,
      postCount: 0,
      avgEngagement: 0
    }))
  );

  for (const post of posts) {
    const date = new Date(post.timestamp);
    const day = (date.getDay() + 6) % 7; // Convert to Monday=0
    const hour = date.getHours();
    const engagement = calculateEngagementRate(post);

    heatmap[day][hour].totalEngagement += engagement.rateByReach;
    heatmap[day][hour].postCount += 1;
  }

  // Compute averages
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const cell = heatmap[d][h];
      cell.avgEngagement = cell.postCount > 0
        ? round(cell.totalEngagement / cell.postCount)
        : 0;
    }
  }

  return heatmap.map((dayRow, dayIndex) => ({
    day: DAY_NAMES[dayIndex],
    hours: dayRow.map((cell, hour) => ({
      hour,
      displayHour: formatHour(hour),
      avgEngagement: cell.avgEngagement,
      postCount: cell.postCount,
      totalEngagement: round(cell.totalEngagement)
    }))
  }));
}

function getBestDays(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const dayStats = Array.from({ length: 7 }, (_, i) => ({
    day: DAY_NAMES[i],
    dayIndex: i,
    totalEngagement: 0,
    postCount: 0,
    avgEngagement: 0,
    totalReach: 0
  }));

  for (const post of posts) {
    const date = new Date(post.timestamp);
    const day = (date.getDay() + 6) % 7;
    const engagement = calculateEngagementRate(post);

    dayStats[day].totalEngagement += engagement.rateByReach;
    dayStats[day].postCount += 1;
    dayStats[day].totalReach += engagement.reach;
  }

  for (const stat of dayStats) {
    stat.avgEngagement = stat.postCount > 0
      ? round(stat.totalEngagement / stat.postCount)
      : 0;
    stat.avgReach = stat.postCount > 0
      ? round(stat.totalReach / stat.postCount)
      : 0;
  }

  return dayStats
    .filter(d => d.postCount > 0)
    .sort((a, b) => b.avgEngagement - a.avgEngagement);
}

function getBestHours(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const hourStats = Array.from({ length: 24 }, (_, i) => ({
    hour: i,
    displayHour: formatHour(i),
    totalEngagement: 0,
    postCount: 0,
    avgEngagement: 0,
    totalReach: 0
  }));

  for (const post of posts) {
    const date = new Date(post.timestamp);
    const hour = date.getHours();
    const engagement = calculateEngagementRate(post);

    hourStats[hour].totalEngagement += engagement.rateByReach;
    hourStats[hour].postCount += 1;
    hourStats[hour].totalReach += engagement.reach;
  }

  for (const stat of hourStats) {
    stat.avgEngagement = stat.postCount > 0
      ? round(stat.totalEngagement / stat.postCount)
      : 0;
    stat.avgReach = stat.postCount > 0
      ? round(stat.totalReach / stat.postCount)
      : 0;
  }

  return hourStats
    .filter(h => h.postCount > 0)
    .sort((a, b) => b.avgEngagement - a.avgEngagement);
}

function getOptimalTimeSlots(posts, limit = 10) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  const heatmap = buildEngagementHeatmap(posts);
  const slots = [];

  for (const dayRow of heatmap) {
    for (const hourCell of dayRow.hours) {
      if (hourCell.postCount >= 1) {
        slots.push({
          day: dayRow.day,
          hour: hourCell.hour,
          displayHour: hourCell.displayHour,
          display: `${dayRow.day} ${hourCell.displayHour}`,
          avgEngagement: hourCell.avgEngagement,
          postCount: hourCell.postCount,
          score: calculateTimeScore(hourCell.avgEngagement, hourCell.postCount, posts.length)
        });
      }
    }
  }

  return slots
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((slot, index) => ({ rank: index + 1, ...slot }));
}

function getTimingInsights(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  if (posts.length === 0) {
    return {
      bestDays: [],
      bestHours: [],
      optimalSlots: [],
      worstSlots: [],
      consistency: 0,
      insights: []
    };
  }

  const bestDays = getBestDays(posts);
  const bestHours = getBestHours(posts);
  const optimalSlots = getOptimalTimeSlots(posts, 5);

  // Get worst slots (for "avoid posting at" recommendations)
  const allSlots = [];
  const heatmap = buildEngagementHeatmap(posts);
  for (const dayRow of heatmap) {
    for (const hourCell of dayRow.hours) {
      if (hourCell.postCount >= 1) {
        allSlots.push({
          day: dayRow.day,
          displayHour: hourCell.displayHour,
          avgEngagement: hourCell.avgEngagement,
          postCount: hourCell.postCount
        });
      }
    }
  }

  const worstSlots = allSlots
    .sort((a, b) => a.avgEngagement - b.avgEngagement)
    .slice(0, 3);

  // Consistency: coefficient of variation across all slots
  const allEngagements = allSlots.map(s => s.avgEngagement);
  const mean = allEngagements.reduce((s, v) => s + v, 0) / allEngagements.length;
  const variance = allEngagements.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / allEngagements.length;
  const stdDev = Math.sqrt(variance);
  const consistency = mean > 0 ? round(1 - (stdDev / mean), 4) : 0;

  // Generate insights
  const insights = [];

  if (bestDays.length > 0) {
    insights.push(`Best day to post is ${bestDays[0].day} with avg engagement of ${bestDays[0].avgEngagement}%`);
  }

  if (bestHours.length > 0) {
    insights.push(`Peak engagement hour is ${bestHours[0].displayHour} with avg engagement of ${bestHours[0].avgEngagement}%`);
  }

  if (optimalSlots.length > 0) {
    insights.push(`Optimal posting slot: ${optimalSlots[0].display}`);
  }

  if (worstSlots.length > 0) {
    insights.push(`Avoid posting on ${worstSlots[0].day} at ${worstSlots[0].displayHour}`);
  }

  if (consistency < 0.3) {
    insights.push('Engagement varies significantly by posting time — timing optimization can yield strong improvements');
  } else if (consistency > 0.7) {
    insights.push('Engagement is fairly consistent across posting times — content quality matters more than timing');
  }

  return {
    bestDays,
    bestHours,
    optimalSlots,
    worstSlots,
    consistency: Math.max(0, consistency),
    insights
  };
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function formatHour(hour) {
  const period = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 || 12;
  return `${display}:00 ${period}`;
}

function calculateTimeScore(avgEngagement, postCount, totalPosts) {
  // Score combines engagement rate with statistical confidence (post count)
  const engagementWeight = 0.7;
  const confidenceWeight = 0.3;

  const normalizedEngagement = Math.min(avgEngagement / 20, 1); // Cap at 20%
  const confidence = Math.min(postCount / Math.max(totalPosts * 0.05, 1), 1);

  return round(
    (normalizedEngagement * engagementWeight) +
    (confidence * confidenceWeight),
    4
  );
}

function round(value, decimals = 2) {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

// ------------------------------------------------------------------
// Exports
// ------------------------------------------------------------------

module.exports = {
  buildEngagementHeatmap,
  getBestDays,
  getBestHours,
  getOptimalTimeSlots,
  getTimingInsights,
  DAY_NAMES,
  // Helpers
  formatHour
};
