/**
 * dashboard.js — Dashboard Client Logic
 *
 * Fetches analytics data from the API and renders interactive
 * charts, tables, and visualizations using vanilla JavaScript and SVG.
 */

'use strict';

// ------------------------------------------------------------------
// Color Palette
// ------------------------------------------------------------------

const COLORS = {
  primary: '#38bdf8',
  primaryDark: '#0ea5e9',
  success: '#4ade80',
  warning: '#fbbf24',
  danger: '#f87171',
  info: '#a78bfa',
  text: '#f1f5f9',
  muted: '#94a3b8',
  chart: ['#38bdf8', '#4ade80', '#fbbf24', '#f87171', '#a78bfa', '#fb923c', '#2dd4bf', '#e879f9']
};

// ------------------------------------------------------------------
// Tab Navigation
// ------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  loadAllData();
});

function setupTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;

      buttons.forEach(b => b.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(`tab-${tabId}`).classList.add('active');
    });
  });
}

// ------------------------------------------------------------------
// Data Loading
// ------------------------------------------------------------------

async function loadAllData() {
  try {
    // Load all API endpoints in parallel
    const [engagementData, hashtagData, timingData, sentimentData, competitorData] = await Promise.all([
      fetchJSON('/api/engagement'),
      fetchJSON('/api/hashtags'),
      fetchJSON('/api/timing'),
      fetchJSON('/api/sentiment'),
      fetchJSON('/api/competitors')
    ]);

    renderOverview(engagementData);
    renderEngagement(engagementData);
    renderHashtags(hashtagData);
    renderTiming(timingData);
    renderSentiment(sentimentData);
    renderCompetitors(competitorData);
  } catch (err) {
    console.error('Error loading data:', err);
    showError('Failed to load analytics data. Please ensure the server is running.');
  }
}

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
}

function showError(message) {
  document.querySelectorAll('.chart-container').forEach(el => {
    el.innerHTML = `<div class="error-state">${message}</div>`;
  });
}

// ------------------------------------------------------------------
// Overview Section
// ------------------------------------------------------------------

function renderOverview(data) {
  const container = document.getElementById('overview-cards');
  if (!container || !data.aggregate) return;

  const agg = data.aggregate;
  const totalInteractions = agg.totalLikes + agg.totalShares + agg.totalComments;
  const bestPost = data.topPosts && data.topPosts[0];

  container.innerHTML = `
    <div class="card">
      <div class="card-label">Total Posts</div>
      <div class="card-value primary">${agg.postCount.toLocaleString()}</div>
    </div>
    <div class="card">
      <div class="card-label">Avg Engagement Rate</div>
      <div class="card-value positive">${agg.meanRate}%</div>
    </div>
    <div class="card">
      <div class="card-label">Total Reach</div>
      <div class="card-value">${agg.totalReach.toLocaleString()}</div>
    </div>
    <div class="card">
      <div class="card-label">Total Interactions</div>
      <div class="card-value primary">${totalInteractions.toLocaleString()}</div>
    </div>
    <div class="card">
      <div class="card-label">Best Post Rate</div>
      <div class="card-value success">${bestPost ? bestPost.rateByReach + '%' : 'N/A'}</div>
    </div>
    <div class="card">
      <div class="card-label">Std Deviation</div>
      <div class="card-value warning">${agg.stdDev}%</div>
    </div>
  `;

  // Engagement bar chart
  renderEngagementBarChart(data);

  // Platform breakdown
  renderPlatformChart(data.byPlatform);

  // Media type breakdown
  renderMediaChart(data.byMediaType);
}

