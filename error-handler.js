/**
 * Error Handler - ISSUE #4 FIX
 *
 * Provides centralized error handling and recovery for the extension
 * Tracks error rates, logs errors, and provides user-facing messages
 *
 * Features:
 * - Structured error logging
 * - Error recovery mechanisms
 * - User-facing error messages
 * - Error rate tracking with chrome.storage
 * - Error boundaries for graceful degradation
 */

class ErrorHandler {
  constructor() {
    this.errorLog = [];
    this.maxLogSize = 100;
    this.errorCounts = {};
    this.lastErrorTime = {};
    this.storageKey = 'errorTracking';
    this._saveTimeout = null; // Track timeout for cleanup

    // Error severity levels
    this.SEVERITY = {
      LOW: 'low',
      MEDIUM: 'medium',
      HIGH: 'high',
      CRITICAL: 'critical'
    };

    // Initialize
    this.loadErrorStats();
    console.log('✅ Error Handler initialized');
  }

  /**
   * Handle an error with structured logging and recovery
   * @param {Error|string} error - Error object or message
   * @param {Object} context - Additional context
   * @returns {Object} Error details and recovery suggestion
   */
  handle(error, context = {}) {
    const errorDetails = this._createErrorDetails(error, context);

    // Log the error
    this._logError(errorDetails);

    // Track error statistics
    this._trackError(errorDetails);

    // Determine user-facing message
    const userMessage = this._getUserMessage(errorDetails);

    // Determine recovery action
    const recovery = this._getRecoveryAction(errorDetails);

    // Log to console with appropriate level
    this._consoleLog(errorDetails);

    return {
      error: errorDetails,
      userMessage,
      recovery,
      canRecover: recovery !== null
    };
  }

  /**
   * Create structured error details object
   * @private
   */
  _createErrorDetails(error, context) {
    const timestamp = new Date().toISOString();

    let message, stack, name;
    if (error instanceof Error) {
      message = error.message;
      stack = error.stack;
      name = error.name;
    } else {
      message = String(error);
      stack = new Error().stack;
      name = 'CustomError';
    }

    // Determine severity
    const severity = this._determineSeverity(error, context);

    return {
      timestamp,
      name,
      message,
      stack,
      severity,
      context,
      id: this._generateErrorId()
    };
  }

  /**
   * Determine error severity
   * @private
   */
  _determineSeverity(error, context) {
    const message = error.message || String(error);

    // Critical errors
    if (message.includes('storage') || message.includes('initialization') || context.critical === true) {
      return this.SEVERITY.CRITICAL;
    }

    // High severity
    if (message.includes('security') || message.includes('XSS') || message.includes('permission')) {
      return this.SEVERITY.HIGH;
    }

    // Medium severity
    if (message.includes('field') || message.includes('selector') || message.includes('validation')) {
      return this.SEVERITY.MEDIUM;
    }

    // Low severity (default)
    return this.SEVERITY.LOW;
  }

