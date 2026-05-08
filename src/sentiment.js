/**
 * sentiment.js — Comment Sentiment Analysis Engine
 *
 * Lexicon-based sentiment classification for social media comments.
 * Supports positive, neutral, and negative classification with
 * confidence scoring.
 */

'use strict';

// ------------------------------------------------------------------
// Sentiment Lexicons
// ------------------------------------------------------------------

const POSITIVE_WORDS = new Set([
  'amazing', 'awesome', 'excellent', 'fantastic', 'great', 'good', 'best',
  'love', 'like', 'happy', 'wonderful', 'brilliant', 'perfect', 'beautiful',
  'incredible', 'outstanding', 'superb', 'magnificent', 'fabulous', 'impressive',
  'helpful', 'inspiring', 'exciting', 'enjoy', 'recommended', 'thanks', 'thank',
  'useful', 'valuable', 'insightful', 'informative', 'well', 'nice', 'cool',
  'strong', 'smart', 'clever', 'elegant', 'smooth', 'easy', 'effective',
  'powerful', 'solid', 'clean', 'fresh', 'bright', 'success', 'win', 'winning',
  'progress', 'growth', 'improvement', ' breakthrough', 'innovation', 'creative',
  'genius', 'masterpiece', 'top', 'high', 'quality', 'professional', 'polished',
  'refined', 'sharp', 'clear', 'concise', 'rich', 'deep', 'meaningful',
  'positive', 'optimistic', 'hopeful', 'encouraging', 'motivating', 'uplifting'
]);

const NEGATIVE_WORDS = new Set([
  'bad', 'terrible', 'awful', 'horrible', 'worst', 'hate', 'dislike', 'angry',
  'sad', 'disappointed', 'frustrating', 'annoying', 'boring', 'dull', 'poor',
  'weak', 'wrong', 'fail', 'failure', 'error', 'buggy', 'broken', 'slow',
  'confusing', 'complicated', 'difficult', 'hard', 'ugly', 'messy', 'dirty',
  'waste', 'useless', 'pointless', 'meaningless', 'irrelevant', 'outdated',
  'deprecated', 'obsolete', 'missing', 'lacking', 'insufficient', 'inadequate',
  'overrated', 'overhyped', 'expensive', 'costly', 'risky', 'dangerous',
  'unstable', 'unreliable', 'inconsistent', 'problem', 'issue', 'concern',
  'warning', 'caution', 'avoid', 'skip', 'ignore', 'negative', 'pessimistic',
  'discouraging', 'demotivating', 'depressing', 'regret', 'unfortunate'
]);

const INTENSIFIERS = new Set([
  'very', 'really', 'extremely', 'incredibly', 'absolutely', 'completely',
  'totally', 'utterly', 'quite', 'pretty', 'fairly', 'rather', 'super',
  'highly', 'deeply', 'strongly', 'definitely', 'certainly', 'truly',
  'genuinely', 'remarkably', 'exceptionally', 'especially', 'particularly'
]);

const NEGATORS = new Set([
  'not', 'no', 'never', 'neither', 'nor', 'hardly', 'scarcely', 'barely',
  "n't", 'without', 'lack', 'lacking', 'except', 'but', 'apart', 'nothing'
]);

// ------------------------------------------------------------------
// Core Analysis
// ------------------------------------------------------------------

function analyzeComment(text) {
  if (typeof text !== 'string') {
    throw new TypeError('Comment text must be a string');
  }

  if (text.trim().length === 0) {
    return { sentiment: 'neutral', score: 0, confidence: 0, wordCount: 0 };
  }

  const words = tokenize(text);
  let positiveScore = 0;
  let negativeScore = 0;
  let detectedWords = [];

  for (let i = 0; i < words.length; i++) {
    const word = words[i].toLowerCase();
    const prevWord = i > 0 ? words[i - 1].toLowerCase() : null;
    const isNegated = prevWord && NEGATORS.has(prevWord);
    const isIntensified = prevWord && INTENSIFIERS.has(prevWord);
    let multiplier = isIntensified ? 1.5 : 1;

    if (POSITIVE_WORDS.has(word)) {
      const score = isNegated ? -1 * multiplier : 1 * multiplier;
      positiveScore += Math.max(score, 0);
      negativeScore += Math.max(-score, 0);
      detectedWords.push({ word, type: isNegated ? 'negated-positive' : 'positive', score });
    } else if (NEGATIVE_WORDS.has(word)) {
      const score = isNegated ? 1 * multiplier : -1 * multiplier;
      negativeScore += Math.max(-score, 0);
      positiveScore += Math.max(score, 0);
      detectedWords.push({ word, type: isNegated ? 'negated-negative' : 'negative', score });
    }
  }

  const totalScore = positiveScore - negativeScore;
  const totalWeighted = positiveScore + negativeScore;

  let sentiment;
  if (totalScore > 0.3) {
    sentiment = 'positive';
  } else if (totalScore < -0.3) {
    sentiment = 'negative';
  } else {
    sentiment = 'neutral';
  }

  // Confidence based on word count and clarity of signal
  const wordCount = words.length;
  const signalStrength = totalWeighted > 0 ? Math.abs(totalScore) / totalWeighted : 0;
  const lengthFactor = Math.min(wordCount / 10, 1);
  const confidence = round(0.3 + (signalStrength * 0.5) + (lengthFactor * 0.2), 3);
  const clampedConfidence = Math.min(confidence, 1);

  return {
    sentiment,
    score: round(totalScore, 3),
    confidence: clampedConfidence,
    wordCount,
    detectedWords: detectedWords.length > 0 ? detectedWords : undefined
  };
}

