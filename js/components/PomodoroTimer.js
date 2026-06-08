// ============================================
// POMODORO TIMER COMPONENT
// ============================================

import { $, $$ } from '../utils/dom.js';
import { store } from '../store.js';
import { formatTimerSeconds } from '../utils/date.js';
import { showToast, sendBrowserNotification, playNotificationSound, requestNotificationPermission } from '../services/notifications.js';

export class PomodoroTimer {
  constructor() {
    this.container = null;
    this.isRunning = false;
    this.isPaused = false;
    this.phase = 'focus'; // 'focus' | 'break' | 'longBreak'
    this.secondsLeft = 0;
    this.totalSeconds = 0;
    this.sessionsCompleted = 0;
    this.intervalId = null;
    this.sidebar = null;

    // Load settings
    const s = store.settings;
    this.focusMinutes = s.pomodoroFocus;
    this.breakMinutes = s.pomodoroBreak;
    this.longBreakMinutes = s.pomodoroLongBreak;
    this.sessionsBeforeLong = s.pomodoroSessionsBeforeLong;

    this.secondsLeft = this.focusMinutes * 60;
    this.totalSeconds = this.secondsLeft;
  }

  setSidebar(sidebar) {
    this.sidebar = sidebar;
  }

  render(container) {
    this.container = container;
    this._update();
    requestNotificationPermission();
  }

