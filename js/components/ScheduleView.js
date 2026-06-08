// ============================================
// SCHEDULE VIEW — Daily Schedule Timeline
// ============================================

import { $, $$ } from '../utils/dom.js';
import { store } from '../store.js';
import { findColorByHex } from '../utils/colors.js';
import { todayStr, formatDateLong, formatMinutes, toDateStr, addDays, parseDate, relativeTime } from '../utils/date.js';
import { regenerateAndSave } from '../services/scheduler.js';
import { showToast } from '../services/notifications.js';

export class ScheduleView {
  constructor() {
    this.container = null;
    this.selectedDate = todayStr();
  }

  render(container) {
    this.container = container;
    this._update();

    store.on('sessions:change', () => this._update());
    store.on('topics:change', () => this._update());
    store.on('subjects:change', () => this._update());
  }

  _update() {
    if (!this.container) return;

    const sessions = store.getSessionsForDate(this.selectedDate);
    const isToday = this.selectedDate === todayStr();
    const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const completedMinutes = sessions.filter(s => s.completed).reduce((sum, s) => sum + s.durationMinutes, 0);

    this.container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 2v4M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>
            Schedule
          </h1>
          <p style="margin-top: 4px;">${formatDateLong(parseDate(this.selectedDate))}</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-secondary btn-sm" id="schedule-prev">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button class="btn btn-secondary btn-sm" id="schedule-today" ${isToday ? 'disabled' : ''}>Today</button>
          <button class="btn btn-secondary btn-sm" id="schedule-next">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
          </button>
          <button class="btn btn-primary btn-sm" id="schedule-regenerate">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6M23 20v-6h-6"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/></svg>
            Regenerate
          </button>
        </div>
      </div>

      <!-- Summary Bar -->
      <div class="stats-row" style="margin-bottom: 24px;">
        <div class="stat-card" style="--stat-accent: var(--accent-indigo);">
          <div class="stat-card-value">${sessions.length}</div>
          <div class="stat-card-label">Sessions</div>
        </div>
        <div class="stat-card" style="--stat-accent: var(--accent-cyan);">
          <div class="stat-card-value">${formatMinutes(totalMinutes)}</div>
          <div class="stat-card-label">Total Study</div>
        </div>
        <div class="stat-card" style="--stat-accent: var(--accent-emerald);">
          <div class="stat-card-value">${formatMinutes(completedMinutes)}</div>
          <div class="stat-card-label">Completed</div>
        </div>
        <div class="stat-card" style="--stat-accent: var(--accent-amber);">
          <div class="stat-card-value">${totalMinutes > 0 ? Math.round((completedMinutes / totalMinutes) * 100) : 0}%</div>
          <div class="stat-card-label">Progress</div>
        </div>
      </div>

      <!-- Session List -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Study Sessions</span>
          <span style="font-size: var(--font-size-sm); color: var(--text-tertiary);">${isToday ? 'Today' : relativeTime(this.selectedDate)}</span>
        </div>
        <div id="schedule-sessions" class="stagger-children" style="display: flex; flex-direction: column; gap: 8px;">
          ${sessions.length === 0 ? this._renderEmpty() : sessions.map(s => this._renderSession(s)).join('')}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderSession(session) {
    const topic = store.getTopic(session.topicId);
    const subject = store.getSubject(session.subjectId);
    const color = subject ? subject.color : '#6366f1';
    const topicTitle = topic ? topic.title : 'Unknown Topic';
    const subjectName = subject ? subject.name : 'Unknown';
    const startHour = Math.floor(session.startHour);
    const startMin = Math.round((session.startHour % 1) * 60);
    const timeStr = `${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}`;

    return `
      <div class="today-plan-item ${session.completed ? 'completed' : ''}"
        style="border-left: 3px solid ${color};" data-session-id="${session.id}">
        <div class="today-plan-check ${session.completed ? '' : ''}"
          data-action="complete-session" data-session-id="${session.id}"
          style="${session.completed ? `background: var(--accent-emerald); border-color: var(--accent-emerald);` : ''}">
          ${session.completed ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="white" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>' : ''}
        </div>
        <div style="flex: 1; min-width: 0;">
          <div class="today-plan-title">${topicTitle}</div>
          <div style="font-size: var(--font-size-xs); color: var(--text-tertiary); display: flex; gap: 12px; margin-top: 2px;">
            <span style="color: ${color};">${subjectName}</span>
            <span>🕐 ${timeStr}</span>
            <span>${session.type === 'review' ? '🔄 Review' : '📖 Study'}</span>
          </div>
        </div>
        <span class="today-plan-duration">${formatMinutes(session.durationMinutes)}</span>
      </div>
    `;
  }

  _renderEmpty() {
    return `
      <div class="empty-state" style="padding: 3rem 2rem;">
        <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity: 0.3; margin-bottom: 16px;">
          <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
        </svg>
        <h3>No sessions scheduled</h3>
        <p>Add subjects and topics, then the scheduler will generate your study plan automatically.</p>
      </div>
    `;
  }

  _bindEvents() {
    // Date navigation
    const prevBtn = $('#schedule-prev', this.container);
    const nextBtn = $('#schedule-next', this.container);
    const todayBtn = $('#schedule-today', this.container);
    const regenBtn = $('#schedule-regenerate', this.container);

    if (prevBtn) prevBtn.addEventListener('click', () => {
      this.selectedDate = toDateStr(addDays(parseDate(this.selectedDate), -1));
      this._update();
    });

    if (nextBtn) nextBtn.addEventListener('click', () => {
      this.selectedDate = toDateStr(addDays(parseDate(this.selectedDate), 1));
      this._update();
    });

    if (todayBtn) todayBtn.addEventListener('click', () => {
      this.selectedDate = todayStr();
      this._update();
    });

    if (regenBtn) regenBtn.addEventListener('click', () => {
      regenerateAndSave();
      showToast('Schedule regenerated! 📅', 'success');
      this._update();
    });

    // Complete session
    $$('[data-action="complete-session"]', this.container).forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sessionId = btn.dataset.sessionId;
        store.completeSession(sessionId);
        showToast('Session completed! 🎉', 'success');
      });
    });
  }
}
