#!/usr/bin/env node
/**
 * cli.js — CLI Entry Point
 *
 * Command-line interface for the Social Media Content Analyzer.
 * Supports data generation, analysis commands, and report export.
 */

'use strict';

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
// CLI Parser
// ------------------------------------------------------------------

function parseArgs(argv) {
  const args = argv.slice(2);
  const command = args[0] || 'help';
  const flags = {};

  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--') || arg.startsWith('-')) {
      const key = arg.replace(/^-+/, '');
      const nextArg = args[i + 1];
      if (nextArg && !nextArg.startsWith('-')) {
        flags[key] = nextArg;
        i++;
      } else {
        flags[key] = true;
      }
    }
  }

  return { command, flags };
}

// ------------------------------------------------------------------
// Commands
// ------------------------------------------------------------------

function showHelp() {
  console.log(`
Social Media Content Analyzer CLI
=================================

Usage: node cli.js <command> [options]

Commands:
  generate    Generate mock social media data
  report      Full analytics report
  engagement  Engagement analysis
  hashtags    Hashtag performance analysis
  timing      Optimal posting time analysis
  sentiment   Comment sentiment analysis
  competitor  Competitor comparison
  help        Show this help message

Options:
  --input, -i     Path to posts JSON file (default: data/sample_posts.json)
  --output, -o    Path to write report output
  --format, -f    Output format: json, table, csv (default: table)
  --count, -c     Number of posts to generate (default: 100)
  --top, -t       Limit top results (default: 10)
  --pretty        Pretty-print JSON output

Examples:
  node cli.js generate --count 200
  node cli.js report --input data/sample_posts.json --format table
  node cli.js hashtags --input data/posts.json --top 15
  node cli.js sentiment --input data/posts.json
`);
}

