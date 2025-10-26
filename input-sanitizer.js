/**
 * Input Sanitizer - ISSUE #3 FIX
 *
 * Provides XSS protection by sanitizing all user input before filling form fields
 * Uses DOMPurify library for secure HTML sanitization
 *
 * Security improvement: Prevents XSS attacks via malicious field data
 */

class InputSanitizer {
  constructor() {
    this.DOMPurify = typeof window !== 'undefined' && window.DOMPurify ? window.DOMPurify : null;
    
    // SECURITY FIX: DOMPurify is now REQUIRED - no graceful degradation
    if (!this.DOMPurify) {
      const errorMessage = 
        '🚨 CRITICAL SECURITY ERROR: DOMPurify is not available. ' +
        'Extension cannot run without XSS protection. ' +
        'Please reload the page or reinstall the extension.';
      
      console.error(errorMessage);
      
      // Show user-visible error
      if (typeof document !== 'undefined') {
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
          position: fixed; top: 0; left: 0; width: 100%; 
          background: #ff4444; color: white; padding: 15px; 
          text-align: center; font-weight: bold; z-index: 99999;
        `;
        errorDiv.textContent = 'Security Error: Extension cannot start without required security library.';
        document.body?.appendChild(errorDiv);
      }
      
      // Throw error to halt extension initialization
      throw new Error('DOMPurify dependency missing - extension cannot start safely');
    }

    this.enabled = true;
    console.log('✅ DOMPurify loaded - XSS protection enabled');
  }

  /**
   * Sanitize text input (removes all HTML tags and scripts)
   * @param {string} input - Raw input string
   * @returns {string} Sanitized string
   */
  sanitizeText(input) {
    if (!input || typeof input !== 'string') {
      return input;
    }

    // SECURITY FIX: Always check DOMPurify availability
    if (!this.DOMPurify || !this.enabled) {
      throw new Error('Cannot sanitize input: DOMPurify not available');
    }

    // Use DOMPurify with strict text-only config
    const sanitized = this.DOMPurify.sanitize(input, {
      ALLOWED_TAGS: [], // No HTML tags allowed
      ALLOWED_ATTR: [], // No attributes allowed
      KEEP_CONTENT: true // Keep text content
    });

    this._logSanitization(input, sanitized);
    return sanitized;
  }

  /**
   * Sanitize HTML input (allows safe HTML tags)
   * @param {string} input - Raw HTML string
   * @returns {string} Sanitized HTML
   */
  sanitizeHTML(input) {
    if (!input || typeof input !== 'string') {
      return input;
    }

    // SECURITY FIX: Always check DOMPurify availability
    if (!this.DOMPurify || !this.enabled) {
      throw new Error('Cannot sanitize HTML: DOMPurify not available');
    }

    // Use DOMPurify with default config (safe HTML)
    const sanitized = this.DOMPurify.sanitize(input);
    this._logSanitization(input, sanitized);
    return sanitized;
  }

  /**
   * Sanitize URL input
   * @param {string} url - Raw URL string
   * @returns {string} Sanitized URL
   */
  sanitizeURL(url) {
    if (!url || typeof url !== 'string') {
      return url;
    }

    // SECURITY FIX: Always check DOMPurify availability
    if (!this.DOMPurify || !this.enabled) {
      throw new Error('Cannot sanitize URL: DOMPurify not available');
    }

    // Only allow safe URL schemes
    const sanitized = this.DOMPurify.sanitize(url, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
      ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i
    });

    this._logSanitization(url, sanitized);
    return sanitized;
  }

  /**
   * Check if input contains potential XSS
   * @param {string} input - Input to check
   * @returns {boolean} True if suspicious patterns detected
   */
  containsXSS(input) {
    if (!input || typeof input !== 'string') {
      return false;
    }

    const xssPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /<iframe/i,
      /<object/i,
      /<embed/i,
      /onerror\s*=/i,
      /onload\s*=/i
    ];

    return xssPatterns.some((pattern) => pattern.test(input));
  }

  /**
   * Log sanitization event
   * @param {string} original - Original input
   * @param {string} sanitized - Sanitized output
   */
  _logSanitization(original, sanitized) {
    if (original !== sanitized) {
      console.warn('🔒 XSS Protection: Input was sanitized', {
        original: original.substring(0, 100),
        sanitized: sanitized.substring(0, 100)
      });
    }
  }

  /**
   * Sanitize form field value based on type
   * @param {string} value - Value to sanitize
   * @param {string} fieldType - Type of field (text, url, email, etc.)
   * @returns {string} Sanitized value
   */
  sanitizeFieldValue(value, fieldType = 'text') {
    if (!value || typeof value !== 'string') {
      return value;
    }

    // Check for XSS first
    if (this.containsXSS(value)) {
      console.warn('⚠️ Potential XSS detected in field value');
    }

    // Sanitize based on field type
    switch (fieldType.toLowerCase()) {
      case 'url':
        return this.sanitizeURL(value);
      case 'email':
      case 'tel':
      case 'number':
      case 'text':
      case 'password':
      case 'search':
      default:
        return this.sanitizeText(value);
    }
  }

  /**
   * Enable/disable sanitization
   * @param {boolean} enabled - Enable flag
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    console.log(`🔒 Input sanitization ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Get sanitizer status
   * @returns {Object} Status object
   */
  getStatus() {
    return {
      enabled: this.enabled,
      DOMPurifyAvailable: !!this.DOMPurify,
      version: this.DOMPurify ? this.DOMPurify.version : null
    };
  }
}

// Create global instance
if (typeof window !== 'undefined') {
  window.inputSanitizer = new InputSanitizer();
}
