// ============================================
// ANALYTICS — Progress & Stats
// ============================================

import { store } from '../store.js';
import { todayStr, toDateStr, addDays, parseDate, startOfWeek, daysBetween } from '../utils/date.js';

/**
 * Get overall completion percentage across all topics
 * @returns {number} 0-100
 */
export function getOverallProgress() {
  const topics = store.topics;
  if (topics.length === 0) return 0;

  const totalHours = topics.reduce((sum, t) => sum + t.estimatedHours, 0);
  const completedHours = topics.reduce((sum, t) => sum + Math.min(t.completedHours, t.estimatedHours), 0);

  if (totalHours === 0) return 0;
  return Math.round((completedHours / totalHours) * 100);
}

/**
 * Get completion percentage per subject
 * @returns {Array<{ subject: Subject, progress: number, totalHours: number, completedHours: number }>}
 */
export function getSubjectProgress() {
  return store.subjects.map(subject => {
    const topics = store.getTopicsForSubject(subject.id);
    const totalHours = topics.reduce((sum, t) => sum + t.estimatedHours, 0);
    const completedHours = topics.reduce((sum, t) => sum + Math.min(t.completedHours, t.estimatedHours), 0);

    return {
      subject,
      progress: totalHours > 0 ? Math.round((completedHours / totalHours) * 100) : 0,
      totalHours,
      completedHours,
      topicCount: topics.length,
      completedTopics: topics.filter(t => t.status === 'completed').length,
    };
  });
}

/**
 * Get total hours studied this week
 * @returns {number}
 */
export function getHoursThisWeek() {
  const weekStart = startOfWeek(new Date());
  const sessions = store.sessions.filter(s => {
    const d = parseDate(s.date);
    return s.completed && d >= weekStart;
  });
  return sessions.reduce((sum, s) => sum + s.actualMinutes, 0) / 60;
}

/**
 * Get daily study hours for the current week (Mon-Sun)
 * @returns {Array<{ day: string, hours: number, target: number }>}
 */
export function getWeeklyHoursBreakdown() {
  const weekStart = startOfWeek(new Date());
  const target = store.settings.dailyStudyHours;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return days.map((day, i) => {
    const date = toDateStr(addDays(weekStart, i));
    const sessions = store.sessions.filter(s => s.date === date && s.completed);
    const hours = sessions.reduce((sum, s) => sum + s.actualMinutes, 0) / 60;

    return { day, date, hours: Math.round(hours * 10) / 10, target };
  });
}

/**
 * Get total study sessions completed today
 * @returns {number}
 */
export function getTodaySessionCount() {
  const today = todayStr();
  return store.sessions.filter(s => s.date === today && s.completed).length;
}

/**
 * Get total hours studied today
 * @returns {number}
 */
export function getHoursToday() {
  const today = todayStr();
  const sessions = store.sessions.filter(s => s.date === today && s.completed);
  return sessions.reduce((sum, s) => sum + s.actualMinutes, 0) / 60;
}

/**
 * Get upcoming deadlines sorted by urgency
 * @param {number} [limit=5]
 * @returns {Array<{ topic: Topic, subject: Subject, daysLeft: number }>}
 */
export function getUpcomingDeadlines(limit = 5) {
  const today = todayStr();
  return store.topics
    .filter(t => t.status !== 'completed' && t.deadline >= today)
    .map(t => ({
      topic: t,
      subject: store.getSubject(t.subjectId),
      daysLeft: daysBetween(today, t.deadline),
    }))
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, limit);
}

/**
 * Get total topics count and completed count
 * @returns {{ total: number, completed: number, inProgress: number }}
 */
export function getTopicCounts() {
  const topics = store.topics;
  return {
    total: topics.length,
    completed: topics.filter(t => t.status === 'completed').length,
    inProgress: topics.filter(t => t.status === 'in_progress').length,
  };
}
