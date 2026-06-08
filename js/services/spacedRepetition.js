// ============================================
// SPACED REPETITION — SM-2 Algorithm Variant
// ============================================

import { store } from '../store.js';
import { todayStr, toDateStr, addDays, parseDate } from '../utils/date.js';

/**
 * SM-2 interval schedule:
 * Review #1: 1 day after study
 * Review #2: 3 days after study
 * Review #3: 7 days
 * Review #4: 14 days
 * Review #5: 30 days
 * Review #6+: 60 days
 */
const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60];

/**
 * Calculate the next review date for a topic
 * @param {number} reviewCount - Number of reviews completed
 * @param {string} [fromDate] - Date to calculate from (default: today)
 * @returns {string} YYYY-MM-DD
 */
export function getNextReviewDate(reviewCount, fromDate = todayStr()) {
  const intervalIndex = Math.min(reviewCount, REVIEW_INTERVALS.length - 1);
  const days = REVIEW_INTERVALS[intervalIndex];
  return toDateStr(addDays(parseDate(fromDate), days));
}

/**
 * Mark a topic as reviewed and schedule next review
 * @param {string} topicId
 */
export function markReviewed(topicId) {
  const topic = store.getTopic(topicId);
  if (!topic) return;

  const today = todayStr();
  topic.reviewCount = (topic.reviewCount || 0) + 1;
  topic.lastStudied = new Date().toISOString();
  topic.nextReview = getNextReviewDate(topic.reviewCount, today);

  store.updateTopic(topicId, {
    reviewCount: topic.reviewCount,
    lastStudied: topic.lastStudied,
    nextReview: topic.nextReview,
  });
}

/**
 * Schedule first review after initial study
 * @param {string} topicId
 */
export function scheduleFirstReview(topicId) {
  const topic = store.getTopic(topicId);
  if (!topic || topic.nextReview) return;

  store.updateTopic(topicId, {
    nextReview: getNextReviewDate(0),
    lastStudied: new Date().toISOString(),
  });
}

/**
 * Get all topics due for review today or overdue
 * @returns {Topic[]}
 */
export function getReviewsDueToday() {
  const today = todayStr();
  return store.topics.filter(t =>
    t.nextReview && t.nextReview <= today && t.status !== 'completed'
  );
}

/**
 * Get upcoming reviews for the next N days
 * @param {number} [days=7]
 * @returns {Array<{ topic: Topic, date: string }>}
 */
export function getUpcomingReviews(days = 7) {
  const today = todayStr();
  const endDate = toDateStr(addDays(parseDate(today), days));

  return store.topics
    .filter(t => t.nextReview && t.nextReview >= today && t.nextReview <= endDate)
    .map(t => ({ topic: t, date: t.nextReview }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
