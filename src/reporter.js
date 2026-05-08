/**
 * reporter.js — Report Generation and Formatting Engine
 *
 * Aggregates all analysis modules into unified reports
 * with multiple output formats (JSON, table, CSV).
 */

'use strict';

const engagement = require('./engagement');
const hashtagAnalyzer = require('./hashtagAnalyzer');
const timingAdvisor = require('./timingAdvisor');
const sentiment = require('./sentiment');
const competitor = require('./competitor');

// ------------------------------------------------------------------
// Report Generation
// ------------------------------------------------------------------

function generateReport(posts, options = {}) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  if (posts.length === 0) {
    return {
      summary: { totalPosts: 0, dateRange: null, generatedAt: new Date().toISOString() },
      engagement: null,
      hashtags: null,
      timing: null,
      sentiment: null,
      competitors: null
    };
  }

  const { competitorCount = 5, topLimit = 10 } = options;

  // Sort posts by timestamp to determine date range
  const sorted = [...posts].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );
  const dateRange = {
    from: sorted[0].timestamp,
    to: sorted[sorted.length - 1].timestamp
  };

  // Run all analyses
  const engagementStats = engagement.calculateAggregateStats(posts);
  const topPosts = engagement.rankPostsByEngagement(posts, 'rateByReach', topLimit);
  const engagementTrend = engagement.getEngagementTrend(posts, 'week');
  const platformBreakdown = engagement.compareByPlatform(posts);
  const mediaBreakdown = engagement.compareByMediaType(posts);

  const hashtagRecommendations = hashtagAnalyzer.getHashtagRecommendations(posts, topLimit);
  const hashtagTrends = hashtagRecommendations.trending.slice(0, 5).map(h =>
    hashtagAnalyzer.getHashtagTrendOverTime(posts, h.tag, 'week')
  );

  const timingInsights = timingAdvisor.getTimingInsights(posts);
  const heatmap = timingAdvisor.buildEngagementHeatmap(posts);

  const sentimentAnalysis = sentiment.analyzeAllComments(posts);
  const sentimentTrend = sentiment.getSentimentTrend(posts, 'week');

  const competitors = competitor.generateCompetitorProfiles(competitorCount);
  const competitiveInsights = competitor.getCompetitiveInsights(posts, competitors);

  const report = {
    summary: {
      totalPosts: posts.length,
      dateRange,
      generatedAt: new Date().toISOString(),
      platforms: [...new Set(posts.map(p => p.platform))],
      avgEngagementRate: engagementStats.meanRate,
      totalReach: engagementStats.totalReach,
      totalInteractions: engagementStats.totalLikes + engagementStats.totalShares + engagementStats.totalComments
    },
    engagement: {
      aggregate: engagementStats,
      topPosts,
      trend: engagementTrend,
      byPlatform: platformBreakdown,
      byMediaType: mediaBreakdown
    },
    hashtags: {
      ...hashtagRecommendations,
      trendsOverTime: hashtagTrends
    },
    timing: {
      ...timingInsights,
      heatmap
    },
    sentiment: {
      ...sentimentAnalysis,
      trend: sentimentTrend
    },
    competitors: competitiveInsights
  };

  return report;
}

// ------------------------------------------------------------------
// Formatting
// ------------------------------------------------------------------

function formatAsJson(report, pretty = true) {
  return pretty
    ? JSON.stringify(report, null, 2)
    : JSON.stringify(report);
}

