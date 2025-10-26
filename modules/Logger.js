/**
 * Logger Module - Configurable logging system
 * Supports log levels, module filtering, and production mode
 *
 * Usage:
 *   const logger = new Logger('ModuleName');
 *   logger.debug('Debug message', data);
 *   logger.info('Info message');
 *   logger.warn('Warning message');
 *   logger.error('Error message', error);
 *   logger.success('Success message');
 */

class Logger {
  constructor(moduleName = 'Default') {
    this.moduleName = moduleName;
    this.currentLevel = Logger.LEVELS.INFO;
    this.enabled = true;
    this.persistLogs = false;
    this.logBuffer = [];
    this.maxBufferSize = 50;
    this.maxStoredLogs = 500;

    // Load settings from storage
    this.loadSettings();
  }

  /**
   * Load logger settings from storage
   */
  async loadSettings() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const settings = await chrome.storage.local.get(['logLevel', 'loggingEnabled', 'persistLogs']);
        this.currentLevel = settings.logLevel ?? Logger.LEVELS.INFO;
        this.enabled = settings.loggingEnabled ?? true;
        this.persistLogs = settings.persistLogs ?? false;
      }
    } catch (error) {
      // Fallback to defaults if storage unavailable
      console.warn('Logger: Could not load settings from storage', error);
    }
  }

  /**
   * Set global log level for all logger instances
   */
  static async setGlobalLevel(level) {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ logLevel: level });
    }
  }

  /**
   * Disable logging globally
   */
  static async disable() {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ loggingEnabled: false });
    }
  }

  /**
   * Enable logging globally
   */
  static async enable() {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ loggingEnabled: true });
    }
  }

  /**
   * Debug level logging (most verbose)
   */
  debug(message, ...args) {
    this._log(Logger.LEVELS.DEBUG, '🔍', message, args);
  }

  /**
   * Info level logging (default)
   */
  info(message, ...args) {
    this._log(Logger.LEVELS.INFO, 'ℹ️', message, args);
  }

  /**
   * Warning level logging
   */
  warn(message, ...args) {
    this._log(Logger.LEVELS.WARN, '⚠️', message, args);
  }

  /**
   * Error level logging (always shown unless disabled)
   */
  error(message, ...args) {
    this._log(Logger.LEVELS.ERROR, '❌', message, args);
  }

  /**
   * Success logging (info level with success emoji)
   */
  success(message, ...args) {
    this._log(Logger.LEVELS.INFO, '✅', message, args);
  }

  /**
   * Internal logging method
   * @private
   */
  _log(level, emoji, message, args) {
    if (!this.enabled || level < this.currentLevel) {
      return;
    }

    const timestamp = new Date().toISOString().split('T')[1].split('.')[0]; // HH:MM:SS
    const prefix = `[${timestamp}] ${emoji} [${this.moduleName}]`;
    const fullMessage = `${prefix} ${message}`;

    // Console output based on level
    switch (level) {
      case Logger.LEVELS.DEBUG:
        console.debug(fullMessage, ...args);
        break;
      case Logger.LEVELS.WARN:
        console.warn(fullMessage, ...args);
        break;
      case Logger.LEVELS.ERROR:
        console.error(fullMessage, ...args);
        break;
      default:
        console.log(fullMessage, ...args);
    }

    // Persist critical logs (warnings and errors)
    if (this.persistLogs && level >= Logger.LEVELS.WARN) {
      this._persistLog({ level, message, args, timestamp: new Date().toISOString() });
    }
  }

  /**
   * Add log entry to buffer for persistence
   * @private
   */
  async _persistLog(logEntry) {
    this.logBuffer.push(logEntry);

    // Flush when buffer is full
    if (this.logBuffer.length >= this.maxBufferSize) {
      await this._flushLogs();
    }
  }

  /**
   * Flush log buffer to storage
   * @private
   */
  async _flushLogs() {
    if (this.logBuffer.length === 0) {
      return;
    }

    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const existing = await chrome.storage.local.get('errorLogs');
        const logs = existing.errorLogs || [];

        // Add new logs
        logs.push(...this.logBuffer);

        // Keep only last N logs
        const trimmed = logs.slice(-this.maxStoredLogs);

        await chrome.storage.local.set({ errorLogs: trimmed });
        this.logBuffer = [];
      }
    } catch (error) {
      console.error('Logger: Failed to persist logs:', error);
    }
  }

  /**
   * Get stored logs
   */
  static async getStoredLogs() {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const result = await chrome.storage.local.get('errorLogs');
      return result.errorLogs || [];
    }
    return [];
  }

  /**
   * Clear stored logs
   */
  static async clearStoredLogs() {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.remove('errorLogs');
    }
  }

  /**
   * Export logs as JSON
   */
  static async exportLogs() {
    const logs = await Logger.getStoredLogs();
    return JSON.stringify(logs, null, 2);
  }
}
// Static log levels
Logger.LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  NONE: 4
};

// Export for use in other modules
if (typeof window !== 'undefined') {
  window.Logger = Logger;
}

// For Node.js/testing environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Logger;
}