  _update() {
    if (!this.container) return;

    const circumference = 2 * Math.PI * 120;
    const progress = this.totalSeconds > 0 ? (1 - this.secondsLeft / this.totalSeconds) : 0;
    const dashOffset = circumference * (1 - progress);

    this.container.innerHTML = `
      <div class="page-header">
        <h1>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3L2 6M22 6l-3-3M12 2v3"/></svg>
          Pomodoro Timer
        </h1>
      </div>

      <div class="timer-view">
        <!-- Timer Ring -->
        <div class="timer-ring-wrapper">
          <svg class="timer-ring-svg" viewBox="0 0 280 280">
            <defs>
              <linearGradient id="timerGradientFocus" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6366f1"/>
                <stop offset="100%" stop-color="#8b5cf6"/>
              </linearGradient>
              <linearGradient id="timerGradientBreak" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#10b981"/>
                <stop offset="100%" stop-color="#06b6d4"/>
              </linearGradient>
            </defs>
            <circle class="timer-ring-track" cx="140" cy="140" r="120"/>
            <circle class="timer-ring-progress ${this.phase === 'focus' ? 'focus' : 'break'}"
              cx="140" cy="140" r="120"
              stroke-dasharray="${circumference}"
              stroke-dashoffset="${dashOffset}"
            />
          </svg>
          <div class="timer-center">
            <div class="timer-time" id="timer-display">${formatTimerSeconds(this.secondsLeft)}</div>
            <div class="timer-phase ${this.phase === 'focus' ? 'focus' : 'break'}">
              ${this.phase === 'focus' ? '🎯 Focus' : this.phase === 'break' ? '☕ Break' : '🌟 Long Break'}
            </div>
          </div>
        </div>

        <!-- Session Dots -->
        <div class="timer-sessions">
          ${Array.from({ length: this.sessionsBeforeLong }, (_, i) => `
            <div class="timer-session-dot ${i < this.sessionsCompleted ? 'completed' : ''} ${i === this.sessionsCompleted && this.isRunning ? 'current' : ''}"></div>
          `).join('')}
        </div>

        <!-- Controls -->
        <div class="timer-controls">
          <button class="timer-btn-secondary" id="timer-reset" title="Reset">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
          </button>

          <button class="timer-btn-main" id="timer-toggle">
            ${this.isRunning
              ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
              : '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>'
            }
          </button>

          <button class="timer-btn-secondary" id="timer-skip" title="Skip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 4 15 12 5 20 5 4" fill="currentColor" opacity="0.3"/><line x1="19" y1="5" x2="19" y2="19"/></svg>
          </button>
        </div>

        <!-- Settings -->
        <div class="timer-settings">
          <div class="timer-setting">
            <span class="timer-setting-label">Focus</span>
            <div class="timer-setting-value">
              <button class="timer-setting-btn" data-setting="focus" data-dir="-1">−</button>
              <span class="timer-setting-num" id="focus-min">${this.focusMinutes}</span>
              <button class="timer-setting-btn" data-setting="focus" data-dir="1">+</button>
            </div>
          </div>
          <div class="timer-setting">
            <span class="timer-setting-label">Break</span>
            <div class="timer-setting-value">
              <button class="timer-setting-btn" data-setting="break" data-dir="-1">−</button>
              <span class="timer-setting-num" id="break-min">${this.breakMinutes}</span>
              <button class="timer-setting-btn" data-setting="break" data-dir="1">+</button>
            </div>
          </div>
          <div class="timer-setting">
            <span class="timer-setting-label">Long Break</span>
            <div class="timer-setting-value">
              <button class="timer-setting-btn" data-setting="longBreak" data-dir="-1">−</button>
              <span class="timer-setting-num" id="longbreak-min">${this.longBreakMinutes}</span>
              <button class="timer-setting-btn" data-setting="longBreak" data-dir="1">+</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    // Toggle play/pause
    $('#timer-toggle', this.container).addEventListener('click', () => {
      if (this.isRunning) {
        this._pause();
      } else {
        this._start();
      }
    });

    // Reset
    $('#timer-reset', this.container).addEventListener('click', () => {
      this._reset();
    });

    // Skip
    $('#timer-skip', this.container).addEventListener('click', () => {
      this._skip();
    });

    // Settings adjustments
    $$('.timer-setting-btn', this.container).forEach(btn => {
      btn.addEventListener('click', () => {
        const setting = btn.dataset.setting;
        const dir = parseInt(btn.dataset.dir);

        if (setting === 'focus') {
          this.focusMinutes = Math.max(5, Math.min(60, this.focusMinutes + dir * 5));
        } else if (setting === 'break') {
          this.breakMinutes = Math.max(1, Math.min(30, this.breakMinutes + dir));
        } else if (setting === 'longBreak') {
          this.longBreakMinutes = Math.max(5, Math.min(30, this.longBreakMinutes + dir * 5));
        }

        // Save settings
        store.updateSettings({
          pomodoroFocus: this.focusMinutes,
          pomodoroBreak: this.breakMinutes,
          pomodoroLongBreak: this.longBreakMinutes,
        });

        // Reset timer if not running
        if (!this.isRunning) {
          this._setPhaseTime();
        }

        this._update();
      });
    });
  }

  _start() {
    this.isRunning = true;
    this.isPaused = false;

    this.intervalId = setInterval(() => {
      this.secondsLeft--;

      // Update display without full re-render
      const display = $('#timer-display');
      if (display) {
        display.textContent = formatTimerSeconds(this.secondsLeft);
      }

      // Update SVG ring
      const progress = this.totalSeconds > 0 ? (1 - this.secondsLeft / this.totalSeconds) : 0;
      const circumference = 2 * Math.PI * 120;
      const ring = this.container?.querySelector('.timer-ring-progress');
      if (ring) {
        ring.setAttribute('stroke-dashoffset', circumference * (1 - progress));
      }

      // Update sidebar
      if (this.sidebar) {
        this.sidebar.updateTimerDisplay(formatTimerSeconds(this.secondsLeft), true);
      }

      if (this.secondsLeft <= 0) {
        this._onPhaseComplete();
      }
    }, 1000);

    this._update();
  }

  _pause() {
    this.isRunning = false;
    this.isPaused = true;
    clearInterval(this.intervalId);

    if (this.sidebar) {
      this.sidebar.updateTimerDisplay(formatTimerSeconds(this.secondsLeft), false);
    }

    this._update();
  }

  _reset() {
    this.isRunning = false;
    this.isPaused = false;
    clearInterval(this.intervalId);
    this._setPhaseTime();

    if (this.sidebar) {
      this.sidebar.updateTimerDisplay(formatTimerSeconds(this.secondsLeft), false);
    }

    this._update();
  }

  _skip() {
    clearInterval(this.intervalId);
    this.isRunning = false;
    this._onPhaseComplete();
  }

  _onPhaseComplete() {
    clearInterval(this.intervalId);
    this.isRunning = false;

    // Notification
    playNotificationSound();

    if (this.phase === 'focus') {
      this.sessionsCompleted++;
      showToast(`Focus session #${this.sessionsCompleted} complete! Time for a break. 🎉`, 'success');
      sendBrowserNotification('Pomodoro', 'Focus session complete! Take a break.');

      // Log completed session to store
      const today = new Date().toISOString().split('T')[0];
      const topics = store.topics.filter(t => t.status !== 'completed');
      if (topics.length > 0) {
        store.completeSession(store.addSession({
          topicId: topics[0].id,
          subjectId: topics[0].subjectId,
          date: today,
          durationMinutes: this.focusMinutes,
          type: 'study',
          startHour: new Date().getHours(),
        }).id);
      }

      // Switch to break
      if (this.sessionsCompleted % this.sessionsBeforeLong === 0) {
        this.phase = 'longBreak';
      } else {
        this.phase = 'break';
      }
    } else {
      showToast('Break over! Ready for another focus session? 🎯', 'info');
      sendBrowserNotification('Pomodoro', 'Break is over! Time to focus.');
      this.phase = 'focus';
    }

    this._setPhaseTime();
    this._update();
  }

  _setPhaseTime() {
    switch (this.phase) {
      case 'focus':
        this.secondsLeft = this.focusMinutes * 60;
        break;
      case 'break':
        this.secondsLeft = this.breakMinutes * 60;
        break;
      case 'longBreak':
        this.secondsLeft = this.longBreakMinutes * 60;
        break;
    }
    this.totalSeconds = this.secondsLeft;
  }
}
