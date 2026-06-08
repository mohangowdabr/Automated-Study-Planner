// ============================================
// SUBJECT FORM COMPONENT — Modal Add/Edit
// ============================================

import { $, createElement } from '../utils/dom.js';
import { store } from '../store.js';
import { SUBJECT_COLORS, getNextAvailableColor } from '../utils/colors.js';
import { showToast } from '../services/notifications.js';
import { regenerateAndSave } from '../services/scheduler.js';

export class SubjectForm {
  constructor() {
    this.backdrop = $('#modal-backdrop');
    this.editingId = null;
    this.selectedColor = SUBJECT_COLORS[0].hex;
  }

  /**
   * Open the modal to add or edit a subject
   * @param {string|null} subjectId - null for new
   */
  open(subjectId = null) {
    this.editingId = subjectId;
    const subject = subjectId ? store.getSubject(subjectId) : null;

    if (!subject) {
      const usedColors = store.subjects.map(s => s.color);
      this.selectedColor = getNextAvailableColor(usedColors).hex;
    } else {
      this.selectedColor = subject.color;
    }

    this.backdrop.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2 class="modal-title">${subject ? 'Edit Subject' : 'Add Subject'}</h2>
          <button class="modal-close" id="modal-close-btn">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="input-group">
            <label for="subject-name">Subject Name</label>
            <input type="text" class="input" id="subject-name" placeholder="e.g. Mathematics" value="${subject ? subject.name : ''}" autofocus>
          </div>

          <div class="input-group">
            <label>Color</label>
            <div class="color-grid" id="color-grid" style="display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px;">
              ${SUBJECT_COLORS.map(c => `
                <button class="color-option ${c.hex === this.selectedColor ? 'selected' : ''}"
                  data-color="${c.hex}"
                  style="width: 36px; height: 36px; border-radius: 8px; background: ${c.hex};
                    border: 2px solid ${c.hex === this.selectedColor ? 'white' : 'transparent'};
                    cursor: pointer; transition: all 0.15s ease; transform: ${c.hex === this.selectedColor ? 'scale(1.15)' : 'scale(1)'};"
                  title="${c.name}">
                </button>
              `).join('')}
            </div>
          </div>

          <div class="input-group">
            <label for="subject-priority">Priority</label>
            <select class="input" id="subject-priority">
              <option value="1" ${subject?.priority === 1 ? 'selected' : ''}>1 — Low</option>
              <option value="2" ${subject?.priority === 2 ? 'selected' : ''}>2 — Below Average</option>
              <option value="3" ${!subject || subject?.priority === 3 ? 'selected' : ''}>3 — Medium</option>
              <option value="4" ${subject?.priority === 4 ? 'selected' : ''}>4 — High</option>
              <option value="5" ${subject?.priority === 5 ? 'selected' : ''}>5 — Critical</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          ${subject ? `<button class="btn btn-danger" id="modal-delete-btn">Delete</button>` : ''}
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-save-btn">${subject ? 'Save Changes' : 'Add Subject'}</button>
        </div>
      </div>
    `;

    this.backdrop.classList.add('active');
    this._bindEvents();

    // Focus input
    setTimeout(() => {
      const input = $('#subject-name');
      if (input) input.focus();
    }, 100);
  }

  close() {
    this.backdrop.classList.remove('active');
    this.editingId = null;
  }

  _bindEvents() {
    // Close
    $('#modal-close-btn').addEventListener('click', () => this.close());
    $('#modal-cancel-btn').addEventListener('click', () => this.close());

    // Backdrop click
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });

    // Color selection
    const colorBtns = this.backdrop.querySelectorAll('.color-option');
    colorBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        colorBtns.forEach(b => {
          b.style.border = '2px solid transparent';
          b.style.transform = 'scale(1)';
        });
        btn.style.border = '2px solid white';
        btn.style.transform = 'scale(1.15)';
        this.selectedColor = btn.dataset.color;
      });
    });

    // Save
    $('#modal-save-btn').addEventListener('click', () => this._save());

    // Delete
    const deleteBtn = $('#modal-delete-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => this._delete());
    }

    // Enter key
    $('#subject-name').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._save();
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
    }, { once: true });
  }

  _save() {
    const name = $('#subject-name').value.trim();
    const priority = parseInt($('#subject-priority').value);

    if (!name) {
      showToast('Please enter a subject name', 'warning');
      $('#subject-name').focus();
      return;
    }

    if (this.editingId) {
      store.updateSubject(this.editingId, { name, color: this.selectedColor, priority });
      showToast(`"${name}" updated`, 'success');
    } else {
      store.addSubject({ name, color: this.selectedColor, priority });
      showToast(`"${name}" added`, 'success');
    }

    regenerateAndSave();
    this.close();
  }

  _delete() {
    const subject = store.getSubject(this.editingId);
    if (!subject) return;

    if (confirm(`Delete "${subject.name}" and all its topics? This cannot be undone.`)) {
      store.deleteSubject(this.editingId);
      showToast(`"${subject.name}" deleted`, 'danger');
      regenerateAndSave();
      this.close();
    }
  }
}
