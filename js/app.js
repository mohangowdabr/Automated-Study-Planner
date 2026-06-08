// ============================================
// APP.JS — Boot, Router Wiring, Global Events
// ============================================

import { $, $$ } from './utils/dom.js';
import { store } from './store.js';
import { router } from './router.js';
import { regenerateAndSave } from './services/scheduler.js';

// Components
import { Sidebar } from './components/Sidebar.js';
import { DashboardView } from './components/DashboardView.js';
import { ScheduleView } from './components/ScheduleView.js';
import { CalendarView } from './components/CalendarView.js';
import { PomodoroTimer } from './components/PomodoroTimer.js';
import { SubjectForm } from './components/SubjectForm.js';
import { TopicCard } from './components/TopicCard.js';
import { findColorByHex } from './utils/colors.js';

class App {
  constructor() {
    this.sidebar = new Sidebar();
    this.dashboardView = new DashboardView();
    this.scheduleView = new ScheduleView();
    this.calendarView = new CalendarView();
    this.pomodoroTimer = new PomodoroTimer();
    this.subjectForm = new SubjectForm();
    this.topicCard = new TopicCard();

    this.pomodoroTimer.setSidebar(this.sidebar);

    // Expose for cross-component access
    window.__studyApp = this;
  }

  init() {
    // Render sidebar
    this.sidebar.render();

    // Register routes
    router.register('dashboard', () => this._showView('dashboard'));
    router.register('schedule', () => this._showView('schedule'));
    router.register('subjects', () => this._showView('subjects'));
    router.register('calendar', () => this._showView('calendar'));
    router.register('timer', () => this._showView('timer'));

    // Initialize router
    router.init();

    // Generate schedule if topics exist but no sessions
    if (store.topics.length > 0 && store.sessions.length === 0) {
      regenerateAndSave();
    }

    console.log('📚 StudyFlow initialized');
  }

  _showView(viewId) {
    // Hide all views
    $$('.view').forEach(v => v.classList.remove('active'));

    // Show target view
    const view = $(`#view-${viewId}`);
    if (view) {
      view.classList.add('active');
    }

    // Render view content
    switch (viewId) {
      case 'dashboard':
        this.dashboardView.render($('#view-dashboard'));
        break;
      case 'schedule':
        this.scheduleView.render($('#view-schedule'));
        break;
      case 'subjects':
        this._renderSubjectsView();
        break;
      case 'calendar':
        this.calendarView.render($('#view-calendar'));
        break;
      case 'timer':
        this.pomodoroTimer.render($('#view-timer'));
        break;
    }
  }

  _renderSubjectsView() {
    const container = $('#view-subjects');
    const subjects = store.subjects;

    container.innerHTML = `
      <div class="page-header">
        <h1>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/></svg>
          Subjects
        </h1>
        <div class="page-header-actions">
          <button class="btn btn-primary" id="add-subject-btn">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
            Add Subject
          </button>
        </div>
      </div>

      <div id="subjects-list" class="stagger-children" style="display: flex; flex-direction: column; gap: 20px;">
        ${subjects.length === 0 ? `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity: 0.3;">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
            </svg>
            <h3>No subjects yet</h3>
            <p>Add your first subject to get started with your study plan.</p>
            <button class="btn btn-primary" id="empty-add-subject-btn">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
              Add Your First Subject
            </button>
          </div>
        ` : subjects.map(subject => {
          const topics = store.getTopicsForSubject(subject.id);
          const completedTopics = topics.filter(t => t.status === 'completed').length;
          const totalHours = topics.reduce((sum, t) => sum + t.estimatedHours, 0);
          const completedHours = topics.reduce((sum, t) => sum + Math.min(t.completedHours, t.estimatedHours), 0);
          const progress = totalHours > 0 ? Math.round((completedHours / totalHours) * 100) : 0;
          const color = findColorByHex(subject.color);

          return `
            <div class="card" style="border-left: 4px solid ${subject.color};">
              <div class="card-header">
                <div style="display: flex; align-items: center; gap: 12px;">
                  <div style="width: 40px; height: 40px; border-radius: 10px; background: ${color.bg}; display: flex; align-items: center; justify-content: center;">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="${subject.color}" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                  </div>
                  <div>
                    <h3 class="card-title">${subject.name}</h3>
                    <div style="font-size: var(--font-size-xs); color: var(--text-tertiary); margin-top: 2px;">
                      ${topics.length} topics · ${completedTopics} completed · Priority: ${subject.priority}/5
                    </div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="font-size: var(--font-size-sm); font-weight: 600; color: ${subject.color};">${progress}%</span>
                  <button class="btn btn-ghost btn-sm" data-action="edit-subject" data-subject-id="${subject.id}" title="Edit Subject">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                </div>
              </div>

              <div class="progress-bar" style="margin-bottom: 16px;">
                <div class="progress-bar-fill" style="width: ${progress}%; background: ${subject.color};"></div>
              </div>

              <div id="topics-${subject.id}" style="margin-bottom: 12px;"></div>

              <button class="btn btn-secondary btn-sm" data-action="add-topic" data-subject-id="${subject.id}" style="width: 100%;">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
                Add Topic
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Bind events
    const addBtn = $('#add-subject-btn', container);
    if (addBtn) addBtn.addEventListener('click', () => this.subjectForm.open());

    const emptyAddBtn = $('#empty-add-subject-btn', container);
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', () => this.subjectForm.open());

    // Edit subject
    $$('[data-action="edit-subject"]', container).forEach(btn => {
      btn.addEventListener('click', () => this.subjectForm.open(btn.dataset.subjectId));
    });

    // Add topic
    $$('[data-action="add-topic"]', container).forEach(btn => {
      btn.addEventListener('click', () => this.topicCard.openAddModal(btn.dataset.subjectId));
    });

    // Render topics for each subject
    subjects.forEach(subject => {
      const topicContainer = $(`#topics-${subject.id}`, container);
      if (topicContainer) {
        this.topicCard.renderTopics(subject.id, topicContainer);
      }
    });

    // Listen for changes to re-render
    const unsubSubjects = store.on('subjects:change', () => this._renderSubjectsView());
    const unsubTopics = store.on('topics:change', () => this._renderSubjectsView());
  }
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