function formatAsTable(report) {
  if (!report || !report.summary) {
    return 'No report data available.';
  }

  const lines = [];
  lines.push('='.repeat(70));
  lines.push('  SOCIAL MEDIA CONTENT ANALYZER — ANALYTICS REPORT');
  lines.push('='.repeat(70));
  lines.push('');

  // Summary
  lines.push('--- SUMMARY ---');
  lines.push(`Total Posts:      ${report.summary.totalPosts}`);
  lines.push(`Date Range:       ${formatDate(report.summary.dateRange.from)} to ${formatDate(report.summary.dateRange.to)}`);
  lines.push(`Platforms:        ${report.summary.platforms.join(', ')}`);
  lines.push(`Avg Engagement:   ${report.summary.avgEngagementRate}%`);
  lines.push(`Total Reach:      ${report.summary.totalReach.toLocaleString()}`);
  lines.push(`Total Interactions: ${report.summary.totalInteractions.toLocaleString()}`);
  lines.push(`Generated:        ${formatDate(report.summary.generatedAt)}`);
  lines.push('');

  // Engagement
  if (report.engagement) {
    lines.push('--- ENGAGEMENT ---');
    const agg = report.engagement.aggregate;
    lines.push(`Mean Rate:        ${agg.meanRate}%`);
    lines.push(`Median Rate:      ${agg.medianRate}%`);
    lines.push(`Std Deviation:    ${agg.stdDev}%`);
    lines.push(`Avg Likes/Post:   ${agg.avgLikesPerPost}`);
    lines.push(`Avg Shares/Post:  ${agg.avgSharesPerPost}`);
    lines.push(`Avg Comments/Post: ${agg.avgCommentsPerPost}`);
    lines.push('');

    if (report.engagement.topPosts && report.engagement.topPosts.length > 0) {
      lines.push('--- TOP 5 POSTS ---');
      report.engagement.topPosts.slice(0, 5).forEach((post, i) => {
        lines.push(`${i + 1}. Rate: ${post.rateByReach}% | Likes: ${post.likes} | Shares: ${post.shares} | Comments: ${post.commentCount}`);
      });
      lines.push('');
    }
  }

  // Hashtags
  if (report.hashtags) {
    lines.push('--- TRENDING HASHTAGS ---');
    report.hashtags.trending.slice(0, 5).forEach((h, i) => {
      lines.push(`${i + 1}. #${h.tag} — ${h.count} uses, ${h.avgEngagementRate}% avg engagement`);
    });
    lines.push('');

    lines.push('--- BEST PERFORMING HASHTAGS ---');
    report.hashtags.bestPerforming.slice(0, 5).forEach((h, i) => {
      lines.push(`${i + 1}. #${h.tag} — ${h.avgEngagementRate}% avg engagement (${h.performanceTier})`);
    });
    lines.push('');
  }

  // Timing
  if (report.timing) {
    lines.push('--- OPTIMAL POSTING TIMES ---');
    report.timing.optimalSlots.forEach((slot, i) => {
      lines.push(`${i + 1}. ${slot.display} — Score: ${slot.score}`);
    });
    lines.push('');

    if (report.timing.insights && report.timing.insights.length > 0) {
      lines.push('--- TIMING INSIGHTS ---');
      report.timing.insights.forEach(insight => {
        lines.push(`  ${insight}`);
      });
      lines.push('');
    }
  }

  // Sentiment
  if (report.sentiment) {
    lines.push('--- SENTIMENT DISTRIBUTION ---');
    const dist = report.sentiment.distribution;
    lines.push(`Positive:  ${(dist.positive * 100).toFixed(1)}%`);
    lines.push(`Neutral:   ${(dist.neutral * 100).toFixed(1)}%`);
    lines.push(`Negative:  ${(dist.negative * 100).toFixed(1)}%`);
    lines.push(`Total Comments Analyzed: ${report.sentiment.totalComments}`);
    lines.push('');
  }

  // Competitors
  if (report.competitors) {
    lines.push('--- COMPETITOR COMPARISON ---');
    const comp = report.competitors.comparison;
    lines.push(`Your Rank (Engagement): #${comp.yourRank.engagement} of ${comp.totalCompared}`);
    lines.push(`Percentile: ${comp.percentiles.engagement}th`);
    lines.push('');

    if (report.competitors.insights && report.competitors.insights.length > 0) {
      lines.push('--- COMPETITIVE INSIGHTS ---');
      report.competitors.insights.slice(0, 3).forEach(insight => {
        lines.push(`  ${insight}`);
      });
      lines.push('');
    }
  }

  lines.push('='.repeat(70));
  lines.push('  END OF REPORT');
  lines.push('='.repeat(70));

  return lines.join('\n');
}

function formatAsCsv(report) {
  if (!report || !report.summary) {
    return 'No report data available.';
  }

  const lines = [];
  lines.push('section,key,value');
  lines.push(`summary,total_posts,${report.summary.totalPosts}`);
  lines.push(`summary,avg_engagement,${report.summary.avgEngagementRate}`);
  lines.push(`summary,total_reach,${report.summary.totalReach}`);
  lines.push(`summary,platforms,"${report.summary.platforms.join(', ')}"`);

  if (report.engagement) {
    const agg = report.engagement.aggregate;
    lines.push(`engagement,mean_rate,${agg.meanRate}`);
    lines.push(`engagement,median_rate,${agg.medianRate}`);
    lines.push(`engagement,std_dev,${agg.stdDev}`);
  }

  if (report.hashtags) {
    report.hashtags.trending.forEach(h => {
      lines.push(`hashtags,${h.tag},${h.count}`);
    });
  }

  if (report.timing) {
    report.timing.optimalSlots.forEach(slot => {
      lines.push(`timing,${slot.display},${slot.score}`);
    });
  }

  if (report.sentiment) {
    const dist = report.sentiment.distribution;
    lines.push(`sentiment,positive,${dist.positive}`);
    lines.push(`sentiment,neutral,${dist.neutral}`);
    lines.push(`sentiment,negative,${dist.negative}`);
  }

  return lines.join('\n');
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function formatDate(isoString) {
  if (!isoString) return 'N/A';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

// ------------------------------------------------------------------
// Exports
// ------------------------------------------------------------------

module.exports = {
  generateReport,
  formatAsJson,
  formatAsTable,
  formatAsCsv
};
