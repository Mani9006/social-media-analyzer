/**
 * test_engagement.js — Engagement Module Unit Tests
 */

'use strict';

const {
  calculateEngagementRate,
  calculateAggregateStats,
  rankPostsByEngagement,
  getEngagementTrend,
  compareByPlatform,
  compareByMediaType
} = require('../src/engagement');

// ------------------------------------------------------------------
// Fixtures
// ------------------------------------------------------------------

function createPost(overrides = {}) {
  return {
    id: `post_${Math.random().toString(36).substring(2, 8)}`,
    platform: 'instagram',
    content: 'Test post content',
    author: 'test_user',
    timestamp: new Date().toISOString(),
    likes: 100,
    shares: 20,
    comments: [
      { id: 'c1', text: 'Great post!', likes: 5 },
      { id: 'c2', text: 'Thanks for sharing', likes: 2 }
    ],
    hashtags: ['test'],
    reach: 1000,
    mediaType: 'image',
    followersAtPost: 5000,
    ...overrides
  };
}

function createPosts(count, overrides = {}) {
  return Array.from({ length: count }, (_, i) =>
    createPost({ id: `post_${i}`, ...overrides })
  );
}

// ------------------------------------------------------------------
// calculateEngagementRate
// ------------------------------------------------------------------

describe('calculateEngagementRate', () => {
  test('calculates correct engagement rate for a post', () => {
    const post = createPost({ likes: 100, shares: 20, reach: 1000 });
    const result = calculateEngagementRate(post);

    expect(result).toHaveProperty('postId');
    expect(result).toHaveProperty('rateByReach');
    expect(result).toHaveProperty('rateByFollowers');
    expect(result).toHaveProperty('weightedScore');
    expect(result.likes).toBe(100);
    expect(result.shares).toBe(20);
    expect(result.commentCount).toBe(2);
    expect(result.reach).toBe(1000);
  });

  test('engagement rate by reach is calculated correctly', () => {
    // (likes + shares + comments) / reach * 100
    // (100 + 20 + 2) / 1000 * 100 = 12.2%
    const post = createPost({ likes: 100, shares: 20, reach: 1000, comments: [{ id: 'c1' }, { id: 'c2' }] });
    const result = calculateEngagementRate(post);

    const expected = ((100 + 20 + 2) / 1000) * 100;
    expect(result.rateByReach).toBeCloseTo(expected, 1);
  });

  test('handles post with no comments', () => {
    const post = createPost({ comments: [], likes: 50, shares: 10, reach: 500 });
    const result = calculateEngagementRate(post);

    expect(result.commentCount).toBe(0);
    expect(result.rateByReach).toBe(((50 + 10) / 500) * 100);
  });

  test('handles zero reach gracefully', () => {
    const post = createPost({ reach: 0, likes: 0, shares: 0, comments: [] });
    const result = calculateEngagementRate(post);

    expect(result.rateByReach).toBe(0);
    expect(result.reach).toBe(1); // Falls back to 1
  });

  test('uses provided followers parameter', () => {
    const post = createPost({ likes: 100, shares: 20, reach: 1000 });
    const result = calculateEngagementRate(post, 2000);

    const expectedByFollowers = ((100 + 20 + 2) / 2000) * 100;
    expect(result.rateByFollowers).toBeCloseTo(expectedByFollowers, 1);
  });

  test('throws TypeError for non-object input', () => {
    expect(() => calculateEngagementRate(null)).toThrow(TypeError);
    expect(() => calculateEngagementRate('invalid')).toThrow(TypeError);
    expect(() => calculateEngagementRate(42)).toThrow(TypeError);
  });

  test('handles missing properties with defaults', () => {
    const post = { id: 'minimal' };
    const result = calculateEngagementRate(post);

    expect(result.rateByReach).toBe(0);
    expect(result.rateByFollowers).toBe(0);
    expect(result.weightedScore).toBe(0);
  });
});

// ------------------------------------------------------------------
// calculateAggregateStats
// ------------------------------------------------------------------

describe('calculateAggregateStats', () => {
  test('calculates aggregate stats for multiple posts', () => {
    const posts = [
      createPost({ likes: 100, shares: 20, reach: 1000 }),
      createPost({ likes: 200, shares: 40, reach: 2000 }),
      createPost({ likes: 50, shares: 10, reach: 500 })
    ];

    const result = calculateAggregateStats(posts);

    expect(result.postCount).toBe(3);
    expect(result.totalLikes).toBe(350);
    expect(result.totalShares).toBe(70);
    expect(result.meanRate).toBeGreaterThan(0);
    expect(result.medianRate).toBeGreaterThan(0);
  });

  test('returns zero defaults for empty array', () => {
    const result = calculateAggregateStats([]);

    expect(result.meanRate).toBe(0);
    expect(result.medianRate).toBe(0);
    expect(result.stdDev).toBe(0);
    expect(result.totalLikes).toBe(0);
    expect(result.postCount).toBe(0);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => calculateAggregateStats(null)).toThrow(TypeError);
    expect(() => calculateAggregateStats('invalid')).toThrow(TypeError);
    expect(() => calculateAggregateStats({})).toThrow(TypeError);
  });

  test('standard deviation is non-negative', () => {
    const posts = createPosts(5);
    const result = calculateAggregateStats(posts);

    expect(result.stdDev).toBeGreaterThanOrEqual(0);
  });
});

