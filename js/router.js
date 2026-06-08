// ============================================
// ROUTER — Hash-based SPA Router
// ============================================

class Router {
  constructor() {
    this._routes = new Map();
    this._currentRoute = '';
    this._onChangeCallbacks = [];

    window.addEventListener('hashchange', () => this._handleRoute());
    window.addEventListener('load', () => this._handleRoute());
  }

  /**
   * Register a route
   * @param {string} path - e.g. 'dashboard', 'calendar'
   * @param {Function} handler - called when route is active
   */
  register(path, handler) {
    this._routes.set(path, handler);
  }

  /**
   * Navigate to a route
   * @param {string} path
   */
  navigate(path) {
    window.location.hash = path;
  }

  /**
   * Get current route path
   * @returns {string}
   */
  get current() {
    return this._currentRoute;
  }

  /**
   * Listen for route changes
   * @param {Function} callback
   */
  onChange(callback) {
    this._onChangeCallbacks.push(callback);
  }

  /**
   * Handle route change
   * @private
   */
  _handleRoute() {
    const hash = window.location.hash.slice(1) || 'dashboard';
    const path = hash.split('?')[0];

    if (path === this._currentRoute) return;
    this._currentRoute = path;

    const handler = this._routes.get(path);
    if (handler) {
      handler();
    } else {
      // Fallback to dashboard
      this.navigate('dashboard');
      return;
    }

    this._onChangeCallbacks.forEach(cb => cb(path));
  }

  /**
   * Initialize with default route if none set
   */
  init() {
    if (!window.location.hash) {
      window.location.hash = 'dashboard';
    } else {
      this._handleRoute();
    }
  }
}

export const router = new Router();
