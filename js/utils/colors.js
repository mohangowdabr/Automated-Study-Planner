// ============================================
// COLOR UTILITIES
// ============================================

/**
 * Predefined accent color palette for subjects.
 * Each entry has a hex color and a subtle background variant.
 */
const SUBJECT_COLORS = [
  { hex: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)',  text: '#818cf8',  name: 'Indigo' },
  { hex: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)',   text: '#22d3ee',  name: 'Cyan' },
  { hex: '#10b981', bg: 'rgba(16, 185, 129, 0.15)',   text: '#34d399',  name: 'Emerald' },
  { hex: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)',   text: '#fbbf24',  name: 'Amber' },
  { hex: '#f43f5e', bg: 'rgba(244, 63, 94, 0.15)',    text: '#fb7185',  name: 'Rose' },
  { hex: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.15)',   text: '#a78bfa',  name: 'Violet' },
  { hex: '#ec4899', bg: 'rgba(236, 72, 153, 0.15)',   text: '#f472b6',  name: 'Pink' },
  { hex: '#14b8a6', bg: 'rgba(20, 184, 166, 0.15)',   text: '#2dd4bf',  name: 'Teal' },
  { hex: '#f97316', bg: 'rgba(249, 115, 22, 0.15)',   text: '#fb923c',  name: 'Orange' },
  { hex: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)',   text: '#60a5fa',  name: 'Blue' },
  { hex: '#84cc16', bg: 'rgba(132, 204, 22, 0.15)',   text: '#a3e635',  name: 'Lime' },
  { hex: '#e879f9', bg: 'rgba(232, 121, 249, 0.15)',  text: '#e879f9',  name: 'Fuchsia' },
];

/**
 * Get a color object by index (cycles through palette)
 * @param {number} index
 * @returns {{ hex: string, bg: string, text: string, name: string }}
 */
export function getSubjectColor(index) {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
}

/**
 * Find color object by hex value
 * @param {string} hex
 * @returns {{ hex: string, bg: string, text: string, name: string } | null}
 */
export function findColorByHex(hex) {
  return SUBJECT_COLORS.find(c => c.hex === hex) || {
    hex,
    bg: hexToRgba(hex, 0.15),
    text: hex,
    name: 'Custom'
  };
}

/**
 * Convert hex to rgba
 * @param {string} hex
 * @param {number} alpha
 * @returns {string}
 */
export function hexToRgba(hex, alpha = 1) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Get the next available color (not yet used by existing subjects)
 * @param {string[]} usedHexColors
 * @returns {{ hex: string, bg: string, text: string, name: string }}
 */
export function getNextAvailableColor(usedHexColors) {
  const available = SUBJECT_COLORS.find(c => !usedHexColors.includes(c.hex));
  return available || SUBJECT_COLORS[0];
}

export { SUBJECT_COLORS };
