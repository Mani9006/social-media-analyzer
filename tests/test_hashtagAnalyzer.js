/**
 * test_hashtagAnalyzer.js — Hashtag Analyzer Unit Tests
 */

'use strict';

const {
  extractHashtagStats,
  getTrendingHashtags,
  getBestPerformingHashtags,
  getHashtagCombinations,
  getHashtagRecommendations,
  getHashtagTrendOverTime,
  normalizeTag,
  getPerformanceTier
} = require('../src/hashtagAnalyzer');

// ------------------------------------------------------------------
// Fixtures
// ------------------------------------------------------------------

function createPost(overrides = {}) {
  return {
    id: `post_${Math.random().toString(36).substring(2, 8)}`,
    platform: 'instagram',
    content: 'Test post',
    author: 'test_user',
    timestamp: new Date().toISOString(),
    likes: 100,
    shares: 20,
    comments: [],
    hashtags: ['javascript', 'coding'],
    reach: 1000,
    mediaType: 'image',
    followersAtPost: 5000,
    ...overrides
  };
}

// ------------------------------------------------------------------
// normalizeTag
// ------------------------------------------------------------------

describe('normalizeTag', () => {
  test('lowercases tags', () => {
    expect(normalizeTag('JavaScript')).toBe('javascript');
  });

  test('removes leading hash', () => {
    expect(normalizeTag('#javascript')).toBe('javascript');
  });

  test('trims whitespace', () => {
    expect(normalizeTag('  javascript  ')).toBe('javascript');
  });

  test('returns empty string for non-string input', () => {
    expect(normalizeTag(null)).toBe('');
    expect(normalizeTag(42)).toBe('');
  });
});

// ------------------------------------------------------------------
// getPerformanceTier
// ------------------------------------------------------------------

describe('getPerformanceTier', () => {
  test('returns correct tiers', () => {
    expect(getPerformanceTier(10)).toBe('excellent');
    expect(getPerformanceTier(6)).toBe('good');
    expect(getPerformanceTier(4)).toBe('average');
    expect(getPerformanceTier(2)).toBe('below_average');
    expect(getPerformanceTier(0.5)).toBe('poor');
  });
});

// ------------------------------------------------------------------
// extractHashtagStats
// ------------------------------------------------------------------

describe('extractHashtagStats', () => {
  test('extracts stats from posts with hashtags', () => {
    const posts = [
      createPost({ hashtags: ['javascript', 'coding'], likes: 100, reach: 1000 }),
      createPost({ hashtags: ['javascript', 'react'], likes: 200, reach: 2000 }),
      createPost({ hashtags: ['coding'], likes: 50, reach: 500 })
    ];

    const stats = extractHashtagStats(posts);

    expect(Array.isArray(stats)).toBe(true);
    expect(stats.length).toBe(3);

    const jsTag = stats.find(s => s.tag === 'javascript');
    expect(jsTag).toBeDefined();
    expect(jsTag.count).toBe(2);
  });

  test('sorts by count descending', () => {
    const posts = [
      createPost({ hashtags: ['a'], likes: 100, reach: 1000 }),
      createPost({ hashtags: ['a'], likes: 100, reach: 1000 }),
      createPost({ hashtags: ['a'], likes: 100, reach: 1000 }),
      createPost({ hashtags: ['b'], likes: 100, reach: 1000 })
    ];

    const stats = extractHashtagStats(posts);

    expect(stats[0].tag).toBe('a');
    expect(stats[0].count).toBe(3);
  });

  test('returns empty array for posts without hashtags', () => {
    const posts = [createPost({ hashtags: [] })];
    const stats = extractHashtagStats(posts);

    expect(stats).toEqual([]);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => extractHashtagStats(null)).toThrow(TypeError);
  });

  test('calculates averages correctly', () => {
    const posts = [
      createPost({ hashtags: ['test'], likes: 100, shares: 10, reach: 1000 }),
      createPost({ hashtags: ['test'], likes: 200, shares: 20, reach: 2000 })
    ];

    const stats = extractHashtagStats(posts);
    const testTag = stats.find(s => s.tag === 'test');

    expect(testTag.avgLikes).toBe(150);
    expect(testTag.count).toBe(2);
  });
});

// ------------------------------------------------------------------
// getTrendingHashtags
// ------------------------------------------------------------------

