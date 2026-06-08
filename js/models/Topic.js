// ============================================
// TOPIC MODEL
// ============================================

import { uid } from '../utils/dom.js';

/**
 * Status enum for topics
 */
export const TopicStatus = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
};

export class Topic {
  /**
   * @param {Object} data
   * @param {string} [data.id]
   * @param {string} data.subjectId
   * @param {string} data.title
   * @param {string} data.deadline - YYYY-MM-DD
   * @param {number} data.estimatedHours
   * @param {number} [data.completedHours=0]
   * @param {string} [data.status]
   * @param {number} [data.order=0]
   * @param {string} [data.notes]
   * @param {string} [data.lastStudied] - ISO string
   * @param {number} [data.reviewCount=0]
   * @param {string} [data.nextReview] - YYYY-MM-DD
   * @param {string} [data.createdAt]
   */
  constructor(data = {}) {
    this.id = data.id || uid();
    this.subjectId = data.subjectId || '';
    this.title = data.title || '';
    this.deadline = data.deadline || '';
    this.estimatedHours = data.estimatedHours || 1;
    this.completedHours = data.completedHours || 0;
    this.status = data.status || TopicStatus.NOT_STARTED;
    this.order = data.order || 0;
    this.notes = data.notes || '';
    this.lastStudied = data.lastStudied || null;
    this.reviewCount = data.reviewCount || 0;
    this.nextReview = data.nextReview || null;
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  /**
   * Get progress as a 0-1 fraction
   * @returns {number}
   */
  get progress() {
    if (this.estimatedHours <= 0) return 0;
    return Math.min(this.completedHours / this.estimatedHours, 1);
  }

  /**
   * Get remaining hours
   * @returns {number}
   */
  get remainingHours() {
    return Math.max(this.estimatedHours - this.completedHours, 0);
  }

  /**
   * Check if topic is completed
   * @returns {boolean}
   */
  get isCompleted() {
    return this.status === TopicStatus.COMPLETED;
  }

  static fromJSON(obj) {
    return new Topic(obj);
  }

  toJSON() {
    return {
      id: this.id,
      subjectId: this.subjectId,
      title: this.title,
      deadline: this.deadline,
      estimatedHours: this.estimatedHours,
      completedHours: this.completedHours,
      status: this.status,
      order: this.order,
      notes: this.notes,
      lastStudied: this.lastStudied,
      reviewCount: this.reviewCount,
      nextReview: this.nextReview,
      createdAt: this.createdAt,
    };
  }
}
