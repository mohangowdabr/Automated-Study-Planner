// ============================================
// SIDEBAR COMPONENT
// ============================================

import { $, $$ } from '../utils/dom.js';
import { router } from '../router.js';
import { store } from '../store.js';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'schedule', label: 'Schedule', icon: 'schedule' },
  { id: 'subjects', label: 'Subjects', icon: 'subjects' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'timer', label: 'Pomodoro', icon: 'timer' },
];

const ICONS = {
  dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  schedule: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>`,
  subjects: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  timer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3L2 6M22 6l-3-3M12 2v3"/></svg>`,
};

export class Sidebar {
  constructor() {
    this.el = $('#sidebar');
    this.mobileNav = $('#mobile-nav');
    this.timerDisplay = null;
  }

  render() {
    this.el.innerHTML = `
      <div class="sidebar-brand">
        <div class="sidebar-brand-icon">📚</div>
        <div class="sidebar-brand-text">
          <span class="sidebar-brand-name">StudyFlow</span>
          <span class="sidebar-brand-tagline">Smart Study Planner</span>
        </div>
      </div>

      <nav class="sidebar-nav">
        <span class="sidebar-section-label">Menu</span>
        ${NAV_ITEMS.map(item => `
          <div class="nav-item" data-route="${item.id}" id="nav-${item.id}">
            ${ICONS[item.id]}
            <span>${item.label}</span>
            ${item.id === 'subjects' ? `<span class="nav-item-badge" id="subjects-count">${store.subjects.length}</span>` : ''}
          </div>
        `).join('')}
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-timer-mini" data-route="timer" id="sidebar-timer-mini">
          <div class="sidebar-timer-dot inactive" id="sidebar-timer-dot"></div>
          <span class="sidebar-timer-label">Pomodoro</span>
          <span class="sidebar-timer-time" id="sidebar-timer-time">25:00</span>
        </div>
      </div>
    `;

    // Mobile nav
    this.mobileNav.innerHTML = `
      <div class="mobile-nav-items">
        ${NAV_ITEMS.map(item => `
          <div class="mobile-nav-item" data-route="${item.id}">
            ${ICONS[item.id]}
            <span>${item.label}</span>
          </div>
        `).join('')}
      </div>
    `;

    this._bindEvents();
    this._updateActive(router.current || 'dashboard');

    // Listen for route changes
    router.onChange(route => this._updateActive(route));

    // Listen for subject changes
    store.on('subjects:change', () => {
      const badge = $('#subjects-count');
      if (badge) badge.textContent = store.subjects.length;
    });
  }

  _bindEvents() {
    // Desktop nav clicks
    $$('.nav-item', this.el).forEach(item => {
      item.addEventListener('click', () => {
        router.navigate(item.dataset.route);
      });
    });

    // Sidebar timer mini click
    const timerMini = $('#sidebar-timer-mini');
    if (timerMini) {
      timerMini.addEventListener('click', () => router.navigate('timer'));
    }

    // Mobile nav clicks
    $$('.mobile-nav-item', this.mobileNav).forEach(item => {
      item.addEventListener('click', () => {
        router.navigate(item.dataset.route);
      });
    });
  }

  _updateActive(route) {
    // Desktop
    $$('.nav-item', this.el).forEach(item => {
      item.classList.toggle('active', item.dataset.route === route);
    });

    // Mobile
    $$('.mobile-nav-item', this.mobileNav).forEach(item => {
      item.classList.toggle('active', item.dataset.route === route);
    });
  }

  /**
   * Update the mini timer display in the sidebar
   * @param {string} time - formatted time string
   * @param {boolean} isRunning
   */
  updateTimerDisplay(time, isRunning) {
    const timeEl = $('#sidebar-timer-time');
    const dotEl = $('#sidebar-timer-dot');
    if (timeEl) timeEl.textContent = time;
    if (dotEl) {
      dotEl.classList.toggle('inactive', !isRunning);
    }
  }
}