function cmdGenerate(flags) {
  const count = parseInt(flags.count || flags.c || '100', 10);
  const outputPath = flags.output || flags.o || path.join(__dirname, '..', 'data', 'sample_posts.json');

  try {
    console.log(`Generating ${count} mock posts...`);
    const result = dataGenerator.generateAndSave(count, outputPath);
    console.log(`Generated ${result.count} posts saved to: ${result.path}`);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

function cmdReport(flags) {
  const inputPath = flags.input || flags.i || path.join(__dirname, '..', 'data', 'sample_posts.json');
  const outputPath = flags.output || flags.o || null;
  const format = (flags.format || flags.f || 'table').toLowerCase();
  const pretty = flags.pretty !== undefined;

  const posts = loadPosts(inputPath);
  const report = reporter.generateReport(posts);

  let output;
  if (format === 'json') {
    output = reporter.formatAsJson(report, pretty);
  } else if (format === 'csv') {
    output = reporter.formatAsCsv(report);
  } else {
    output = reporter.formatAsTable(report);
  }

  if (outputPath) {
    writeOutput(outputPath, output);
    console.log(`Report written to: ${outputPath}`);
  } else {
    console.log(output);
  }
}

function cmdEngagement(flags) {
  const inputPath = flags.input || flags.i || path.join(__dirname, '..', 'data', 'sample_posts.json');
  const posts = loadPosts(inputPath);

  const stats = engagement.calculateAggregateStats(posts);
  const topPosts = engagement.rankPostsByEngagement(posts, 'rateByReach', 5);
  const platformBreakdown = engagement.compareByPlatform(posts);
  const mediaBreakdown = engagement.compareByMediaType(posts);

  console.log('\n--- ENGAGEMENT ANALYSIS ---');
  console.log(`Posts Analyzed:   ${stats.postCount}`);
  console.log(`Mean Rate:        ${stats.meanRate}%`);
  console.log(`Median Rate:      ${stats.medianRate}%`);
  console.log(`Std Deviation:    ${stats.stdDev}%`);
  console.log(`Avg Likes/Post:   ${stats.avgLikesPerPost}`);
  console.log(`Avg Shares/Post:  ${stats.avgSharesPerPost}`);
  console.log(`Avg Comments/Post: ${stats.avgCommentsPerPost}`);
  console.log(`Total Reach:      ${stats.totalReach.toLocaleString()}`);

  console.log('\n--- BY PLATFORM ---');
  Object.entries(platformBreakdown).forEach(([platform, data]) => {
    console.log(`  ${platform}: ${data.meanRate}% avg engagement, ${data.postCount} posts`);
  });

  console.log('\n--- BY MEDIA TYPE ---');
  Object.entries(mediaBreakdown).forEach(([media, data]) => {
    console.log(`  ${media}: ${data.meanRate}% avg engagement, ${data.postCount} posts`);
  });

  console.log('\n--- TOP 5 POSTS ---');
  topPosts.forEach((post, i) => {
    console.log(`  ${i + 1}. ${post.rateByReach}% | Likes: ${post.likes} | Shares: ${post.shares} | Comments: ${post.commentCount}`);
  });
  console.log('');
}

function cmdHashtags(flags) {
  const inputPath = flags.input || flags.i || path.join(__dirname, '..', 'data', 'sample_posts.json');
  const topLimit = parseInt(flags.top || flags.t || '10', 10);
  const posts = loadPosts(inputPath);

  const recommendations = hashtagAnalyzer.getHashtagRecommendations(posts, topLimit);

  console.log('\n--- TRENDING HASHTAGS ---');
  recommendations.trending.forEach((h, i) => {
    console.log(`  ${i + 1}. #${h.tag} — ${h.count} uses, ${h.avgEngagementRate}% avg engagement, ${h.trend}`);
  });

  console.log('\n--- BEST PERFORMING HASHTAGS ---');
  recommendations.bestPerforming.forEach((h, i) => {
    console.log(`  ${i + 1}. #${h.tag} — ${h.avgEngagementRate}% avg engagement (${h.performanceTier})`);
  });

  console.log('\n--- RECOMMENDED HASHTAGS ---');
  recommendations.recommended.forEach((h, i) => {
    console.log(`  ${i + 1}. #${h.tag} — Score: ${h.score} | Popularity: ${h.popularity} | Performance: ${h.performance}%`);
  });

  console.log('\n--- TOP COMBINATIONS ---');
  recommendations.topCombinations.forEach((c, i) => {
    console.log(`  ${i + 1}. #${c.tags.join(' + #')} — ${c.avgEngagementRate}% avg engagement, ${c.uniquePosts} posts`);
  });
  console.log('');
}

function cmdTiming(flags) {
  const inputPath = flags.input || flags.i || path.join(__dirname, '..', 'data', 'sample_posts.json');
  const posts = loadPosts(inputPath);

  const insights = timingAdvisor.getTimingInsights(posts);

  console.log('\n--- OPTIMAL POSTING TIMES ---');
  console.log('Best Days:');
  insights.bestDays.forEach(d => {
    console.log(`  ${d.day}: ${d.avgEngagement}% avg engagement (${d.postCount} posts)`);
  });

  console.log('\nBest Hours:');
  insights.bestHours.slice(0, 5).forEach(h => {
    console.log(`  ${h.displayHour}: ${h.avgEngagement}% avg engagement (${h.postCount} posts)`);
  });

  console.log('\nTop Time Slots:');
  insights.optimalSlots.forEach((slot, i) => {
    console.log(`  ${i + 1}. ${slot.display} — Score: ${slot.score}`);
  });

  console.log('\nTiming Consistency:', `${(insights.consistency * 100).toFixed(1)}%`);

  console.log('\nInsights:');
  insights.insights.forEach(insight => {
    console.log(`  * ${insight}`);
  });
  console.log('');
}

function cmdSentiment(flags) {
  const inputPath = flags.input || flags.i || path.join(__dirname, '..', 'data', 'sample_posts.json');
  const posts = loadPosts(inputPath);

  const analysis = sentiment.analyzeAllComments(posts);

  console.log('\n--- SENTIMENT ANALYSIS ---');
  console.log(`Total Comments Analyzed: ${analysis.totalComments}`);
  console.log(`Average Confidence: ${analysis.avgConfidence}`);
  console.log('\nDistribution:');
  console.log(`  Positive: ${(analysis.distribution.positive * 100).toFixed(1)}%`);
  console.log(`  Neutral:  ${(analysis.distribution.neutral * 100).toFixed(1)}%`);
  console.log(`  Negative: ${(analysis.distribution.negative * 100).toFixed(1)}%`);
  console.log(`  Net Sentiment: ${((analysis.distribution.positive - analysis.distribution.negative) * 100).toFixed(1)}%`);

  if (analysis.topPositive.length > 0) {
    console.log('\nTop Positive Comments:');
    analysis.topPositive.slice(0, 3).forEach((c, i) => {
      console.log(`  ${i + 1}. "${c.text}" (confidence: ${c.confidence})`);
    });
  }

  if (analysis.topNegative.length > 0) {
    console.log('\nTop Negative Comments:');
    analysis.topNegative.slice(0, 3).forEach((c, i) => {
      console.log(`  ${i + 1}. "${c.text}" (confidence: ${c.confidence})`);
    });
  }
  console.log('');
}

function cmdCompetitor(flags) {
  const inputPath = flags.input || flags.i || path.join(__dirname, '..', 'data', 'sample_posts.json');
  const posts = loadPosts(inputPath);

  const competitors = competitor.generateCompetitorProfiles(5);
  const insights = competitor.getCompetitiveInsights(posts, competitors);

  console.log('\n--- COMPETITOR COMPARISON ---');
  console.log(`Compared against ${competitors.length} competitors\n`);

  console.log('Rankings:');
  console.log(`  Engagement Rank: #${insights.comparison.yourRank.engagement} of ${insights.comparison.totalCompared}`);
  console.log(`  Follower Rank:   #${insights.comparison.yourRank.followers} of ${insights.comparison.totalCompared}`);
  console.log(`  Percentile:      ${insights.comparison.percentiles.engagement}th`);

  console.log('\nCompetitor Profiles:');
  insights.comparison.profiles.slice(1).forEach((p, i) => {
    console.log(`  ${i + 1}. ${p.name} — ${p.avgEngagementRate}% engagement | ${p.followers.toLocaleString()} followers | ${p.postFrequency}/week`);
  });

  console.log('\nKey Insights:');
  insights.insights.forEach(insight => {
    console.log(`  * ${insight}`);
  });

  console.log('\nRecommendations:');
  insights.recommendations.forEach((rec, i) => {
    console.log(`  ${i + 1}. ${rec}`);
  });
  console.log('');
}

// ------------------------------------------------------------------
// Utilities
// ------------------------------------------------------------------

function loadPosts(inputPath) {
  if (!fs.existsSync(inputPath)) {
    console.error(`Error: File not found: ${inputPath}`);
    console.error('Run "node cli.js generate" to create sample data.');
    process.exit(1);
  }

  try {
    const data = fs.readFileSync(inputPath, 'utf8');
    const posts = JSON.parse(data);

    if (!Array.isArray(posts)) {
      throw new Error('Expected JSON file to contain an array of posts');
    }

    return posts;
  } catch (err) {
    console.error(`Error reading posts: ${err.message}`);
    process.exit(1);
  }
}

function writeOutput(outputPath, content) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(outputPath, content, 'utf8');
}

// ------------------------------------------------------------------
// Main
// ------------------------------------------------------------------

function main() {
  const { command, flags } = parseArgs(process.argv);

  switch (command) {
    case 'generate':
      cmdGenerate(flags);
      break;
    case 'report':
      cmdReport(flags);
      break;
    case 'engagement':
      cmdEngagement(flags);
      break;
    case 'hashtags':
      cmdHashtags(flags);
      break;
    case 'timing':
      cmdTiming(flags);
      break;
    case 'sentiment':
      cmdSentiment(flags);
      break;
    case 'competitor':
      cmdCompetitor(flags);
      break;
    case 'help':
    default:
      showHelp();
      break;
  }
}

main();
