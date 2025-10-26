/**
 * SafeDOM - Safe DOM Manipulation Utility
 *
 * Provides XSS-safe methods for DOM manipulation using DOMPurify.
 * All methods that accept HTML content sanitize it before insertion.
 *
 * @class SafeDOM
 * @version 1.0.0
 */

class SafeDOM {
  /**
   * Initialize SafeDOM with DOMPurify configuration
   * @throws {Error} If DOMPurify is not available
   */
  constructor() {
    if (typeof DOMPurify === 'undefined') {
      throw new Error('❌ SafeDOM requires DOMPurify to be loaded');
    }

    this.purify = DOMPurify;

    // Configure DOMPurify for maximum security
    this.config = {
      ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'span', 'div', 'p', 'br', 'ul', 'ol', 'li', 'code', 'pre'],
      ALLOWED_ATTR: ['href', 'class', 'id', 'title', 'data-*'],
      ALLOW_DATA_ATTR: true,
      KEEP_CONTENT: true,
      RETURN_DOM: false,
      RETURN_DOM_FRAGMENT: false,
      RETURN_DOM_IMPORT: false,
      SANITIZE_DOM: true,
      FORCE_BODY: false
    };

    console.log('✅ SafeDOM initialized with DOMPurify');
  }

  /**
   * Safely set HTML content of an element using DOMPurify
   *
   * @param {HTMLElement} element - Target element
   * @param {string} html - HTML content to sanitize and insert
   * @param {Object} customConfig - Optional custom DOMPurify config
   * @returns {boolean} True if successful, false otherwise
   *
   * @example
   * const safeDOM = new SafeDOM();
   * safeDOM.setHTML(element, '<b>Hello</b> <script>alert("XSS")</script>');
   * // Result: <b>Hello</b> (script tag removed)
   */
  setHTML(element, html, customConfig = null) {
    if (!element || !(element instanceof HTMLElement)) {
      console.error('❌ SafeDOM.setHTML: Invalid element provided');
      return false;
    }

    if (typeof html !== 'string') {
      console.error('❌ SafeDOM.setHTML: HTML content must be a string');
      return false;
    }

    try {
      const config = customConfig || this.config;
      const sanitized = this.purify.sanitize(html, config);
      element.innerHTML = sanitized;

      console.log(`✅ SafeDOM.setHTML: Sanitized and inserted HTML (${html.length} → ${sanitized.length} chars)`);
      return true;
    } catch (error) {
      console.error('❌ SafeDOM.setHTML: Sanitization failed', error);
      return false;
    }
  }

  /**
   * Safely set text content of an element (no HTML parsing)
   * This is the safest method - text is inserted as-is with no interpretation
   *
   * @param {HTMLElement} element - Target element
   * @param {string} text - Text content to insert
   * @returns {boolean} True if successful, false otherwise
   *
   * @example
   * const safeDOM = new SafeDOM();
   * safeDOM.setText(element, '<script>alert("XSS")</script>');
   * // Result: Literal text displayed, not executed
   */
  setText(element, text) {
    if (!element || !(element instanceof HTMLElement)) {
      console.error('❌ SafeDOM.setText: Invalid element provided');
      return false;
    }

    if (text === null || text === undefined) {
      console.warn('⚠️ SafeDOM.setText: Text is null/undefined, setting empty string');
      text = '';
    }

    try {
      element.textContent = String(text);
      console.log(`✅ SafeDOM.setText: Set text content (${String(text).length} chars)`);
      return true;
    } catch (error) {
      console.error('❌ SafeDOM.setText: Failed to set text', error);
      return false;
    }
  }

  /**
   * Create a sanitized element from HTML string
   *
   * @param {string} html - HTML string to convert to element
   * @param {Object} customConfig - Optional custom DOMPurify config
   * @returns {HTMLElement|null} Created element or null on failure
   *
   * @example
   * const safeDOM = new SafeDOM();
   * const div = safeDOM.createElement('<div class="card"><b>Title</b></div>');
   */
  createElement(html, customConfig = null) {
    if (typeof html !== 'string') {
      console.error('❌ SafeDOM.createElement: HTML must be a string');
      return null;
    }

    try {
      const config = customConfig || { ...this.config, RETURN_DOM_FRAGMENT: true };
      const sanitized = this.purify.sanitize(html, config);

      // If RETURN_DOM_FRAGMENT is true, sanitized is a DocumentFragment
      if (sanitized instanceof DocumentFragment) {
        const wrapper = document.createElement('div');
        wrapper.appendChild(sanitized);
        console.log('✅ SafeDOM.createElement: Created element from fragment');
        return wrapper.firstElementChild;
      }

      // Otherwise, sanitized is a string - parse it
      const temp = document.createElement('div');
      temp.innerHTML = sanitized;
      console.log('✅ SafeDOM.createElement: Created element from HTML string');
      return temp.firstElementChild;
    } catch (error) {
      console.error('❌ SafeDOM.createElement: Failed to create element', error);
      return null;
    }
  }

  /**
   * Safely append sanitized HTML to an element
   *
   * @param {HTMLElement} element - Target element
   * @param {string} html - HTML to sanitize and append
   * @param {Object} customConfig - Optional custom DOMPurify config
   * @returns {boolean} True if successful, false otherwise
   */
  appendHTML(element, html, customConfig = null) {
    if (!element || !(element instanceof HTMLElement)) {
      console.error('❌ SafeDOM.appendHTML: Invalid element provided');
      return false;
    }

    try {
      const newElement = this.createElement(html, customConfig);
      if (newElement) {
        element.appendChild(newElement);
        console.log('✅ SafeDOM.appendHTML: Appended sanitized element');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ SafeDOM.appendHTML: Failed to append', error);
      return false;
    }
  }

  /**
   * Safely prepend sanitized HTML to an element
   *
   * @param {HTMLElement} element - Target element
   * @param {string} html - HTML to sanitize and prepend
   * @param {Object} customConfig - Optional custom DOMPurify config
   * @returns {boolean} True if successful, false otherwise
   */
  prependHTML(element, html, customConfig = null) {
    if (!element || !(element instanceof HTMLElement)) {
      console.error('❌ SafeDOM.prependHTML: Invalid element provided');
      return false;
    }

    try {
      const newElement = this.createElement(html, customConfig);
      if (newElement) {
        element.insertBefore(newElement, element.firstChild);
        console.log('✅ SafeDOM.prependHTML: Prepended sanitized element');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ SafeDOM.prependHTML: Failed to prepend', error);
      return false;
    }
  }

  /**
   * Clear all content from an element safely
   *
   * @param {HTMLElement} element - Element to clear
   * @returns {boolean} True if successful, false otherwise
   */
  clear(element) {
    if (!element || !(element instanceof HTMLElement)) {
      console.error('❌ SafeDOM.clear: Invalid element provided');
      return false;
    }

    try {
      // Use textContent for fastest clearing
      element.textContent = '';
      console.log('✅ SafeDOM.clear: Cleared element content');
      return true;
    } catch (error) {
      console.error('❌ SafeDOM.clear: Failed to clear', error);
      return false;
    }
  }

  /**
   * Create a safe element with attributes
   *
   * @param {string} tagName - Element tag name
   * @param {Object} attributes - Key-value pairs of attributes
   * @param {string} content - Text or HTML content
   * @param {boolean} isHTML - If true, content is treated as HTML and sanitized
   * @returns {HTMLElement|null} Created element or null on failure
   *
   * @example
   * const safeDOM = new SafeDOM();
   * const link = safeDOM.createSafeElement('a',
   *   { href: '/page', class: 'link' },
   *   'Click here',
   *   false
   * );
   */
  createSafeElement(tagName, attributes = {}, content = '', isHTML = false) {
    try {
      const element = document.createElement(tagName);

      // Set attributes safely
      for (const [key, value] of Object.entries(attributes)) {
        if (key === 'href' || key === 'src') {
          // Validate URLs for href and src
          if (this._isValidURL(value)) {
            element.setAttribute(key, value);
          } else {
            console.warn(`⚠️ SafeDOM.createSafeElement: Invalid URL for ${key}: ${value}`);
          }
        } else if (key.startsWith('on')) {
          // Never allow event handler attributes
          console.warn(`⚠️ SafeDOM.createSafeElement: Blocked event handler: ${key}`);
        } else {
          element.setAttribute(key, String(value));
        }
      }

      // Set content
      if (content) {
        if (isHTML) {
          this.setHTML(element, content);
        } else {
          this.setText(element, content);
        }
      }

      console.log(`✅ SafeDOM.createSafeElement: Created <${tagName}> element`);
      return element;
    } catch (error) {
      console.error('❌ SafeDOM.createSafeElement: Failed to create element', error);
      return null;
    }
  }

  /**
   * Validate URL to prevent javascript: and data: URIs
   *
   * @private
   * @param {string} url - URL to validate
   * @returns {boolean} True if URL is safe
   */
  _isValidURL(url) {
    if (!url || typeof url !== 'string') {
      return false;
    }

    const urlLower = url.toLowerCase().trim();

    // Block dangerous protocols
    const blockedProtocols = ['javascript:', 'data:', 'vbscript:', 'file:'];
    for (const protocol of blockedProtocols) {
      if (urlLower.startsWith(protocol)) {
        return false;
      }
    }

    // Allow http, https, relative URLs, and chrome-extension
    return (
      urlLower.startsWith('http://') ||
      urlLower.startsWith('https://') ||
      urlLower.startsWith('chrome-extension://') ||
      urlLower.startsWith('/') ||
      urlLower.startsWith('./') ||
      urlLower.startsWith('../') ||
      urlLower.startsWith('#')
    );
  }

  /**
   * Sanitize a string without inserting it into DOM
   * Useful for preparing data before storage or transmission
   *
   * @param {string} html - HTML string to sanitize
   * @param {Object} customConfig - Optional custom DOMPurify config
   * @returns {string} Sanitized HTML string
   */
  sanitize(html, customConfig = null) {
    if (typeof html !== 'string') {
      console.warn('⚠️ SafeDOM.sanitize: Input is not a string, returning empty string');
      return '';
    }

    try {
      const config = customConfig || this.config;
      const sanitized = this.purify.sanitize(html, config);
      console.log(`✅ SafeDOM.sanitize: Sanitized string (${html.length} → ${sanitized.length} chars)`);
      return sanitized;
    } catch (error) {
      console.error('❌ SafeDOM.sanitize: Sanitization failed', error);
      return '';
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SafeDOM;
}
