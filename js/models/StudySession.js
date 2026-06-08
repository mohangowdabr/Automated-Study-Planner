// ============================================
// STUDY SESSION MODEL
// ============================================

import { uid } from '../utils/dom.js';

export class StudySession {
  /**
   * @param {Object} data
   * @param {string} [data.id]
   * @param {string} data.topicId
   * @param {string} data.subjectId
   * @param {string} data.date - YYYY-MM-DD
   * @param {number} data.durationMinutes - planned duration
   * @param {number} [data.actualMinutes=0]
   * @param {boolean} [data.completed=false]
   * @param {string} [data.type='study'] - 'study' | 'review'
   * @param {number} [data.startHour=9] - hour of day (0-23) for schedule display
   * @param {string} [data.createdAt]
   */
  constructor(data = {}) {
    this.id = data.id || uid();
    this.topicId = data.topicId || '';
    this.subjectId = data.subjectId || '';
    this.date = data.date || '';
    this.durationMinutes = data.durationMinutes || 30;
    this.actualMinutes = data.actualMinutes || 0;
    this.completed = data.completed || false;
    this.type = data.type || 'study';
    this.startHour = data.startHour !== undefined ? data.startHour : 9;
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  /**
   * Get duration in hours
   * @returns {number}
   */
  get durationHours() {
    return this.durationMinutes / 60;
  }

  /**
   * Get end hour
   * @returns {number}
   */
  get endHour() {
    return this.startHour + this.durationHours;
  }

  static fromJSON(obj) {
    return new StudySession(obj);
  }

  toJSON() {
    return {
      id: this.id,
      topicId: this.topicId,
      subjectId: this.subjectId,
      date: this.date,
      durationMinutes: this.durationMinutes,
      actualMinutes: this.actualMinutes,
      completed: this.completed,
      type: this.type,
      startHour: this.startHour,
      createdAt: this.createdAt,
    };
  }
}