// ------------------------------------------------------------------
// rankPostsByEngagement
// ------------------------------------------------------------------

describe('rankPostsByEngagement', () => {
  test('returns posts sorted by engagement rate descending', () => {
    const posts = [
      createPost({ id: 'low', likes: 10, shares: 1, reach: 1000 }),
      createPost({ id: 'high', likes: 500, shares: 100, reach: 1000 }),
      createPost({ id: 'mid', likes: 100, shares: 20, reach: 1000 })
    ];

    const ranked = rankPostsByEngagement(posts);

    expect(ranked[0].postId).toBe('high');
    expect(ranked[1].postId).toBe('mid');
    expect(ranked[2].postId).toBe('low');
  });

  test('respects the limit parameter', () => {
    const posts = createPosts(10);
    const ranked = rankPostsByEngagement(posts, 'rateByReach', 3);

    expect(ranked).toHaveLength(3);
  });

  test('returns all posts when no limit specified', () => {
    const posts = createPosts(7);
    const ranked = rankPostsByEngagement(posts);

    expect(ranked).toHaveLength(7);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => rankPostsByEngagement(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getEngagementTrend
// ------------------------------------------------------------------

describe('getEngagementTrend', () => {
  test('groups posts by day and calculates trends', () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);

    const posts = [
      createPost({ timestamp: now.toISOString(), likes: 100, reach: 1000 }),
      createPost({ timestamp: yesterday.toISOString(), likes: 50, reach: 1000 })
    ];

    const trend = getEngagementTrend(posts, 'day');

    expect(Array.isArray(trend)).toBe(true);
    expect(trend.length).toBeGreaterThanOrEqual(1);
    expect(trend[0]).toHaveProperty('period');
    expect(trend[0]).toHaveProperty('meanRate');
  });

  test('supports week granularity', () => {
    const posts = createPosts(5, {
      timestamp: new Date().toISOString()
    });

    const trend = getEngagementTrend(posts, 'week');

    expect(Array.isArray(trend)).toBe(true);
  });

  test('supports month granularity', () => {
    const posts = createPosts(5, {
      timestamp: new Date().toISOString()
    });

    const trend = getEngagementTrend(posts, 'month');

    expect(Array.isArray(trend)).toBe(true);
  });

  test('throws error for unknown granularity', () => {
    expect(() => getEngagementTrend(createPosts(3), 'invalid')).toThrow('Unknown granularity');
  });

  test('returns empty array for empty posts', () => {
    expect(getEngagementTrend([], 'day')).toEqual([]);
  });
});

// ------------------------------------------------------------------
// compareByPlatform
// ------------------------------------------------------------------

describe('compareByPlatform', () => {
  test('groups stats by platform', () => {
    const posts = [
      createPost({ platform: 'instagram', likes: 100, reach: 1000 }),
      createPost({ platform: 'instagram', likes: 200, reach: 1000 }),
      createPost({ platform: 'twitter', likes: 50, reach: 1000 }),
      createPost({ platform: 'facebook', likes: 150, reach: 1000 })
    ];

    const result = compareByPlatform(posts);

    expect(result).toHaveProperty('instagram');
    expect(result).toHaveProperty('twitter');
    expect(result).toHaveProperty('facebook');
    expect(result.instagram.postCount).toBe(2);
    expect(result.twitter.postCount).toBe(1);
  });

  test('handles unknown platform', () => {
    const posts = [createPost({ platform: undefined, likes: 100, reach: 1000 })];
    const result = compareByPlatform(posts);

    expect(result).toHaveProperty('unknown');
  });

  test('throws TypeError for non-array input', () => {
    expect(() => compareByPlatform(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// compareByMediaType
// ------------------------------------------------------------------

describe('compareByMediaType', () => {
  test('groups stats by media type', () => {
    const posts = [
      createPost({ mediaType: 'video', likes: 200, reach: 1000 }),
      createPost({ mediaType: 'image', likes: 100, reach: 1000 }),
      createPost({ mediaType: 'video', likes: 300, reach: 1000 })
    ];

    const result = compareByMediaType(posts);

    expect(result).toHaveProperty('video');
    expect(result).toHaveProperty('image');
    expect(result.video.postCount).toBe(2);
    expect(result.image.postCount).toBe(1);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => compareByMediaType(null)).toThrow(TypeError);
  });
});
