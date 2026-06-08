// ============================================
// DATE UTILITIES
// ============================================

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const DAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Get today's date as a YYYY-MM-DD string
 * @returns {string}
 */
export function todayStr() {
  return toDateStr(new Date());
}

/**
 * Convert Date to YYYY-MM-DD string
 * @param {Date} date
 * @returns {string}
 */
export function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parse YYYY-MM-DD string to Date
 * @param {string} str
 * @returns {Date}
 */
export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Format date as "Jun 8, 2026"
 * @param {Date|string} date
 * @returns {string}
 */
export function formatDate(date) {
  if (typeof date === 'string') date = parseDate(date);
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/**
 * Format date as "Monday, June 8"
 * @param {Date|string} date
 * @returns {string}
 */
export function formatDateLong(date) {
  if (typeof date === 'string') date = parseDate(date);
  return `${DAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

/**
 * Format date as "Jun 8"
 * @param {Date|string} date
 * @returns {string}
 */
export function formatDateShort(date) {
  if (typeof date === 'string') date = parseDate(date);
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/**
 * Get number of days between two dates
 * @param {Date|string} from
 * @param {Date|string} to
 * @returns {number}
 */
export function daysBetween(from, to) {
  if (typeof from === 'string') from = parseDate(from);
  if (typeof to === 'string') to = parseDate(to);
  const diff = to.getTime() - from.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/**
 * Add days to a date
 * @param {Date|string} date
 * @param {number} days
 * @returns {Date}
 */
export function addDays(date, days) {
  if (typeof date === 'string') date = parseDate(date);
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Check if two dates are the same day
 * @param {Date} a
 * @param {Date} b
 * @returns {boolean}
 */
export function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

/**
 * Check if a date is today
 * @param {Date|string} date
 * @returns {boolean}
 */
export function isToday(date) {
  if (typeof date === 'string') date = parseDate(date);
  return isSameDay(date, new Date());
}

/**
 * Check if a date is in the past
 * @param {Date|string} date
 * @returns {boolean}
 */
export function isPast(date) {
  if (typeof date === 'string') date = parseDate(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

/**
 * Get the start of the week (Monday) for a date
 * @param {Date} date
 * @returns {Date}
 */
export function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Get all dates in a month grid (6 weeks)
 * @param {number} year
 * @param {number} month (0-indexed)
 * @returns {Date[]} 42 dates
 */
export function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  let startDay = firstDay.getDay();
  if (startDay === 0) startDay = 7;
  const start = new Date(year, month, 1 - (startDay - 1));

  const dates = [];
  for (let i = 0; i < 42; i++) {
    dates.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }
  return dates;
}

/**
 * Format minutes to "Xh Ym" string
 * @param {number} minutes
 * @returns {string}
 */
export function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Format seconds to "MM:SS"
 * @param {number} seconds
 * @returns {string}
 */
export function formatTimerSeconds(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Get relative time string like "in 3 days" or "2 days ago"
 * @param {Date|string} date
 * @returns {string}
 */
export function relativeTime(date) {
  const days = daysBetween(todayStr(), typeof date === 'string' ? date : toDateStr(date));
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days > 0) return `in ${days} days`;
  return `${Math.abs(days)} days ago`;
}

export { MONTHS, MONTHS_SHORT, DAYS, DAYS_SHORT };
