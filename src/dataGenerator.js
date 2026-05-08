/**
 * dataGenerator.js — Mock Social Media Data Generator
 *
 * Generates realistic social media posts with engagement metrics,
 * comments, timestamps, and hashtags for analysis testing.
 */

'use strict';

const fs = require('fs');
const path = require('path');

// ------------------------------------------------------------------
// Constants
// ------------------------------------------------------------------

const PLATFORMS = ['instagram', 'twitter', 'facebook', 'linkedin'];
const MEDIA_TYPES = ['image', 'video', 'text', 'carousel'];

const HASHTAG_POOL = [
  'javascript', 'nodejs', 'react', 'coding', 'developer', 'tech',
  'programming', 'webdev', 'frontend', 'backend', 'fullstack',
  'ai', 'machinelearning', 'datascience', 'cloud', 'devops',
  'startup', 'innovation', 'design', 'ux', 'productivity',
  'motivation', 'career', 'remote_work', 'freelance', 'opensource',
  'security', 'mobile', 'api', 'database', 'tutorial', 'tips',
  'news', 'trending', 'community', 'hackathon', 'portfolio',
  'learning', 'growth', 'business', 'marketing', 'seo', 'analytics'
];

const COMMENT_TEMPLATES = {
  positive: [
    'Amazing post! Very helpful.',
    'Love this content, keep it up!',
    'This is exactly what I needed to read today.',
    'Great insights, thank you for sharing!',
    'Fantastic breakdown of the topic.',
    'Best explanation I have seen so far!',
    'This changed my perspective completely.',
    'Incredible work, truly inspiring.',
    'So well written and informative!',
    'I learned something new today, thanks!'
  ],
  neutral: [
    'Interesting perspective.',
    'I have a question about this.',
    'Can you elaborate more on this topic?',
    'This is one way to look at it.',
    'Thanks for the information.',
    'I will try this out soon.',
    'Makes sense.',
    'Good point.',
    'Noted.',
    'Let me think about this.'
  ],
  negative: [
    'I disagree with this approach.',
    'This does not work in my experience.',
    'Too complicated for beginners.',
    'I expected more depth here.',
    'This seems outdated.',
    'Not very practical advice.',
    'I found this confusing.',
    'Overrated in my opinion.',
    'Missing some important context.',
    'Could be explained better.'
  ]
};

const POST_CONTENT_TEMPLATES = [
  'Just published a new article on {topic}. Check it out and let me know your thoughts! {hashtags}',
  'After {time} of working with {topic}, here are my key takeaways: {hashtags}',
  'Thread: Why {topic} matters for your career growth. {hashtags}',
  'Quick tip: You can improve your {topic} workflow by focusing on these 3 areas. {hashtags}',
  'The future of {topic} is exciting. Here is what I am most looking forward to. {hashtags}',
  'Common misconception about {topic} debunked. {hashtags}',
  'Behind the scenes: How we built our {topic} pipeline. {hashtags}',
  'Which {topic} tool do you prefer and why? Let me know below! {hashtags}',
  'Here is a simple guide to getting started with {topic}. {hashtags}',
  'Reflecting on my journey with {topic}. The lessons learned were invaluable. {hashtags}'
];

const TOPICS = [
  'JavaScript', 'React Hooks', 'Node.js streams', 'GraphQL APIs',
  'Docker containers', 'TypeScript', 'CI/CD pipelines', 'microservices',
  'serverless architecture', 'web performance', 'accessibility',
  ' Progressive Web Apps', 'testing strategies', 'state management'
];

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(arr) {
  return arr[randomInt(0, arr.length - 1)];
}

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function pickHashtags(count) {
  const shuffled = [...HASHTAG_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function generateComments(count) {
  const comments = [];
  const sentiments = ['positive', 'neutral', 'negative'];
  const weights = [0.55, 0.30, 0.15];

  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let sentiment;
    if (r < weights[0]) sentiment = 'positive';
    else if (r < weights[0] + weights[1]) sentiment = 'neutral';
    else sentiment = 'negative';

    comments.push({
      id: `comment_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 8)}`,
      author: `user_${randomInt(1000, 9999)}`,
      text: randomItem(COMMENT_TEMPLATES[sentiment]),
      timestamp: new Date().toISOString(),
      likes: randomInt(0, sentiment === 'positive' ? 50 : 15)
    });
  }
  return comments;
}

function generateContent(hashtags) {
  const template = randomItem(POST_CONTENT_TEMPLATES);
  const topic = randomItem(TOPICS);
  const time = `${randomInt(1, 24)} months`;
  const hashtagStr = hashtags.map(h => `#${h}`).join(' ');

  return template
    .replace('{topic}', topic)
    .replace('{time}', time)
    .replace('{hashtags}', hashtagStr);
}

// ------------------------------------------------------------------
// Main Generator
// ------------------------------------------------------------------

function generatePost(index) {
  const platform = randomItem(PLATFORMS);
  const mediaType = platform === 'twitter' ? randomItem(['text', 'image']) : randomItem(MEDIA_TYPES);
  const hashtagCount = randomInt(1, 5);
  const hashtags = pickHashtags(hashtagCount);
  const content = generateContent(hashtags);
  const commentCount = randomInt(0, 15);

  // Base multipliers per platform
  const platformMultiplier = {
    instagram: 1.5,
    twitter: 1.0,
    facebook: 1.2,
    linkedin: 0.8
  }[platform];

  // Media type multiplier
  const mediaMultiplier = {
    video: 1.6,
    carousel: 1.4,
    image: 1.2,
    text: 0.7
  }[mediaType];

  const baseEngagement = randomInt(50, 500) * platformMultiplier * mediaMultiplier;
  const likes = Math.floor(baseEngagement);
  const shares = Math.floor(baseEngagement * (randomInt(5, 25) / 100));
  const comments = generateComments(commentCount);
  const reach = Math.floor(likes * randomInt(3, 10));

  // Generate timestamp over the last 90 days
  const now = new Date();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const timestamp = randomDate(ninetyDaysAgo, now);

  return {
    id: `post_${Date.now()}_${index}_${Math.random().toString(36).substring(2, 8)}`,
    platform,
    content,
    author: `creator_${randomInt(100, 999)}`,
    timestamp: timestamp.toISOString(),
    likes,
    shares,
    comments,
    hashtags,
    reach,
    mediaType,
    followersAtPost: randomInt(1000, 50000)
  };
}

function generatePosts(count = 100) {
  if (typeof count !== 'number' || count < 1 || count > 10000) {
    throw new TypeError('Count must be a number between 1 and 10000');
  }

  const posts = [];
  for (let i = 0; i < count; i++) {
    posts.push(generatePost(i));
  }

  // Sort by timestamp descending (newest first)
  posts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  return posts;
}

function generateAndSave(count = 100, outputPath = null) {
  const posts = generatePosts(count);
  const targetPath = outputPath || path.join(__dirname, '..', 'data', 'sample_posts.json');

  // Ensure directory exists
  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(targetPath, JSON.stringify(posts, null, 2), 'utf8');
  return { posts, path: targetPath, count: posts.length };
}

// ------------------------------------------------------------------
// Exports
// ------------------------------------------------------------------

module.exports = {
  generatePosts,
  generatePost,
  generateAndSave,
  generateComments,
  // Constants for testing
  HASHTAG_POOL,
  PLATFORMS,
  COMMENT_TEMPLATES
};
