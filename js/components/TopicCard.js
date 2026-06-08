// ============================================
// TOPIC CARD COMPONENT — Add/Edit Topic Modal
// ============================================

import { $, $$ } from '../utils/dom.js';
import { store } from '../store.js';
import { showToast } from '../services/notifications.js';
import { regenerateAndSave } from '../services/scheduler.js';
import { scheduleFirstReview } from '../services/spacedRepetition.js';
import { findColorByHex } from '../utils/colors.js';
import { formatDate, relativeTime, formatMinutes } from '../utils/date.js';

export class TopicCard {
  constructor() {
    this.backdrop = $('#modal-backdrop');
  }

  /**
   * Render all topics for a subject as cards
   * @param {string} subjectId
   * @param {Element} container
   */
  renderTopics(subjectId, container) {
    const topics = store.getTopicsForSubject(subjectId);
    const subject = store.getSubject(subjectId);
    const color = findColorByHex(subject.color);

    if (topics.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 2rem;">
          <p style="color: var(--text-tertiary); font-size: var(--font-size-sm);">No topics yet. Add your first topic!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = topics.map(topic => {
      const progressPct = Math.round(topic.progress * 100);
      const statusBadge = this._getStatusBadge(topic.status);

      return `
        <div class="today-plan-item" data-topic-id="${topic.id}" style="border-left: 3px solid ${subject.color};">
          <div class="today-plan-check ${topic.isCompleted ? 'completed' : ''}"
            data-action="toggle" data-topic-id="${topic.id}"
            style="${topic.isCompleted ? `background: ${subject.color}; border-color: ${subject.color};` : ''}">
            ${topic.isCompleted ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="white" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>' : ''}
          </div>
          <div style="flex: 1; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
              <span class="today-plan-title" style="${topic.isCompleted ? 'text-decoration: line-through; opacity: 0.5;' : ''}">${topic.title}</span>
              ${statusBadge}
            </div>
            <div style="display: flex; align-items: center; gap: 12px; font-size: var(--font-size-xs); color: var(--text-tertiary);">
              <span>📅 ${formatDate(topic.deadline)}</span>
              <span>⏱ ${topic.completedHours.toFixed(1)}/${topic.estimatedHours}h</span>
              ${topic.nextReview ? `<span>🔄 Review ${relativeTime(topic.nextReview)}</span>` : ''}
            </div>
            <div class="progress-bar" style="margin-top: 6px; height: 4px;">
              <div class="progress-bar-fill" style="width: ${progressPct}%; background: ${subject.color};"></div>
            </div>
          </div>
          <div style="display: flex; gap: 4px;">
            <button class="btn btn-ghost btn-sm" data-action="edit" data-topic-id="${topic.id}" title="Edit">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn btn-ghost btn-sm" data-action="delete" data-topic-id="${topic.id}" title="Delete">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Bind topic card events
    $$('[data-action="edit"]', container).forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openEditModal(btn.dataset.topicId);
      });
    });

    $$('[data-action="delete"]', container).forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const topic = store.getTopic(btn.dataset.topicId);
        if (topic && confirm(`Delete "${topic.title}"?`)) {
          store.deleteTopic(topic.id);
          regenerateAndSave();
          showToast(`"${topic.title}" deleted`, 'danger');
        }
      });
    });

    $$('[data-action="toggle"]', container).forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const topic = store.getTopic(btn.dataset.topicId);
        if (!topic) return;

        if (topic.isCompleted) {
          store.updateTopic(topic.id, { status: 'in_progress', completedHours: 0 });
        } else {
          store.updateTopic(topic.id, {
            status: 'completed',
            completedHours: topic.estimatedHours,
            lastStudied: new Date().toISOString(),
          });
          scheduleFirstReview(topic.id);
          showToast(`"${topic.title}" completed! 🎉`, 'success');
        }
        regenerateAndSave();
      });
    });
  }

  /**
   * Open add topic modal for a subject
   * @param {string} subjectId
   */
  openAddModal(subjectId) {
    this._openModal(subjectId, null);
  }

  /**
   * Open edit topic modal
   * @param {string} topicId
   */
  openEditModal(topicId) {
    const topic = store.getTopic(topicId);
    if (!topic) return;
    this._openModal(topic.subjectId, topic);
  }

  _openModal(subjectId, topic) {
    const subject = store.getSubject(subjectId);

    // Default deadline: 2 weeks from now
    const defaultDeadline = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

    this.backdrop.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2 class="modal-title">${topic ? 'Edit Topic' : 'Add Topic'}</h2>
          <button class="modal-close" id="modal-close-btn">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
            <span class="color-dot" style="background: ${subject.color};"></span>
            <span style="font-size: var(--font-size-sm); color: var(--text-tertiary);">${subject.name}</span>
          </div>

          <div class="input-group">
            <label for="topic-title">Topic Title</label>
            <input type="text" class="input" id="topic-title" placeholder="e.g. Chapter 5 — Integration" value="${topic ? topic.title : ''}">
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <div class="input-group">
              <label for="topic-deadline">Deadline</label>
              <input type="date" class="input" id="topic-deadline" value="${topic ? topic.deadline : defaultDeadline}">
            </div>
            <div class="input-group">
              <label for="topic-hours">Estimated Hours</label>
              <input type="number" class="input" id="topic-hours" min="0.5" step="0.5" value="${topic ? topic.estimatedHours : 2}">
            </div>
          </div>

          <div class="input-group">
            <label for="topic-notes">Notes (optional)</label>
            <textarea class="input" id="topic-notes" placeholder="Any notes about this topic...">${topic ? topic.notes : ''}</textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-save-btn">${topic ? 'Save Changes' : 'Add Topic'}</button>
        </div>
      </div>
    `;

    this.backdrop.classList.add('active');

    // Bind events
    $('#modal-close-btn').addEventListener('click', () => this.backdrop.classList.remove('active'));
    $('#modal-cancel-btn').addEventListener('click', () => this.backdrop.classList.remove('active'));
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.backdrop.classList.remove('active');
    });

    $('#modal-save-btn').addEventListener('click', () => {
      const title = $('#topic-title').value.trim();
      const deadline = $('#topic-deadline').value;
      const estimatedHours = parseFloat($('#topic-hours').value);
      const notes = $('#topic-notes').value.trim();

      if (!title) {
        showToast('Please enter a topic title', 'warning');
        return;
      }
      if (!deadline) {
        showToast('Please set a deadline', 'warning');
        return;
      }
      if (!estimatedHours || estimatedHours <= 0) {
        showToast('Please set estimated hours', 'warning');
        return;
      }

      if (topic) {
        store.updateTopic(topic.id, { title, deadline, estimatedHours, notes });
        showToast(`"${title}" updated`, 'success');
      } else {
        store.addTopic({ subjectId, title, deadline, estimatedHours, notes });
        showToast(`"${title}" added to ${subject.name}`, 'success');
      }

      regenerateAndSave();
      this.backdrop.classList.remove('active');
    });

    // Enter key
    $('#topic-title').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('#modal-save-btn').click();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.backdrop.classList.remove('active');
    }, { once: true });

    setTimeout(() => $('#topic-title').focus(), 100);
  }

  _getStatusBadge(status) {
    switch (status) {
      case 'completed':
        return '<span class="badge badge-success">Done</span>';
      case 'in_progress':
        return '<span class="badge badge-info">In Progress</span>';
      default:
        return '<span class="badge badge-neutral">Not Started</span>';
    }
  }
}
