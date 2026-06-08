// ============================================
// SUBJECT MODEL
// ============================================

import { uid } from '../utils/dom.js';
import { getNextAvailableColor } from '../utils/colors.js';

export class Subject {
  /**
   * @param {Object} data
   * @param {string} [data.id]
   * @param {string} data.name
   * @param {string} data.color - Hex color
   * @param {number} [data.priority=3] - 1 (low) to 5 (high)
   * @param {string} [data.createdAt]
   */
  constructor(data = {}) {
    this.id = data.id || uid();
    this.name = data.name || '';
    this.color = data.color || '#6366f1';
    this.priority = data.priority || 3;
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  /**
   * Create a Subject from a plain object (e.g. from localStorage)
   * @param {Object} obj
   * @returns {Subject}
   */
  static fromJSON(obj) {
    return new Subject(obj);
  }

  /**
   * Convert to plain object for serialization
   * @returns {Object}
   */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      color: this.color,
      priority: this.priority,
      createdAt: this.createdAt,
    };
  }
}