function analyzePostComments(post) {
  if (!post || typeof post !== 'object') {
    throw new TypeError('Post must be a valid object');
  }

  const comments = Array.isArray(post.comments) ? post.comments : [];
  const results = comments.map(c => ({
    commentId: c.id || 'unknown',
    text: c.text || '',
    ...analyzeComment(c.text || '')
  }));

  const distribution = { positive: 0, neutral: 0, negative: 0 };
  let totalConfidence = 0;

  for (const r of results) {
    distribution[r.sentiment]++;
    totalConfidence += r.confidence;
  }

  const total = results.length || 1;
  const dominant = Object.entries(distribution)
    .sort((a, b) => b[1] - a[1])[0][0];

  return {
    postId: post.id,
    commentCount: comments.length,
    distribution: {
      positive: round(distribution.positive / total, 3),
      neutral: round(distribution.neutral / total, 3),
      negative: round(distribution.negative / total, 3)
    },
    dominantSentiment: dominant,
    avgConfidence: round(totalConfidence / total, 3),
    comments: results
  };
}

function analyzeAllComments(posts) {
  if (!Array.isArray(posts)) {
    throw new TypeError('Expected posts to be an array');
  }

  if (posts.length === 0) {
    return {
      totalComments: 0,
      distribution: { positive: 0, neutral: 0, negative: 0 },
      avgConfidence: 0,
      byPost: [],
      topPositive: [],
      topNegative: []
    };
  }

  const byPost = posts.map(p => analyzePostComments(p));

  let totalPositive = 0;
  let totalNeutral = 0;
  let totalNegative = 0;
  let totalConfidence = 0;
  let totalComments = 0;

  for (const p of byPost) {
    totalPositive += p.distribution.positive * p.commentCount;
    totalNeutral += p.distribution.neutral * p.commentCount;
    totalNegative += p.distribution.negative * p.commentCount;
    totalConfidence += p.avgConfidence * p.commentCount;
    totalComments += p.commentCount;
  }

  const allCommentResults = [];
  for (const post of posts) {
    const comments = Array.isArray(post.comments) ? post.comments : [];
    for (const comment of comments) {
      const result = analyzeComment(comment.text || '');
      allCommentResults.push({
        postId: post.id,
        commentId: comment.id,
        text: comment.text,
        ...result
      });
    }
  }

  const grandTotal = totalComments || 1;
  const topPositive = allCommentResults
    .filter(c => c.sentiment === 'positive')
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  const topNegative = allCommentResults
    .filter(c => c.sentiment === 'negative')
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  return {
    totalComments,
    distribution: {
      positive: round(totalPositive / grandTotal, 3),
      neutral: round(totalNeutral / grandTotal, 3),
      negative: round(totalNegative / grandTotal, 3)
    },
    avgConfidence: totalComments > 0 ? round(totalConfidence / totalComments, 3) : 0,
    byPost,
    topPositive,
    topNegative
  };
}

function getSentimentTrend(posts, granularity = 'week') {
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
    const analysis = analyzeAllComments(grouped[key]);
    return {
      period: key,
      sentimentScore: round(
        analysis.distribution.positive - analysis.distribution.negative,
        3
      ),
      ...analysis.distribution,
      commentCount: analysis.totalComments
    };
  });
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z\s']/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1);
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
  analyzeComment,
  analyzePostComments,
  analyzeAllComments,
  getSentimentTrend,
  // Expose for testing
  POSITIVE_WORDS,
  NEGATIVE_WORDS,
  INTENSIFIERS,
  NEGATORS
};
