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
    this.enabled = true;
    
    if (!this.DOMPurify) {
      console.warn('⚠️ DOMPurify not available, sanitization disabled');
      this.enabled = false;
    } else {
      console.log('✅ DOMPurify loaded - XSS protection enabled');
    }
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

    if (!this.enabled || !this.DOMPurify) {
      // Fallback: Basic sanitization without DOMPurify
      return this._basicSanitize(input);
    }

    // Use DOMPurify with strict text-only config
    const sanitized = this.DOMPurify.sanitize(input, {
      ALLOWED_TAGS: [], // No HTML tags allowed
      ALLOWED_ATTR: [], // No attributes allowed
      KEEP_CONTENT: true // Keep text content
    });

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

    if (!this.enabled || !this.DOMPurify) {
      return this._basicSanitize(input);
    }

    // Use DOMPurify with default config (safe HTML)
    const sanitized = this.DOMPurify.sanitize(input);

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

    if (!this.enabled || !this.DOMPurify) {
      return this._basicSanitize(url);
    }

    // Only allow safe URL schemes
    const sanitized = this.DOMPurify.sanitize(url, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
      ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i
    });

    return sanitized;
  }

  /**
   * Basic sanitization fallback (when DOMPurify not available)
   * @param {string} input - Raw input
   * @returns {string} Basic sanitized input
   */
  _basicSanitize(input) {
    if (!input || typeof input !== 'string') {
      return input;
    }

    // Remove common XSS patterns
    let sanitized = input;

    // Remove script tags
    sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

    // Remove event handlers
    sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
    sanitized = sanitized.replace(/on\w+\s*=\s*[^\s>]*/gi, '');

    // Remove javascript: protocol
    sanitized = sanitized.replace(/javascript:/gi, '');

    // Remove data: protocol (can be used for XSS)
    sanitized = sanitized.replace(/data:text\/html/gi, '');

    // Encode HTML entities
    sanitized = this._escapeHTML(sanitized);

    return sanitized;
  }

  /**
   * Escape HTML entities
   * @param {string} str - String to escape
   * @returns {string} Escaped string
   */
  _escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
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

    return xssPatterns.some(pattern => pattern.test(input));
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
