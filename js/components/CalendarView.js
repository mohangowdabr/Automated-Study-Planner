// ============================================
// CALENDAR VIEW — Monthly Calendar
// ============================================

import { $, $$ } from '../utils/dom.js';
import { store } from '../store.js';
import { MONTHS, DAYS_SHORT, getMonthGrid, toDateStr, todayStr, isSameDay, formatMinutes } from '../utils/date.js';
import { findColorByHex, hexToRgba } from '../utils/colors.js';
import { router } from '../router.js';

export class CalendarView {
  constructor() {
    this.container = null;
    this.currentYear = new Date().getFullYear();
    this.currentMonth = new Date().getMonth();
  }

  render(container) {
    this.container = container;
    this._update();

    store.on('sessions:change', () => this._update());
    store.on('subjects:change', () => this._update());
  }

  _update() {
    if (!this.container) return;

    const dates = getMonthGrid(this.currentYear, this.currentMonth);
    const today = new Date();
    const todayString = todayStr();

    // Group sessions by date
    const sessionsByDate = {};
    store.sessions.forEach(s => {
      if (!sessionsByDate[s.date]) sessionsByDate[s.date] = [];
      sessionsByDate[s.date].push(s);
    });

    this.container.innerHTML = `
      <div class="page-header">
        <h1>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          Calendar
        </h1>
        <div class="page-header-actions">
          <div class="calendar-nav">
            <button class="calendar-nav-btn" id="cal-prev">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <span class="calendar-month-label">${MONTHS[this.currentMonth]} ${this.currentYear}</span>
            <button class="calendar-nav-btn" id="cal-next">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          </div>
          <button class="calendar-today-btn" id="cal-today">Today</button>
        </div>
      </div>

      <div class="calendar-grid">
        ${DAYS_SHORT.map(d => `<div class="calendar-day-header">${d}</div>`).join('')}
        ${dates.map(date => {
          const dateStr = toDateStr(date);
          const isCurrentMonth = date.getMonth() === this.currentMonth;
          const isToday = isSameDay(date, today);
          const sessions = sessionsByDate[dateStr] || [];
          const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);

          // Get unique subjects for coloring
          const subjectSessions = {};
          sessions.forEach(s => {
            const subject = store.getSubject(s.subjectId);
            if (subject && !subjectSessions[s.subjectId]) {
              subjectSessions[s.subjectId] = { subject, count: 0, minutes: 0 };
            }
            if (subjectSessions[s.subjectId]) {
              subjectSessions[s.subjectId].count++;
              subjectSessions[s.subjectId].minutes += s.durationMinutes;
            }
          });

          const events = Object.values(subjectSessions).slice(0, 3);
          const moreCount = Math.max(0, Object.keys(subjectSessions).length - 3);

          // Study load intensity for the bottom bar
          const maxMinutes = store.settings.dailyStudyHours * 60;
          const loadPercent = Math.min((totalMinutes / maxMinutes) * 100, 100);
          const loadColor = loadPercent > 80 ? 'var(--accent-rose)' :
            loadPercent > 50 ? 'var(--accent-amber)' :
            loadPercent > 0 ? 'var(--accent-emerald)' : 'transparent';

          return `
            <div class="calendar-day ${isCurrentMonth ? '' : 'other-month'} ${isToday ? 'today' : ''}"
              data-date="${dateStr}">
              <div class="calendar-day-number ${isToday ? '' : ''}">${isToday ? `<span style="background: var(--accent-indigo); color: white; border-radius: 50%; width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px;">${date.getDate()}</span>` : date.getDate()}</div>
              <div class="calendar-day-events">
                ${events.map(({ subject, minutes }) => `
                  <div class="calendar-event" style="background: ${hexToRgba(subject.color, 0.2)}; color: ${subject.color};">
                    ${subject.name} · ${formatMinutes(minutes)}
                  </div>
                `).join('')}
                ${moreCount > 0 ? `<div class="calendar-day-more">+${moreCount} more</div>` : ''}
              </div>
              ${totalMinutes > 0 ? `<div class="day-load-bar" style="background: ${loadColor}; opacity: 0.6;"></div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const prevBtn = $('#cal-prev', this.container);
    const nextBtn = $('#cal-next', this.container);
    const todayBtn = $('#cal-today', this.container);

    if (prevBtn) prevBtn.addEventListener('click', () => {
      this.currentMonth--;
      if (this.currentMonth < 0) {
        this.currentMonth = 11;
        this.currentYear--;
      }
      this._update();
    });

    if (nextBtn) nextBtn.addEventListener('click', () => {
      this.currentMonth++;
      if (this.currentMonth > 11) {
        this.currentMonth = 0;
        this.currentYear++;
      }
      this._update();
    });

    if (todayBtn) todayBtn.addEventListener('click', () => {
      this.currentYear = new Date().getFullYear();
      this.currentMonth = new Date().getMonth();
      this._update();
    });

    // Click on a day to see schedule
    $$('.calendar-day', this.container).forEach(day => {
      day.addEventListener('click', () => {
        // Navigate to schedule view for that date
        const app = window.__studyApp;
        if (app && app.scheduleView) {
          app.scheduleView.selectedDate = day.dataset.date;
        }
        router.navigate('schedule');
      });
    });
  }
}
