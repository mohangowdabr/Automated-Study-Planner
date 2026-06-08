// ============================================
// NOTIFICATIONS — Toast & Browser Notifications
// ============================================

import { $, createElement } from '../utils/dom.js';

let toastContainer = null;

/**
 * Initialize toast container
 */
function ensureContainer() {
  if (!toastContainer) {
    toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
      toastContainer = createElement('div', { id: 'toast-container', className: 'toast-container' });
      document.body.appendChild(toastContainer);
    }
  }
}

/**
 * Show a toast notification
 * @param {string} message
 * @param {'success'|'warning'|'danger'|'info'} [type='info']
 * @param {number} [duration=3000]
 */
export function showToast(message, type = 'info', duration = 3000) {
  ensureContainer();

  const icons = {
    success: '✓',
    warning: '⚠',
    danger: '✕',
    info: 'ℹ',
  };

  const toast = createElement('div', { className: `toast ${type}` },
    createElement('span', { className: 'toast-icon' }, icons[type]),
    createElement('span', { className: 'toast-message' }, message),
    createElement('span', {
      className: 'toast-close',
      onClick: () => removeToast(toast),
      innerHTML: '✕'
    })
  );

  toastContainer.appendChild(toast);

  // Auto-remove
  setTimeout(() => removeToast(toast), duration);
}

/**
 * Remove a toast with animation
 * @param {Element} toast
 */
function removeToast(toast) {
  if (!toast.parentNode) return;
  toast.classList.add('removing');
  setTimeout(() => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 300);
}

/**
 * Request browser notification permission
 */
export async function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission();
  }
}

/**
 * Send a browser notification
 * @param {string} title
 * @param {string} body
 */
export function sendBrowserNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: 'favicon.svg',
      badge: 'favicon.svg',
    });
  }
}

/**
 * Play a subtle notification sound
 */
export function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1047, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  } catch (e) {
    // Audio not available
  }
}