  /**
   * Log error to internal log
   * @private
   */
  _logError(errorDetails) {
    this.errorLog.unshift(errorDetails);

    // Limit log size
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(0, this.maxLogSize);
    }
  }

  /**
   * Track error statistics
   * @private
   */
  _trackError(errorDetails) {
    const errorType = errorDetails.name;

    // Increment count
    this.errorCounts[errorType] = (this.errorCounts[errorType] || 0) + 1;

    // Update last occurrence time
    this.lastErrorTime[errorType] = errorDetails.timestamp;

    // Persist to storage (debounced)
    this._saveErrorStats();
  }

  /**
   * Get user-facing error message
   * @private
   */
  _getUserMessage(errorDetails) {
    const { severity, message } = errorDetails;

    // Critical errors
    if (severity === this.SEVERITY.CRITICAL) {
      return 'A critical error occurred. Please reload the extension.';
    }

    // High severity
    if (severity === this.SEVERITY.HIGH) {
      return 'An important error occurred. Some features may not work correctly.';
    }

    // Medium severity
    if (severity === this.SEVERITY.MEDIUM) {
      if (message.includes('field')) {
        return 'Some form fields could not be filled. Please check the form.';
      }
      return 'An error occurred while processing the form.';
    }

    // Low severity
    return 'A minor issue occurred. You can continue using the extension.';
  }

  /**
   * Get recovery action suggestion
   * @private
   */
  _getRecoveryAction(errorDetails) {
    const { message, severity } = errorDetails;

    // Storage errors
    if (message.includes('storage')) {
      return {
        action: 'reload_extension',
        description: 'Reload the extension to reinitialize storage',
        automatic: false
      };
    }

    // Initialization errors
    if (message.includes('initialization')) {
      return {
        action: 'retry_init',
        description: 'Retry initialization',
        automatic: true
      };
    }

    // Field errors (can continue)
    if (message.includes('field') || message.includes('selector')) {
      return {
        action: 'skip_field',
        description: 'Skip this field and continue',
        automatic: true
      };
    }

    // Security errors (stop processing)
    if (severity === this.SEVERITY.HIGH) {
      return {
        action: 'stop_processing',
        description: 'Stop current operation for security',
        automatic: true
      };
    }

    return null;
  }

  /**
   * Log to console with appropriate level
   * @private
   */
  _consoleLog(errorDetails) {
    const { severity, message, stack, context } = errorDetails;

    const logMessage = `[${severity.toUpperCase()}] ${message}`;

    switch (severity) {
      case this.SEVERITY.CRITICAL:
      case this.SEVERITY.HIGH:
        console.error(logMessage, { context, stack });
        break;
      case this.SEVERITY.MEDIUM:
        console.warn(logMessage, { context });
        break;
      case this.SEVERITY.LOW:
        console.log(logMessage, { context });
        break;
    }
  }

  /**
   * Generate unique error ID using crypto.randomUUID()
   * Falls back to secure random if crypto API not available
   * @private
   */
  _generateErrorId() {
    try {
      // Use crypto.randomUUID() for true random IDs (preferred)
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return `err_${Date.now()}_${crypto.randomUUID()}`;
      }
      // Fallback: Use crypto.getRandomValues() for secure random
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const array = new Uint32Array(2);
        crypto.getRandomValues(array);
        return `err_${Date.now()}_${array[0].toString(36)}_${array[1].toString(36)}`;
      }
      // Last resort fallback (should rarely happen in modern browsers/extensions)
      console.warn('⚠️ crypto API not available, using Date-based ID');
      return `err_${Date.now()}_${performance.now().toString(36).replace('.', '')}`;
    } catch (error) {
      // Ultimate fallback if everything fails
      console.error('❌ Failed to generate secure error ID:', error);
      return `err_${Date.now()}_fallback`;
    }
  }

  /**
   * Save error statistics to storage (debounced)
   * @private
   */
  _saveErrorStats() {
    // Debounce - only save every 5 seconds
    if (this._saveTimeout) {
      clearTimeout(this._saveTimeout);
    }

    this._saveTimeout = setTimeout(() => {
      const stats = {
        counts: this.errorCounts,
        lastErrors: this.lastErrorTime,
        lastUpdated: new Date().toISOString()
      };

      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.set({ [this.storageKey]: stats }, () => {
          console.log('📊 Error statistics saved');
        });
      }
    }, 5000);
  }

  /**
   * Load error statistics from storage
   */
  async loadErrorStats() {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      return;
    }

    return new Promise((resolve) => {
      chrome.storage.local.get([this.storageKey], (result) => {
        if (result[this.storageKey]) {
          const stats = result[this.storageKey];
          this.errorCounts = stats.counts || {};
          this.lastErrorTime = stats.lastErrors || {};
          console.log('📊 Error statistics loaded');
        }
        resolve();
      });
    });
  }

  /**
   * Get error statistics
   * @returns {Object} Error statistics
   */
  getStats() {
    return {
      totalErrors: this.errorLog.length,
      errorCounts: { ...this.errorCounts },
      lastErrors: { ...this.lastErrorTime },
      recentErrors: this.errorLog.slice(0, 10)
    };
  }

  /**
   * Get errors by severity
   * @param {string} severity - Severity level
   * @returns {Array} Filtered errors
   */
  getErrorsBySeverity(severity) {
    return this.errorLog.filter((err) => err.severity === severity);
  }

  /**
   * Clear error log
   */
  clearLog() {
    this.errorLog = [];
    console.log('🧹 Error log cleared');
  }

  /**
   * Clear error statistics
   */
  clearStats() {
    this.errorCounts = {};
    this.lastErrorTime = {};

    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.remove([this.storageKey], () => {
        console.log('🧹 Error statistics cleared');
      });
    }
  }

  /**
   * Wrap an async function with error handling
   * @param {Function} fn - Async function to wrap
   * @param {Object} context - Context for error handling
   * @returns {Function} Wrapped function
   */
  wrap(fn, context = {}) {
    return async (...args) => {
      try {
        return await fn(...args);
      } catch (error) {
        const result = this.handle(error, context);

        // Auto-recover if possible
        if (result.canRecover && result.recovery.automatic) {
          console.log(`🔄 Auto-recovering: ${result.recovery.action}`);

          switch (result.recovery.action) {
            case 'retry_init':
              // Could implement retry logic here
              break;
            case 'skip_field':
              // Field error - can continue
              return null;
            case 'stop_processing':
              // Security error - stop
              throw error;
          }
        }

        throw error;
      }
    };
  }

  /**
   * Create an error boundary for a code block
   * @param {Function} fn - Function to execute in boundary
   * @param {Object} options - Boundary options
   * @returns {Promise} Result or fallback
   */
  async boundary(fn, options = {}) {
    const { fallback = null, onError = null, context = {} } = options;

    try {
      return await fn();
    } catch (error) {
      const result = this.handle(error, context);

      // Call custom error handler if provided
      if (onError) {
        await onError(result);
      }

      // Return fallback value
      return fallback;
    }
  }

  /**
   * Cleanup method - clears pending timeouts
   * Should be called when page unloads or extension is disabled
   */
  cleanup() {
    if (this._saveTimeout) {
      clearTimeout(this._saveTimeout);
      this._saveTimeout = null;
      console.log('🧹 Error handler cleanup: cleared pending timeout');
    }
  }
}

// Create global instance
if (typeof window !== 'undefined') {
  window.errorHandler = new ErrorHandler();

  // Add cleanup on page unload to prevent memory leaks
  window.addEventListener('beforeunload', () => {
    if (window.errorHandler && typeof window.errorHandler.cleanup === 'function') {
      window.errorHandler.cleanup();
    }
  });
}
