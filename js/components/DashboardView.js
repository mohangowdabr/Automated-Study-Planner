// ============================================
// DASHBOARD VIEW — Analytics & Progress
// ============================================

import { $, $$ } from '../utils/dom.js';
import { store } from '../store.js';
import { findColorByHex, hexToRgba } from '../utils/colors.js';
import { formatMinutes, todayStr, formatDate, relativeTime } from '../utils/date.js';
import {
  getOverallProgress,
  getSubjectProgress,
  getHoursThisWeek,
  getWeeklyHoursBreakdown,
  getUpcomingDeadlines,
  getTopicCounts,
  getHoursToday,
} from '../services/analytics.js';
import { getReviewsDueToday } from '../services/spacedRepetition.js';
import { router } from '../router.js';

export class DashboardView {
  constructor() {
    this.container = null;
  }

  render(container) {
    this.container = container;
    this._update();

    store.on('subjects:change', () => this._update());
    store.on('topics:change', () => this._update());
    store.on('sessions:change', () => this._update());
    store.on('streaks:change', () => this._update());
  }

  _update() {
    if (!this.container) return;

    const overall = getOverallProgress();
    const subjectProgress = getSubjectProgress();
    const weeklyHours = getHoursThisWeek();
    const weeklyBreakdown = getWeeklyHoursBreakdown();
    const deadlines = getUpcomingDeadlines(5);
    const counts = getTopicCounts();
    const streaks = store.streaks;
    const hoursToday = getHoursToday();
    const reviewsDue = getReviewsDueToday();

    this.container.innerHTML = `
      <div class="page-header">
        <h1>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
          Dashboard
        </h1>
        <p style="font-size: var(--font-size-sm); color: var(--text-tertiary);">Welcome back! Here's your study overview.</p>
      </div>

      <!-- Stat Cards -->
      <div class="stats-row stagger-children">
        <div class="stat-card" style="--stat-accent: var(--accent-indigo);">
          <div class="stat-card-icon" style="background: var(--accent-indigo-glow); color: var(--accent-indigo-light);">📊</div>
          <div class="stat-card-value">${overall}%</div>
          <div class="stat-card-label">Overall Progress</div>
        </div>
        <div class="stat-card" style="--stat-accent: var(--accent-cyan);">
          <div class="stat-card-icon" style="background: var(--info-bg); color: var(--accent-cyan-light);">⏱</div>
          <div class="stat-card-value">${hoursToday.toFixed(1)}h</div>
          <div class="stat-card-label">Studied Today</div>
        </div>
        <div class="stat-card" style="--stat-accent: var(--accent-emerald);">
          <div class="stat-card-icon" style="background: var(--success-bg); color: var(--accent-emerald-light);">📚</div>
          <div class="stat-card-value">${counts.completed}/${counts.total}</div>
          <div class="stat-card-label">Topics Done</div>
        </div>
        <div class="stat-card" style="--stat-accent: var(--accent-amber);">
          <div class="stat-card-icon" style="background: var(--warning-bg); color: var(--accent-amber-light);">🔥</div>
          <div class="stat-card-value">${streaks.current}</div>
          <div class="stat-card-label">Day Streak</div>
        </div>
      </div>

      <!-- Main Grid -->
      <div class="dashboard-grid">

        <!-- Weekly Hours Chart -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">This Week</span>
            <span style="font-size: var(--font-size-sm); color: var(--text-tertiary);">${weeklyHours.toFixed(1)}h total</span>
          </div>
          <div class="chart-container" id="weekly-chart">
            ${this._renderBarChart(weeklyBreakdown)}
          </div>
        </div>

        <!-- Subject Progress -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Subject Progress</span>
            <button class="btn btn-ghost btn-sm" onclick="window.location.hash='subjects'">View All →</button>
          </div>
          <div class="subject-progress-list">
            ${subjectProgress.length === 0
              ? '<p style="color: var(--text-tertiary); text-align: center; padding: 2rem;">No subjects yet</p>'
              : subjectProgress.map(sp => `
                <div class="subject-progress-item">
                  <div class="subject-progress-info">
                    <div class="subject-progress-header">
                      <span class="subject-progress-name">
                        <span class="color-dot" style="background: ${sp.subject.color};"></span>
                        ${sp.subject.name}
                      </span>
                      <span class="subject-progress-percent">${sp.progress}%</span>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-bar-fill" style="width: ${sp.progress}%; background: ${sp.subject.color};"></div>
                    </div>
                    <div style="font-size: var(--font-size-xs); color: var(--text-tertiary);">
                      ${sp.completedTopics}/${sp.topicCount} topics · ${sp.completedHours.toFixed(1)}/${sp.totalHours}h
                    </div>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>

        <!-- Upcoming Deadlines -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Upcoming Deadlines</span>
            <span class="badge badge-warning">${deadlines.length} pending</span>
          </div>
          <div class="deadline-list">
            ${deadlines.length === 0
              ? '<p style="color: var(--text-tertiary); text-align: center; padding: 2rem;">No upcoming deadlines</p>'
              : deadlines.map(d => {
                const urgencyColor = d.daysLeft <= 2 ? 'var(--accent-rose-light)' :
                  d.daysLeft <= 7 ? 'var(--accent-amber-light)' : 'var(--accent-emerald-light)';
                const deadlineDate = new Date(d.topic.deadline + 'T00:00:00');
                const monthShort = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][deadlineDate.getMonth()];
                return `
                  <div class="deadline-item">
                    <div class="deadline-date">
                      <span class="deadline-date-month" style="color: ${d.subject?.color || 'var(--accent-indigo-light)'};">${monthShort}</span>
                      <span class="deadline-date-day">${deadlineDate.getDate()}</span>
                    </div>
                    <div class="deadline-info">
                      <div class="deadline-title">${d.topic.title}</div>
                      <div class="deadline-subject">
                        <span class="color-dot" style="background: ${d.subject?.color || '#6366f1'}; display: inline-block; vertical-align: middle; margin-right: 4px;"></span>
                        ${d.subject?.name || 'Unknown'}
                      </div>
                    </div>
                    <span class="deadline-days-left" style="color: ${urgencyColor};">
                      ${d.daysLeft === 0 ? 'Today!' : d.daysLeft === 1 ? 'Tomorrow' : `${d.daysLeft}d left`}
                    </span>
                  </div>
                `;
              }).join('')}
          </div>
        </div>

