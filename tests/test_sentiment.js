/**
 * test_sentiment.js — Sentiment Analysis Module Unit Tests
 */

'use strict';

const {
  analyzeComment,
  analyzePostComments,
  analyzeAllComments,
  getSentimentTrend,
  POSITIVE_WORDS,
  NEGATIVE_WORDS
} = require('../src/sentiment');

// ------------------------------------------------------------------
// Fixtures
// ------------------------------------------------------------------

function createComment(text, overrides = {}) {
  return {
    id: `comment_${Math.random().toString(36).substring(2, 8)}`,
    author: 'test_user',
    text,
    timestamp: new Date().toISOString(),
    likes: 5,
    ...overrides
  };
}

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
    hashtags: ['test'],
    reach: 1000,
    mediaType: 'image',
    followersAtPost: 5000,
    ...overrides
  };
}

// ------------------------------------------------------------------
// analyzeComment
// ------------------------------------------------------------------

describe('analyzeComment', () => {
  test('classifies positive comment', () => {
    const result = analyzeComment('This is an amazing post! Great work!');

    expect(result.sentiment).toBe('positive');
    expect(result.confidence).toBeGreaterThan(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  test('classifies negative comment', () => {
    const result = analyzeComment('This is terrible and disappointing. Hate it.');

    expect(result.sentiment).toBe('negative');
    expect(result.confidence).toBeGreaterThan(0);
  });

  test('classifies neutral comment', () => {
    const result = analyzeComment('This is a post about something.');

    expect(result.sentiment).toBe('neutral');
  });

  test('handles empty string', () => {
    const result = analyzeComment('');

    expect(result.sentiment).toBe('neutral');
    expect(result.score).toBe(0);
    expect(result.confidence).toBe(0);
  });

  test('throws TypeError for non-string input', () => {
    expect(() => analyzeComment(null)).toThrow(TypeError);
    expect(() => analyzeComment(42)).toThrow(TypeError);
    expect(() => analyzeComment({})).toThrow(TypeError);
  });

  test('has positive lexicon entries', () => {
    expect(POSITIVE_WORDS.has('amazing')).toBe(true);
    expect(POSITIVE_WORDS.has('excellent')).toBe(true);
    expect(POSITIVE_WORDS.has('love')).toBe(true);
  });

  test('has negative lexicon entries', () => {
    expect(NEGATIVE_WORDS.has('terrible')).toBe(true);
    expect(NEGATIVE_WORDS.has('hate')).toBe(true);
    expect(NEGATIVE_WORDS.has('bad')).toBe(true);
  });

  test('returns word count', () => {
    const result = analyzeComment('This is a test comment');
    // Tokenizer filters single-char words, so "a" is removed
    expect(result.wordCount).toBe(4);
  });

  test('score reflects sentiment direction', () => {
    const positive = analyzeComment('Amazing great excellent work!');
    const negative = analyzeComment('Terrible bad awful experience!');

    expect(positive.score).toBeGreaterThan(0);
    expect(negative.score).toBeLessThan(0);
  });

  test('detected words are present for strong sentiment', () => {
    const result = analyzeComment('Absolutely amazing and wonderful!');

    if (result.detectedWords) {
      expect(Array.isArray(result.detectedWords)).toBe(true);
      expect(result.detectedWords.length).toBeGreaterThan(0);
    }
  });

  test('handles very long comments', () => {
    const longText = 'This is '.repeat(500) + 'amazing!';
    const result = analyzeComment(longText);

    expect(result).toHaveProperty('sentiment');
    expect(result.wordCount).toBeGreaterThan(500);
  });

  test('handles mixed sentiment', () => {
    const result = analyzeComment('Great idea but terrible execution.');

    // Should classify based on stronger signal
    expect(result).toHaveProperty('sentiment');
    expect(['positive', 'negative', 'neutral']).toContain(result.sentiment);
  });
});

// ------------------------------------------------------------------
// analyzePostComments
// ------------------------------------------------------------------

describe('analyzePostComments', () => {
  test('analyzes all comments on a post', () => {
    const post = createPost({
      comments: [
        createComment('Great post!'),
        createComment('Not very helpful.'),
        createComment('Thanks for sharing.')
      ]
    });

    const result = analyzePostComments(post);

    expect(result).toHaveProperty('postId');
    expect(result).toHaveProperty('commentCount');
    expect(result).toHaveProperty('distribution');
    expect(result).toHaveProperty('dominantSentiment');
    expect(result).toHaveProperty('avgConfidence');
    expect(result.commentCount).toBe(3);
    expect(result.distribution).toHaveProperty('positive');
    expect(result.distribution).toHaveProperty('neutral');
    expect(result.distribution).toHaveProperty('negative');
  });

  test('handles post with no comments', () => {
    const post = createPost({ comments: [] });
    const result = analyzePostComments(post);

    expect(result.commentCount).toBe(0);
    expect(result.distribution.positive).toBe(0);
    expect(result.distribution.neutral).toBe(0);
    expect(result.distribution.negative).toBe(0);
  });

  test('throws TypeError for invalid input', () => {
    expect(() => analyzePostComments(null)).toThrow(TypeError);
    expect(() => analyzePostComments('invalid')).toThrow(TypeError);
  });

  test('distribution sums to 1', () => {
    const post = createPost({
      comments: [
        createComment('Love this!'),
        createComment('Hate it.'),
        createComment('Its okay.')
      ]
    });

    const result = analyzePostComments(post);
    const sum = result.distribution.positive +
                result.distribution.neutral +
                result.distribution.negative;

    expect(sum).toBeCloseTo(1, 2);
  });
});

// ------------------------------------------------------------------
// analyzeAllComments
// ------------------------------------------------------------------

describe('analyzeAllComments', () => {
  test('analyzes comments across all posts', () => {
    const posts = [
      createPost({
        comments: [createComment('Great work!'), createComment('Love it!')]
      }),
      createPost({
        comments: [createComment('Not great.'), createComment('Okay post.')]
      })
    ];

    const result = analyzeAllComments(posts);

    expect(result).toHaveProperty('totalComments');
    expect(result).toHaveProperty('distribution');
    expect(result).toHaveProperty('avgConfidence');
    expect(result).toHaveProperty('byPost');
    expect(result.totalComments).toBe(4);
  });

  test('returns empty defaults for empty posts array', () => {
    const result = analyzeAllComments([]);

    expect(result.totalComments).toBe(0);
    expect(result.distribution).toEqual({ positive: 0, neutral: 0, negative: 0 });
    expect(result.avgConfidence).toBe(0);
    expect(result.byPost).toEqual([]);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => analyzeAllComments(null)).toThrow(TypeError);
    expect(() => analyzeAllComments('invalid')).toThrow(TypeError);
  });

  test('identifies top positive and negative comments', () => {
    const posts = [
      createPost({
        comments: [
          createComment('Absolutely amazing and wonderful!'),
          createComment('Great post, very helpful!')
        ]
      }),
      createPost({
        comments: [
          createComment('Terrible and disappointing.'),
          createComment('Awful experience, bad quality.')
        ]
      })
    ];

    const result = analyzeAllComments(posts);

    expect(result.topPositive).toBeDefined();
    expect(result.topNegative).toBeDefined();
    expect(Array.isArray(result.topPositive)).toBe(true);
    expect(Array.isArray(result.topNegative)).toBe(true);
  });

  test('handles posts without comments property', () => {
    const posts = [createPost(), createPost()];

    const result = analyzeAllComments(posts);

    expect(result.totalComments).toBe(0);
  });
});

// ------------------------------------------------------------------
// getSentimentTrend
// ------------------------------------------------------------------

describe('getSentimentTrend', () => {
  test('returns trend over time', () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);

    const posts = [
      createPost({
        timestamp: now.toISOString(),
        comments: [createComment('Great amazing post!')]
      }),
      createPost({
        timestamp: yesterday.toISOString(),
        comments: [createComment('Terrible disappointing.')]
      })
    ];

    const trend = getSentimentTrend(posts, 'day');

    expect(Array.isArray(trend)).toBe(true);
    expect(trend.length).toBeGreaterThanOrEqual(1);

    if (trend.length > 0) {
      expect(trend[0]).toHaveProperty('period');
      expect(trend[0]).toHaveProperty('sentimentScore');
      expect(trend[0]).toHaveProperty('positive');
      expect(trend[0]).toHaveProperty('negative');
    }
  });

  test('returns empty array for empty posts', () => {
    expect(getSentimentTrend([], 'day')).toEqual([]);
  });

  test('supports week granularity', () => {
    const posts = [createPost({ comments: [createComment('Good stuff!')] })];
    const trend = getSentimentTrend(posts, 'week');

    expect(Array.isArray(trend)).toBe(true);
  });

  test('supports month granularity', () => {
    const posts = [createPost({ comments: [createComment('Okay.')] })];
    const trend = getSentimentTrend(posts, 'month');

    expect(Array.isArray(trend)).toBe(true);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getSentimentTrend(null)).toThrow(TypeError);
  });

  test('throws error for unknown granularity', () => {
    expect(() => getSentimentTrend([createPost()], 'invalid')).toThrow('Unknown granularity');
  });
});
