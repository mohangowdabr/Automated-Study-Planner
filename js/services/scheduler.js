// ============================================
// SCHEDULER — Auto-generate daily study plan
// ============================================

import { store } from '../store.js';
import { StudySession } from '../models/StudySession.js';
import { todayStr, toDateStr, addDays, daysBetween, parseDate } from '../utils/date.js';

/**
 * Generate study sessions for the next N days.
 * Distributes remaining topic hours across days, weighted by:
 *   - Urgency (closer deadline = higher weight)
 *   - Subject priority (1-5)
 *   - Even distribution to avoid cramming
 *
 * @param {number} [days=14] - Number of days to plan ahead
 * @returns {StudySession[]} - Generated sessions
 */
export function generateSchedule(days = 14) {
  const today = todayStr();
  const settings = store.settings;
  const dailyMinutes = settings.dailyStudyHours * 60;
  const subjects = store.subjects;
  const topics = store.topics.filter(t => t.status !== 'completed');

  if (topics.length === 0 || subjects.length === 0) {
    return [];
  }

  // Keep manually completed sessions from past dates
  const pastSessions = store.sessions.filter(s => s.completed);

  // Score each topic for priority
  const scoredTopics = topics.map(topic => {
    const subject = store.getSubject(topic.subjectId);
    const daysUntilDeadline = Math.max(daysBetween(today, topic.deadline), 1);
    const remaining = topic.remainingHours;

    if (remaining <= 0) return null;

    // Urgency: higher score = more urgent
    const urgencyScore = Math.max(10 - daysUntilDeadline, 1);
    // Priority: from subject
    const priorityScore = subject ? subject.priority : 3;
    // Pressure: remaining hours / days left
    const pressureScore = remaining / daysUntilDeadline;

    const totalScore = (urgencyScore * 2) + (priorityScore * 1.5) + (pressureScore * 3);

    return {
      topic,
      subject,
      remaining: remaining * 60, // convert to minutes
      daysUntilDeadline,
      score: totalScore,
    };
  }).filter(Boolean);

  // Sort by score descending
  scoredTopics.sort((a, b) => b.score - a.score);

  const newSessions = [];

  // For each day, fill study slots
  for (let d = 0; d < days; d++) {
    const date = toDateStr(addDays(parseDate(today), d));
    let remainingDayMinutes = dailyMinutes;
    let currentHour = settings.studyStartHour;

    // Distribute across topics based on score
    const totalScore = scoredTopics.reduce((sum, st) => sum + (st.remaining > 0 ? st.score : 0), 0);

    if (totalScore === 0) break;

    for (const scored of scoredTopics) {
      if (remainingDayMinutes <= 0) break;
      if (scored.remaining <= 0) continue;

      // Allocate proportional to score, minimum 25 min block
      let allocated = Math.round((scored.score / totalScore) * dailyMinutes);
      allocated = Math.max(allocated, 25); // minimum block
      allocated = Math.min(allocated, remainingDayMinutes);
      allocated = Math.min(allocated, scored.remaining);

      // Round to nearest 5 min
      allocated = Math.round(allocated / 5) * 5;
      if (allocated < 15) continue;

      // Check if this topic's deadline allows this date
      if (date > scored.topic.deadline) continue;

      const session = new StudySession({
        topicId: scored.topic.id,
        subjectId: scored.topic.subjectId,
        date,
        durationMinutes: allocated,
        startHour: currentHour,
        type: 'study',
      });

      newSessions.push(session);
      scored.remaining -= allocated;
      remainingDayMinutes -= allocated;
      currentHour += allocated / 60;

      // Add a small break gap
      currentHour += 5 / 60;
    }
  }

  // Add review sessions from spaced repetition
  const reviewSessions = generateReviewSessions(days);

  // Merge: keep past completed + new generated + review
  const allSessions = [...pastSessions, ...newSessions, ...reviewSessions];
  return allSessions;
}

/**
 * Generate review sessions for topics that need spaced repetition
 * @param {number} days
 * @returns {StudySession[]}
 */
function generateReviewSessions(days) {
  const today = todayStr();
  const topics = store.topics.filter(t =>
    t.nextReview && t.nextReview >= today && t.nextReview <= toDateStr(addDays(parseDate(today), days))
  );

  return topics.map(topic => {
    return new StudySession({
      topicId: topic.id,
      subjectId: topic.subjectId,
      date: topic.nextReview,
      durationMinutes: 20,
      type: 'review',
      startHour: 18, // Evening review slot
    });
  });
}

/**
 * Regenerate the full schedule and save to store
 */
export function regenerateAndSave() {
  const sessions = generateSchedule(14);
  store.setSessions(sessions);
  return sessions;
}