        <!-- Reviews Due -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Reviews Due</span>
            <span class="badge badge-info">${reviewsDue.length} due</span>
          </div>
          <div class="review-list">
            ${reviewsDue.length === 0
              ? '<p style="color: var(--text-tertiary); text-align: center; padding: 2rem;">No reviews due today 🎉</p>'
              : reviewsDue.map(topic => {
                const subject = store.getSubject(topic.subjectId);
                return `
                  <div class="review-item">
                    <div class="review-item-icon">🔄</div>
                    <div class="review-item-info">
                      <div class="review-item-title">${topic.title}</div>
                      <div class="review-item-detail">
                        ${subject ? subject.name : ''} · Review #${topic.reviewCount + 1}
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
          </div>
        </div>

      </div>
    `;
  }

  _renderBarChart(data) {
    const maxHours = Math.max(...data.map(d => Math.max(d.hours, d.target)), 1);
    const today = new Date();
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const todayIndex = (today.getDay() + 6) % 7; // Mon=0

    return `
      <div style="display: flex; align-items: flex-end; justify-content: space-between; height: 160px; padding-top: 8px; gap: 8px;">
        ${data.map((d, i) => {
          const barHeight = maxHours > 0 ? (d.hours / maxHours) * 120 : 0;
          const targetHeight = maxHours > 0 ? (d.target / maxHours) * 120 : 0;
          const isToday = i === todayIndex;

          return `
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px;">
              <span style="font-size: 11px; color: var(--text-tertiary); font-weight: 500;">${d.hours > 0 ? d.hours + 'h' : ''}</span>
              <div style="width: 100%; max-width: 36px; position: relative; height: 120px; display: flex; align-items: flex-end;">
                <div style="position: absolute; bottom: ${targetHeight}px; left: -2px; right: -2px; height: 2px; background: var(--border-medium); border-radius: 1px; opacity: 0.5;"></div>
                <div style="width: 100%; height: ${barHeight}px; min-height: ${d.hours > 0 ? 4 : 0}px;
                  background: ${isToday ? 'linear-gradient(180deg, var(--accent-indigo-light), var(--accent-indigo))' : 'linear-gradient(180deg, var(--accent-indigo-glow), rgba(99,102,241,0.4))'};
                  border-radius: 6px 6px 2px 2px; transition: height 0.5s ease;"></div>
              </div>
              <span style="font-size: 11px; color: ${isToday ? 'var(--accent-indigo-light)' : 'var(--text-tertiary)'}; font-weight: ${isToday ? '600' : '500'};">${d.day}</span>
            </div>
          `;
        }).join('')}
      </div>
      <div class="chart-legend">
        <div class="chart-legend-item">
          <div class="chart-legend-dot" style="background: var(--accent-indigo);"></div>
          <span>Hours Studied</span>
        </div>
        <div class="chart-legend-item">
          <div class="chart-legend-dot" style="background: var(--border-medium);"></div>
          <span>Daily Target</span>
        </div>
      </div>
    `;
  }
}