function renderEngagementBarChart(data) {
  const container = document.getElementById('engagement-chart');
  if (!container || !data.topPosts) return;

  const posts = data.topPosts.slice(0, 8);
  const maxVal = Math.max(...posts.map(p => p.rateByReach), 1);

  container.innerHTML = `
    <div class="chart-bar">
      ${posts.map((post, i) => `
        <div class="chart-bar-col">
          <span class="chart-bar-value">${post.rateByReach}%</span>
          <div class="chart-bar-fill" style="height: ${(post.rateByReach / maxVal * 100)}%; background: ${COLORS.chart[i % COLORS.chart.length]}"></div>
          <span class="chart-bar-label">Post ${i + 1}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderPlatformChart(platformData) {
  const container = document.getElementById('platform-chart');
  if (!container || !platformData) return;

  const platforms = Object.entries(platformData).sort((a, b) => b[1].meanRate - a[1].meanRate);
  const maxVal = Math.max(...platforms.map(([, d]) => d.meanRate), 1);

  container.innerHTML = `
    <div class="chart-hbar">
      ${platforms.map(([name, data], i) => `
        <div class="chart-hbar-row">
          <span class="chart-hbar-label">${name}</span>
          <div class="chart-hbar-track">
            <div class="chart-hbar-fill" style="width: ${(data.meanRate / maxVal * 100)}%; background: ${COLORS.chart[i % COLORS.chart.length]}">
              <span>${data.meanRate}%</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderMediaChart(mediaData) {
  const container = document.getElementById('media-chart');
  if (!container || !mediaData) return;

  const mediaTypes = Object.entries(mediaData).sort((a, b) => b[1].meanRate - a[1].meanRate);
  const maxVal = Math.max(...mediaTypes.map(([, d]) => d.meanRate), 1);

  container.innerHTML = `
    <div class="chart-hbar">
      ${mediaTypes.map(([name, data], i) => `
        <div class="chart-hbar-row">
          <span class="chart-hbar-label">${name}</span>
          <div class="chart-hbar-track">
            <div class="chart-hbar-fill" style="width: ${(data.meanRate / maxVal * 100)}%; background: ${COLORS.chart[(i + 3) % COLORS.chart.length]}">
              <span>${data.meanRate}%</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// ------------------------------------------------------------------
// Engagement Section
// ------------------------------------------------------------------

function renderEngagement(data) {
  renderEngagementTrend(data.trend);
  renderTopPostsTable(data.topPosts);
}

function renderEngagementTrend(trend) {
  const container = document.getElementById('engagement-trend-chart');
  if (!container || !trend || trend.length === 0) {
    if (container) container.innerHTML = '<div class="empty-state">No trend data available</div>';
    return;
  }

  const maxVal = Math.max(...trend.map(t => t.meanRate || 0), 1);
  const periods = trend.slice(-12); // Last 12 periods

  container.innerHTML = `
    <div class="chart-bar">
      ${periods.map((t, i) => `
        <div class="chart-bar-col">
          <span class="chart-bar-value">${t.meanRate}%</span>
          <div class="chart-bar-fill" style="height: ${((t.meanRate || 0) / maxVal * 100)}%; background: ${COLORS.primary}"></div>
          <span class="chart-bar-label">${formatPeriod(t.period)}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderTopPostsTable(posts) {
  const container = document.getElementById('top-posts-table');
  if (!container || !posts) return;

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th class="rank">#</th>
          <th>Post ID</th>
          <th class="number">Eng. Rate</th>
          <th class="number">Likes</th>
          <th class="number">Shares</th>
          <th class="number">Comments</th>
          <th class="number">Reach</th>
        </tr>
      </thead>
      <tbody>
        ${posts.slice(0, 10).map((post, i) => `
          <tr>
            <td class="rank">${i + 1}</td>
            <td>${post.postId.substring(0, 20)}...</td>
            <td class="number">${post.rateByReach}%</td>
            <td class="number">${post.likes.toLocaleString()}</td>
            <td class="number">${post.shares.toLocaleString()}</td>
            <td class="number">${post.commentCount}</td>
            <td class="number">${post.reach.toLocaleString()}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ------------------------------------------------------------------
// Hashtags Section
// ------------------------------------------------------------------

function renderHashtags(data) {
  renderTrendingHashtags(data.trending);
  renderBestHashtags(data.bestPerforming);
  renderRecommendedHashtags(data.recommended);
  renderHashtagCombinations(data.topCombinations);
}

function renderTrendingHashtags(hashtags) {
  const container = document.getElementById('trending-hashtags');
  if (!container || !hashtags) return;

  container.innerHTML = `
    <div class="chart-hbar">
      ${hashtags.slice(0, 8).map((h, i) => `
        <div class="chart-hbar-row">
          <span class="chart-hbar-label">#${h.tag}</span>
          <div class="chart-hbar-track">
            <div class="chart-hbar-fill" style="width: ${Math.min(h.count / Math.max(...hashtags.map(t => t.count)) * 100, 100)}%; background: ${COLORS.chart[i % COLORS.chart.length]}">
              <span>${h.count}</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderBestHashtags(hashtags) {
  const container = document.getElementById('best-hashtags');
  if (!container || !hashtags) return;

  container.innerHTML = `
    <div class="chart-hbar">
      ${hashtags.slice(0, 8).map((h, i) => `
        <div class="chart-hbar-row">
          <span class="chart-hbar-label">#${h.tag}</span>
          <div class="chart-hbar-track">
            <div class="chart-hbar-fill" style="width: ${Math.min(h.avgEngagementRate / Math.max(...hashtags.map(t => t.avgEngagementRate)) * 100, 100)}%; background: ${COLORS.success}">
              <span>${h.avgEngagementRate}%</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderRecommendedHashtags(hashtags) {
  const container = document.getElementById('recommended-hashtags');
  if (!container || !hashtags) return;

  container.innerHTML = `
    <div class="tag-cloud">
      ${hashtags.slice(0, 15).map(h => `
        <span class="tag-item">#${h.tag}<span class="tag-count">${h.score}</span></span>
      `).join('')}
    </div>
  `;
}

function renderHashtagCombinations(combinations) {
  const container = document.getElementById('hashtag-combinations');
  if (!container || !combinations) return;

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th class="rank">#</th>
          <th>Combination</th>
          <th class="number">Avg Engagement</th>
          <th class="number">Posts</th>
          <th class="number">Co-occurrence</th>
        </tr>
      </thead>
      <tbody>
        ${combinations.slice(0, 10).map((c, i) => `
          <tr>
            <td class="rank">${i + 1}</td>
            <td>${c.tags.map(t => '#' + t).join(' + ')}</td>
            <td class="number">${c.avgEngagementRate}%</td>
            <td class="number">${c.uniquePosts}</td>
            <td class="number">${(c.cooccurrence * 100).toFixed(1)}%</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ------------------------------------------------------------------
// Timing Section
// ------------------------------------------------------------------

function renderTiming(data) {
  renderHeatmap(data.heatmap);
  renderBestDays(data.bestDays);
  renderBestHours(data.bestHours);
  renderTimingInsights(data.insights);
}

function renderHeatmap(heatmap) {
  const container = document.getElementById('timing-heatmap');
  if (!container || !heatmap) return;

  // Find max for normalization
  let maxEngagement = 0;
  for (const day of heatmap) {
    for (const h of day.hours) {
      if (h.avgEngagement > maxEngagement) maxEngagement = h.avgEngagement;
    }
  }

  const hourLabels = Array.from({ length: 24 }, (_, i) => {
    const display = i % 12 || 12;
    return i < 12 ? `${display}am` : `${display}pm`;
  });

  container.innerHTML = `
    <div class="heatmap" style="grid-template-columns: 80px repeat(24, 1fr);">
      <div style="grid-column: 2 / -1; display: grid; grid-template-columns: repeat(24, 1fr); gap: 2px; margin-bottom: 4px;">
        ${hourLabels.map(h => `<div class="heatmap-header-cell">${h}</div>`).join('')}
      </div>
      ${heatmap.map(day => `
        <div class="heatmap-row" style="grid-template-columns: 80px repeat(24, 1fr);">
          <div class="heatmap-label">${day.day.substring(0, 3)}</div>
          ${day.hours.map(h => {
            const intensity = maxEngagement > 0 ? h.avgEngagement / maxEngagement : 0;
            const hue = 200 + (intensity * 40); // Blue to cyan
            const saturation = 60 + (intensity * 40);
            const lightness = 20 + (intensity * 50);
            return `<div class="heatmap-cell" style="background: hsl(${hue}, ${saturation}%, ${lightness}%)" data-value="${h.avgEngagement}% (${h.postCount} posts)"></div>`;
          }).join('')}
        </div>
      `).join('')}
    </div>
  `;
}

function renderBestDays(days) {
  const container = document.getElementById('best-days');
  if (!container || !days) return;

  const maxVal = Math.max(...days.map(d => d.avgEngagement), 1);

  container.innerHTML = `
    <div class="chart-hbar">
      ${days.map((d, i) => `
        <div class="chart-hbar-row">
          <span class="chart-hbar-label">${d.day}</span>
          <div class="chart-hbar-track">
            <div class="chart-hbar-fill" style="width: ${(d.avgEngagement / maxVal * 100)}%; background: ${COLORS.chart[i % COLORS.chart.length]}">
              <span>${d.avgEngagement}%</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderBestHours(hours) {
  const container = document.getElementById('best-hours');
  if (!container || !hours) return;

  const topHours = hours.slice(0, 8);
  const maxVal = Math.max(...topHours.map(h => h.avgEngagement), 1);

  container.innerHTML = `
    <div class="chart-hbar">
      ${topHours.map((h, i) => `
        <div class="chart-hbar-row">
          <span class="chart-hbar-label">${h.displayHour}</span>
          <div class="chart-hbar-track">
            <div class="chart-hbar-fill" style="width: ${(h.avgEngagement / maxVal * 100)}%; background: ${COLORS.chart[(i + 2) % COLORS.chart.length]}">
              <span>${h.avgEngagement}%</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderTimingInsights(insights) {
  const container = document.getElementById('timing-insights');
  if (!container || !insights) return;

  container.innerHTML = insights.map(i => `<div class="insight-item">${i}</div>`).join('');
}

// ------------------------------------------------------------------
// Sentiment Section
// ------------------------------------------------------------------

function renderSentiment(data) {
  renderSentimentDistribution(data.distribution);
  renderSentimentTrend(data.trend);
  renderTopComments(data.topPositive, 'top-positive', 'positive');
  renderTopComments(data.topNegative, 'top-negative', 'negative');
}

function renderSentimentDistribution(distribution) {
  const container = document.getElementById('sentiment-distribution');
  if (!container || !distribution) return;

  const total = distribution.positive + distribution.neutral + distribution.negative;
  if (total === 0) {
    container.innerHTML = '<div class="empty-state">No sentiment data</div>';
    return;
  }

  const slices = [
    { label: 'Positive', value: distribution.positive, color: COLORS.success },
    { label: 'Neutral', value: distribution.neutral, color: COLORS.warning },
    { label: 'Negative', value: distribution.negative, color: COLORS.danger }
  ];

  // SVG Pie Chart
  let cumulativeAngle = 0;
  const cx = 75, cy = 75, radius = 60;

  const paths = slices.map(slice => {
    const angle = (slice.value / total) * 360;
    const startAngle = cumulativeAngle;
    cumulativeAngle += angle;
    const endAngle = cumulativeAngle;

    const x1 = cx + radius * Math.cos((startAngle - 90) * Math.PI / 180);
    const y1 = cy + radius * Math.sin((startAngle - 90) * Math.PI / 180);
    const x2 = cx + radius * Math.cos((endAngle - 90) * Math.PI / 180);
    const y2 = cy + radius * Math.sin((endAngle - 90) * Math.PI / 180);
    const largeArc = angle > 180 ? 1 : 0;

    return `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z" fill="${slice.color}" stroke="var(--color-surface)" stroke-width="2"/>`;
  }).join('');

  container.innerHTML = `
    <div class="chart-pie">
      <svg class="chart-pie-svg" viewBox="0 0 150 150">
        ${paths}
        <circle cx="${cx}" cy="${cy}" r="30" fill="var(--color-surface)"/>
        <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" fill="var(--color-text)" font-size="12" font-weight="600">
          ${(total * 100).toFixed(0)}%
        </text>
      </svg>
      <div class="chart-pie-legend">
        ${slices.map(s => `
          <div class="chart-pie-legend-item">
            <span class="chart-pie-legend-color" style="background: ${s.color}"></span>
            ${s.label}: ${(s.value * 100).toFixed(1)}%
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderSentimentTrend(trend) {
  const container = document.getElementById('sentiment-trend');
  if (!container || !trend || trend.length === 0) {
    if (container) container.innerHTML = '<div class="empty-state">No trend data</div>';
    return;
  }

  const periods = trend.slice(-10);
  const maxVal = Math.max(...periods.map(t => Math.abs(t.sentimentScore)), 0.1);

  container.innerHTML = `
    <div class="chart-bar">
      ${periods.map((t, i) => {
        const height = Math.abs(t.sentimentScore) / maxVal * 100;
        const color = t.sentimentScore >= 0 ? COLORS.success : COLORS.danger;
        return `
          <div class="chart-bar-col">
            <span class="chart-bar-value">${t.sentimentScore > 0 ? '+' : ''}${t.sentimentScore.toFixed(2)}</span>
            <div class="chart-bar-fill" style="height: ${height}%; background: ${color}"></div>
            <span class="chart-bar-label">${formatPeriod(t.period)}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderTopComments(comments, elementId, sentimentClass) {
  const container = document.getElementById(elementId);
  if (!container || !comments) return;

  container.innerHTML = comments.slice(0, 5).map(c => `
    <div class="comment-item">
      <div class="comment-text">"${c.text}"</div>
      <div class="comment-meta">
        Confidence: <span class="comment-confidence ${sentimentClass}">${(c.confidence * 100).toFixed(1)}%</span>
      </div>
    </div>
  `).join('');
}

// ------------------------------------------------------------------
// Competitors Section
// ------------------------------------------------------------------

function renderCompetitors(data) {
  if (!data.comparison) return;

  renderCompetitorCards(data.comparison);
  renderCompetitorTable(data.comparison);
  renderInsights(data.insights, 'competitor-insights');
  renderInsights(data.recommendations, 'competitor-recommendations');
}

function renderCompetitorCards(comparison) {
  const container = document.getElementById('competitor-cards');
  if (!container) return;

  container.innerHTML = `
    <div class="card">
      <div class="card-label">Your Engagement Rank</div>
      <div class="card-value primary">#${comparison.yourRank.engagement} of ${comparison.totalCompared}</div>
    </div>
    <div class="card">
      <div class="card-label">Your Follower Rank</div>
      <div class="card-value">#${comparison.yourRank.followers} of ${comparison.totalCompared}</div>
    </div>
    <div class="card">
      <div class="card-label">Engagement Percentile</div>
      <div class="card-value ${comparison.percentiles.engagement >= 70 ? 'success' : comparison.percentiles.engagement >= 40 ? 'warning' : 'danger'}">
        ${comparison.percentiles.engagement}th
      </div>
    </div>
    <div class="card">
      <div class="card-label">Competitors Tracked</div>
      <div class="card-value primary">${comparison.totalCompared - 1}</div>
    </div>
  `;
}

function renderCompetitorTable(comparison) {
  const container = document.getElementById('competitor-table');
  if (!container || !comparison.profiles) return;

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th class="rank">#</th>
          <th>Name</th>
          <th class="number">Engagement</th>
          <th class="number">Followers</th>
          <th class="number">Posts/Wk</th>
          <th class="number">Growth</th>
          <th>Focus</th>
        </tr>
      </thead>
      <tbody>
        ${comparison.profiles.sort((a, b) => a.engagementRank - b.engagementRank).map((p, i) => `
          <tr style="${p.id === 'user' ? 'background: rgba(56, 189, 248, 0.08);' : ''}">
            <td class="rank">${p.engagementRank}</td>
            <td>${p.name}${p.id === 'user' ? ' (You)' : ''}</td>
            <td class="number">${p.avgEngagementRate}%</td>
            <td class="number">${p.followers.toLocaleString()}</td>
            <td class="number">${p.postFrequency}</td>
            <td class="number ${p.growthRate >= 0 ? 'positive' : 'danger'}">${p.growthRate >= 0 ? '+' : ''}${p.growthRate}%</td>
            <td>${p.contentFocus || 'N/A'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function renderInsights(items, elementId) {
  const container = document.getElementById(elementId);
  if (!container || !items) return;

  container.innerHTML = items.slice(0, 8).map((item, i) => {
    const typeClass = i === 0 ? 'success' : i < 3 ? '' : 'warning';
    return `<div class="insight-item ${typeClass}">${item}</div>`;
  }).join('');
}

// ------------------------------------------------------------------
// Utilities
// ------------------------------------------------------------------

function formatPeriod(period) {
  if (!period) return '';
  if (period.length === 7) {
    // YYYY-MM
    const [year, month] = period.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[parseInt(month, 10) - 1]} ${year}`;
  }
  // YYYY-MM-DD
  const d = new Date(period);
  if (isNaN(d.getTime())) return period;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
