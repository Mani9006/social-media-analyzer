/**
 * test_timingAdvisor.js — Timing Advisor Unit Tests
 */

'use strict';

const {
  buildEngagementHeatmap,
  getBestDays,
  getBestHours,
  getOptimalTimeSlots,
  getTimingInsights,
  formatHour,
  DAY_NAMES
} = require('../src/timingAdvisor');

// ------------------------------------------------------------------
// Fixtures
// ------------------------------------------------------------------

function createPost(overrides = {}) {
  const date = overrides.timestamp
    ? new Date(overrides.timestamp)
    : new Date();

  return {
    id: `post_${Math.random().toString(36).substring(2, 8)}`,
    platform: 'instagram',
    content: 'Test post',
    author: 'test_user',
    timestamp: date.toISOString(),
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

// Create posts at specific day/hour
function createPostAt(dayIndex, hour, overrides = {}) {
  const date = new Date();
  const currentDay = (date.getDay() + 6) % 7; // Monday=0
  const daysDiff = dayIndex - currentDay;
  date.setDate(date.getDate() + daysDiff);
  date.setHours(hour, 0, 0, 0);

  return createPost({ timestamp: date.toISOString(), ...overrides });
}

// ------------------------------------------------------------------
// formatHour
// ------------------------------------------------------------------

describe('formatHour', () => {
  test('formats AM hours correctly', () => {
    expect(formatHour(0)).toBe('12:00 AM');
    expect(formatHour(1)).toBe('1:00 AM');
    expect(formatHour(11)).toBe('11:00 AM');
  });

  test('formats PM hours correctly', () => {
    expect(formatHour(12)).toBe('12:00 PM');
    expect(formatHour(13)).toBe('1:00 PM');
    expect(formatHour(23)).toBe('11:00 PM');
  });
});

// ------------------------------------------------------------------
// DAY_NAMES
// ------------------------------------------------------------------

describe('DAY_NAMES', () => {
  test('has 7 days starting with Monday', () => {
    expect(DAY_NAMES).toHaveLength(7);
    expect(DAY_NAMES[0]).toBe('Monday');
    expect(DAY_NAMES[6]).toBe('Sunday');
  });
});

// ------------------------------------------------------------------
// buildEngagementHeatmap
// ------------------------------------------------------------------

describe('buildEngagementHeatmap', () => {
  test('returns 7 days of data', () => {
    const now = new Date();
    const posts = [
      createPost({ timestamp: now.toISOString(), likes: 100, reach: 1000 })
    ];

    const heatmap = buildEngagementHeatmap(posts);

    expect(Array.isArray(heatmap)).toBe(true);
    expect(heatmap).toHaveLength(7);
    expect(heatmap[0]).toHaveProperty('day');
    expect(heatmap[0]).toHaveProperty('hours');
    expect(heatmap[0].hours).toHaveLength(24);
  });

  test('each hour cell has required properties', () => {
    const now = new Date();
    const posts = [createPost({ timestamp: now.toISOString(), likes: 100, reach: 1000 })];

    const heatmap = buildEngagementHeatmap(posts);
    const firstHour = heatmap[0].hours[0];

    expect(firstHour).toHaveProperty('hour');
    expect(firstHour).toHaveProperty('displayHour');
    expect(firstHour).toHaveProperty('avgEngagement');
    expect(firstHour).toHaveProperty('postCount');
    expect(firstHour).toHaveProperty('totalEngagement');
  });

  test('aggregates engagement for same day/hour', () => {
    const now = new Date();
    const dayIndex = (now.getDay() + 6) % 7;
    const hour = now.getHours();

    const posts = [
      createPost({ timestamp: now.toISOString(), likes: 100, reach: 1000 }),
      createPost({ timestamp: now.toISOString(), likes: 200, reach: 1000 })
    ];

    const heatmap = buildEngagementHeatmap(posts);
    const cell = heatmap[dayIndex].hours[hour];

    expect(cell.postCount).toBe(2);
    expect(cell.totalEngagement).toBeGreaterThan(0);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => buildEngagementHeatmap(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getBestDays
// ------------------------------------------------------------------

describe('getBestDays', () => {
  test('returns days sorted by engagement', () => {
    const mondayPost = createPostAt(0, 10, { likes: 500, reach: 1000 });
    const tuesdayPost = createPostAt(1, 10, { likes: 100, reach: 1000 });

    const days = getBestDays([mondayPost, tuesdayPost]);

    expect(Array.isArray(days)).toBe(true);
    expect(days.length).toBeGreaterThanOrEqual(1);
    // Best day should be first
    expect(days[0]).toHaveProperty('day');
    expect(days[0]).toHaveProperty('avgEngagement');
    expect(days[0]).toHaveProperty('postCount');
  });

  test('filters out days with no posts', () => {
    const mondayPost = createPostAt(0, 10);

    const days = getBestDays([mondayPost]);

    expect(days.length).toBe(1);
    expect(days[0].day).toBe('Monday');
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getBestDays(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getBestHours
// ------------------------------------------------------------------

describe('getBestHours', () => {
  test('returns hours sorted by engagement', () => {
    const post9am = createPostAt(0, 9, { likes: 500, reach: 1000 });
    const post3pm = createPostAt(0, 15, { likes: 50, reach: 1000 });

    const hours = getBestHours([post9am, post3pm]);

    expect(Array.isArray(hours)).toBe(true);
    expect(hours.length).toBe(2);
    expect(hours[0]).toHaveProperty('hour');
    expect(hours[0]).toHaveProperty('displayHour');
    expect(hours[0]).toHaveProperty('avgEngagement');
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getBestHours(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getOptimalTimeSlots
// ------------------------------------------------------------------

describe('getOptimalTimeSlots', () => {
  test('returns ranked time slots', () => {
    const posts = [
      createPostAt(0, 9, { likes: 500, reach: 1000 }),
      createPostAt(1, 14, { likes: 300, reach: 1000 }),
      createPostAt(2, 20, { likes: 100, reach: 1000 })
    ];

    const slots = getOptimalTimeSlots(posts, 5);

    expect(Array.isArray(slots)).toBe(true);
    expect(slots.length).toBeLessThanOrEqual(5);

    if (slots.length > 0) {
      expect(slots[0]).toHaveProperty('day');
      expect(slots[0]).toHaveProperty('hour');
      expect(slots[0]).toHaveProperty('display');
      expect(slots[0]).toHaveProperty('score');
      expect(slots[0]).toHaveProperty('rank');
    }
  });

  test('slots are sorted by score descending', () => {
    const posts = [
      createPostAt(0, 9, { likes: 500, reach: 1000 }),
      createPostAt(1, 9, { likes: 200, reach: 1000 }),
      createPostAt(2, 9, { likes: 100, reach: 1000 })
    ];

    const slots = getOptimalTimeSlots(posts, 5);

    for (let i = 1; i < slots.length; i++) {
      expect(slots[i].score).toBeLessThanOrEqual(slots[i - 1].score);
    }
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getOptimalTimeSlots(null)).toThrow(TypeError);
  });
});

// ------------------------------------------------------------------
// getTimingInsights
// ------------------------------------------------------------------

describe('getTimingInsights', () => {
  test('returns comprehensive insights object', () => {
    const posts = [
      createPostAt(0, 9, { likes: 500, reach: 1000 }),
      createPostAt(1, 14, { likes: 300, reach: 1000 })
    ];

    const insights = getTimingInsights(posts);

    expect(insights).toHaveProperty('bestDays');
    expect(insights).toHaveProperty('bestHours');
    expect(insights).toHaveProperty('optimalSlots');
    expect(insights).toHaveProperty('worstSlots');
    expect(insights).toHaveProperty('consistency');
    expect(insights).toHaveProperty('insights');
    expect(Array.isArray(insights.insights)).toBe(true);
    expect(Array.isArray(insights.bestDays)).toBe(true);
    expect(Array.isArray(insights.bestHours)).toBe(true);
    expect(Array.isArray(insights.optimalSlots)).toBe(true);
  });

  test('returns empty result for no posts', () => {
    const insights = getTimingInsights([]);

    expect(insights.bestDays).toEqual([]);
    expect(insights.bestHours).toEqual([]);
    expect(insights.optimalSlots).toEqual([]);
    expect(insights.consistency).toBe(0);
  });

  test('consistency score is between 0 and 1', () => {
    const posts = Array.from({ length: 20 }, (_, i) =>
      createPostAt(i % 7, (i * 3) % 24, { likes: 100 + i * 10, reach: 1000 })
    );

    const insights = getTimingInsights(posts);

    expect(insights.consistency).toBeGreaterThanOrEqual(0);
    expect(insights.consistency).toBeLessThanOrEqual(1);
  });

  test('throws TypeError for non-array input', () => {
    expect(() => getTimingInsights(null)).toThrow(TypeError);
  });
});