describe('getTrendingHashtags', () => {
  test('returns top trending hashtags', () => {
    const posts = [
      createPost({ hashtags: ['javascript'], likes: 100, reach: 1000 }),
      createPost({ hashtags: ['javascript'], likes: 200, reach: 2000 }),
      createPost({ hashtags: ['python'], likes: 50, reach: 500 })
    ];

    const trending = getTrendingHashtags(posts, 2);

    expect(trending).toHaveLength(2);
    expect(trending[0]).toHaveProperty('rank');
    expect(trending[0]).toHaveProperty('tag');
    expect(trending[0]).toHaveProperty('count');
    expect(trending[0]).toHaveProperty('trend');
    expect(trending[0].tag).toBe('javascript');
  });

  test('respects the limit parameter', () => {
    const posts = Array.from({ length: 20 }, (_, i) =>
      createPost({ hashtags: [`tag_${i}`], likes: 100, reach: 1000 })
    );

    const trending = getTrendingHashtags(posts, 5);

    expect(trending).toHaveLength(5);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getTrendingHashtags(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getBestPerformingHashtags
// ------------------------------------------------------------------

describe('getBestPerformingHashtags', () => {
  test('returns hashtags sorted by engagement rate', () => {
    const posts = [
      createPost({ hashtags: ['high_perf'], likes: 500, shares: 100, reach: 1000 }),
      createPost({ hashtags: ['high_perf'], likes: 400, shares: 80, reach: 1000 }),
      createPost({ hashtags: ['low_perf'], likes: 10, shares: 1, reach: 1000 }),
      createPost({ hashtags: ['low_perf'], likes: 15, shares: 2, reach: 1000 })
    ];

    const best = getBestPerformingHashtags(posts, 10);

    expect(best.length).toBeGreaterThanOrEqual(1);
    expect(best[0]).toHaveProperty('performanceTier');
  });

  test('filters out tags with fewer than 2 uses', () => {
    const posts = [
      createPost({ hashtags: ['once'], likes: 1000, reach: 1000 }),
      createPost({ hashtags: ['many', 'many'], likes: 10, reach: 1000 }),
      createPost({ hashtags: ['many', 'many'], likes: 20, reach: 1000 })
    ];

    const best = getBestPerformingHashtags(posts, 10);

    const onceTag = best.find(b => b.tag === 'once');
    expect(onceTag).toBeUndefined();
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getBestPerformingHashtags(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getHashtagCombinations
// ------------------------------------------------------------------

describe('getHashtagCombinations', () => {
  test('finds tag pairs used together', () => {
    const posts = [
      createPost({ hashtags: ['javascript', 'react', 'coding'], likes: 100, reach: 1000 }),
      createPost({ hashtags: ['javascript', 'react'], likes: 200, reach: 2000 }),
      createPost({ hashtags: ['python', 'coding'], likes: 50, reach: 500 })
    ];

    const combos = getHashtagCombinations(posts, 10);

    expect(Array.isArray(combos)).toBe(true);
    expect(combos.length).toBeGreaterThanOrEqual(1);

    const jsReactCombo = combos.find(c =>
      c.tags.includes('javascript') && c.tags.includes('react')
    );
    expect(jsReactCombo).toBeDefined();
  });

  test('returns empty array when no multi-tag posts', () => {
    const posts = [
      createPost({ hashtags: ['only_one'] }),
      createPost({ hashtags: ['another_only'] })
    ];

    const combos = getHashtagCombinations(posts);
    expect(combos).toEqual([]);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getHashtagCombinations(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getHashtagRecommendations
// ------------------------------------------------------------------

describe('getHashtagRecommendations', () => {
  test('returns recommendations with all categories', () => {
    const posts = [
      createPost({ hashtags: ['javascript', 'react'], likes: 100, reach: 1000 }),
      createPost({ hashtags: ['javascript', 'react'], likes: 200, reach: 2000 }),
      createPost({ hashtags: ['python', 'coding'], likes: 50, reach: 500 }),
      createPost({ hashtags: ['python', 'coding'], likes: 60, reach: 600 })
    ];

    const recs = getHashtagRecommendations(posts, 5);

    expect(recs).toHaveProperty('recommended');
    expect(recs).toHaveProperty('trending');
    expect(recs).toHaveProperty('bestPerforming');
    expect(recs).toHaveProperty('topCombinations');
    expect(recs.recommended.length).toBeLessThanOrEqual(5);
  });

  test('recommended tags have scores', () => {
    const posts = Array.from({ length: 10 }, () =>
      createPost({ hashtags: ['javascript', 'react'], likes: 100, reach: 1000 })
    );

    const recs = getHashtagRecommendations(posts, 3);

    expect(recs.recommended.length).toBeGreaterThanOrEqual(1);
    expect(recs.recommended[0]).toHaveProperty('score');
    expect(recs.recommended[0]).toHaveProperty('tier');
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getHashtagRecommendations(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getHashtagTrendOverTime
// ------------------------------------------------------------------

describe('getHashtagTrendOverTime', () => {
  test('tracks a single tag over time', () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);

    const posts = [
      createPost({ timestamp: now.toISOString(), hashtags: ['javascript'], likes: 100, reach: 1000 }),
      createPost({ timestamp: yesterday.toISOString(), hashtags: ['javascript'], likes: 200, reach: 2000 })
    ];

    const trend = getHashtagTrendOverTime(posts, 'javascript', 'day');

    expect(Array.isArray(trend)).toBe(true);
    expect(trend.length).toBeGreaterThanOrEqual(1);
    expect(trend[0]).toHaveProperty('period');
    expect(trend[0]).toHaveProperty('avgEngagementRate');
  });

  test('throws TypeError for empty tag', () => {
    const posts = [createPost()];
    expect(() => getHashtagTrendOverTime(posts, '', 'day')).toThrow(TypeError);
  });

  test('throws TypeError for non-array posts', () => {
    expect(() => getHashtagTrendOverTime(null, 'test', 'day')).toThrow(TypeError);
  });
});
