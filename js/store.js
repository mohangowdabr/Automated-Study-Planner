// ============================================
// STORE — Centralized State + localStorage
// ============================================

import { Subject } from './models/Subject.js';
import { Topic } from './models/Topic.js';
import { StudySession } from './models/StudySession.js';

const STORAGE_KEYS = {
  SUBJECTS: 'sp_subjects',
  TOPICS: 'sp_topics',
  SESSIONS: 'sp_sessions',
  SETTINGS: 'sp_settings',
  STREAKS: 'sp_streaks',
};

const DEFAULT_SETTINGS = {
  dailyStudyHours: 4,
  pomodoroFocus: 25,
  pomodoroBreak: 5,
  pomodoroLongBreak: 15,
  pomodoroSessionsBeforeLong: 4,
  studyStartHour: 9,
  studyEndHour: 21,
};

const DEFAULT_STREAKS = {
  current: 0,
  best: 0,
  lastStudyDate: null,
};

class Store {
  constructor() {
    this._subjects = [];
    this._topics = [];
    this._sessions = [];
    this._settings = { ...DEFAULT_SETTINGS };
    this._streaks = { ...DEFAULT_STREAKS };
    this._listeners = new Map();
    this._load();
  }

  // ── Subjects ──────────────────────────

  get subjects() {
    return this._subjects;
  }

  getSubject(id) {
    return this._subjects.find(s => s.id === id);
  }

  addSubject(data) {
    const subject = new Subject(data);
    this._subjects.push(subject);
    this._save('subjects');
    this._emit('subjects:change');
    return subject;
  }

  updateSubject(id, updates) {
    const subject = this.getSubject(id);
    if (!subject) return null;
    Object.assign(subject, updates);
    this._save('subjects');
    this._emit('subjects:change');
    return subject;
  }

  deleteSubject(id) {
    this._subjects = this._subjects.filter(s => s.id !== id);
    // Also delete related topics and sessions
    const topicIds = this._topics.filter(t => t.subjectId === id).map(t => t.id);
    this._topics = this._topics.filter(t => t.subjectId !== id);
    this._sessions = this._sessions.filter(s => s.subjectId !== id);
    this._save('subjects');
    this._save('topics');
    this._save('sessions');
    this._emit('subjects:change');
    this._emit('topics:change');
    this._emit('sessions:change');
  }

  // ── Topics ────────────────────────────

  get topics() {
    return this._topics;
  }

  getTopicsForSubject(subjectId) {
    return this._topics
      .filter(t => t.subjectId === subjectId)
      .sort((a, b) => a.order - b.order);
  }

  getTopic(id) {
    return this._topics.find(t => t.id === id);
  }

  addTopic(data) {
    const topic = new Topic(data);
    this._topics.push(topic);
    this._save('topics');
    this._emit('topics:change');
    return topic;
  }

  updateTopic(id, updates) {
    const topic = this.getTopic(id);
    if (!topic) return null;
    Object.assign(topic, updates);
    this._save('topics');
    this._emit('topics:change');
    return topic;
  }

  deleteTopic(id) {
    this._topics = this._topics.filter(t => t.id !== id);
    this._sessions = this._sessions.filter(s => s.topicId !== id);
    this._save('topics');
    this._save('sessions');
    this._emit('topics:change');
    this._emit('sessions:change');
  }

  // ── Sessions ──────────────────────────

  get sessions() {
    return this._sessions;
  }

  getSessionsForDate(dateStr) {
    return this._sessions
      .filter(s => s.date === dateStr)
      .sort((a, b) => a.startHour - b.startHour);
  }

  getSessionsForTopic(topicId) {
    return this._sessions.filter(s => s.topicId === topicId);
  }

  addSession(data) {
    const session = new StudySession(data);
    this._sessions.push(session);
    this._save('sessions');
    this._emit('sessions:change');
    return session;
  }

  setSessions(sessions) {
    this._sessions = sessions.map(s => s instanceof StudySession ? s : new StudySession(s));
    this._save('sessions');
    this._emit('sessions:change');
  }

  updateSession(id, updates) {
    const session = this._sessions.find(s => s.id === id);
    if (!session) return null;
    Object.assign(session, updates);
    this._save('sessions');
    this._emit('sessions:change');
    return session;
  }

  completeSession(id) {
    const session = this._sessions.find(s => s.id === id);
    if (!session) return;

    session.completed = true;
    session.actualMinutes = session.durationMinutes;

    // Update topic completed hours
    const topic = this.getTopic(session.topicId);
    if (topic) {
      topic.completedHours += session.durationMinutes / 60;
      topic.lastStudied = new Date().toISOString();
      if (topic.completedHours >= topic.estimatedHours) {
        topic.status = 'completed';
      } else {
        topic.status = 'in_progress';
      }
      this._save('topics');
      this._emit('topics:change');
    }

    // Update streak
    this._updateStreak();

    this._save('sessions');
    this._emit('sessions:change');
  }

  // ── Settings ──────────────────────────

  get settings() {
    return this._settings;
  }

  updateSettings(updates) {
    Object.assign(this._settings, updates);
    this._save('settings');
    this._emit('settings:change');
  }

  // ── Streaks ───────────────────────────

  get streaks() {
    return this._streaks;
  }

  _updateStreak() {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (this._streaks.lastStudyDate === today) {
      // Already counted today
      return;
    }

    if (this._streaks.lastStudyDate === yesterday) {
      this._streaks.current += 1;
    } else {
      this._streaks.current = 1;
    }

    if (this._streaks.current > this._streaks.best) {
      this._streaks.best = this._streaks.current;
    }

    this._streaks.lastStudyDate = today;
    this._save('streaks');
    this._emit('streaks:change');
  }

  // ── Events ────────────────────────────

  on(event, callback) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, []);
    }
    this._listeners.get(event).push(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    const cbs = this._listeners.get(event);
    if (cbs) {
      this._listeners.set(event, cbs.filter(cb => cb !== callback));
    }
  }

  _emit(event) {
    const cbs = this._listeners.get(event);
    if (cbs) {
      cbs.forEach(cb => cb());
    }
  }

  // ── Persistence ───────────────────────

  _load() {
    try {
      const subjects = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUBJECTS) || '[]');
      this._subjects = subjects.map(s => Subject.fromJSON(s));

      const topics = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPICS) || '[]');
      this._topics = topics.map(t => Topic.fromJSON(t));

      const sessions = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSIONS) || '[]');
      this._sessions = sessions.map(s => StudySession.fromJSON(s));

      const settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || 'null');
      if (settings) {
        this._settings = { ...DEFAULT_SETTINGS, ...settings };
      }

      const streaks = JSON.parse(localStorage.getItem(STORAGE_KEYS.STREAKS) || 'null');
      if (streaks) {
        this._streaks = { ...DEFAULT_STREAKS, ...streaks };
      }
    } catch (e) {
      console.warn('Failed to load from localStorage:', e);
    }
  }

  _save(type) {
    try {
      switch (type) {
        case 'subjects':
          localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(this._subjects.map(s => s.toJSON())));
          break;
        case 'topics':
          localStorage.setItem(STORAGE_KEYS.TOPICS, JSON.stringify(this._topics.map(t => t.toJSON())));
          break;
        case 'sessions':
          localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(this._sessions.map(s => s.toJSON())));
          break;
        case 'settings':
          localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this._settings));
          break;
        case 'streaks':
          localStorage.setItem(STORAGE_KEYS.STREAKS, JSON.stringify(this._streaks));
          break;
      }
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  }
}

// Singleton
export const store = new Store();
