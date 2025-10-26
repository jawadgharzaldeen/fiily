/**
 * Advanced Element Selector System
 * Inspired by Dhruv-Techapps/auto-clicker-auto-fill patterns
 * 
 * Features:
 * - XPath support with fallback strategies
 * - Multiple selector types (id::, Selector::, ClassName::, Name::)
 * - Iframe support and cross-frame detection
 * - Retry mechanisms with configurable timeouts
 * - Element waiting with dynamic retries
 */

class AdvancedElementSelector {
  constructor(options = {}) {
    this.config = {
      retryAttempts: options.retryAttempts || 3,
      retryInterval: options.retryInterval || 1000,
      checkIframes: options.checkIframes || true,
      iframeFirst: options.iframeFirst || false,
      elementWaitTimeout: options.elementWaitTimeout || 10000,
      ...options
    };

    this.iframeCache = new Map();
    this.selectorCache = new Map();
  }

  /**
   * Main element finding method with multiple strategies
   * @param {string} elementFinder - Selector string with optional prefix
   * @param {Object} options - Override options for this search
   * @returns {Promise<HTMLElement[]>} Found elements
   */
  async getElements(elementFinder, options = {}) {
    const config = { ...this.config, ...options };
    
    try {
      // Check cache first
      const cacheKey = `${elementFinder}-${JSON.stringify(config)}`;
      if (this.selectorCache.has(cacheKey)) {
        const cached = this.selectorCache.get(cacheKey);
        if (this._validateElements(cached)) {
          return cached;
        }
        this.selectorCache.delete(cacheKey);
      }

      let elements = [];

      // Strategy 1: Try main document first (unless iframe-first is enabled)
      if (!config.iframeFirst) {
        elements = await this._findInMain(elementFinder, config);
      }

      // Strategy 2: Try iframes if main failed or iframe-first is enabled
      if ((!elements || elements.length === 0) && config.checkIframes) {
        elements = await this._findInIframes(elementFinder, config);
      }

      // Strategy 3: Try main document if iframe search failed and iframe-first was used
      if ((!elements || elements.length === 0) && config.iframeFirst) {
        elements = await this._findInMain(elementFinder, config);
      }

      // Strategy 4: Retry with relaxed selectors if nothing found
      if (!elements || elements.length === 0) {
        elements = await this._findWithRelaxedSelectors(elementFinder, config);
      }

      // Cache valid results
      if (elements && elements.length > 0) {
        this.selectorCache.set(cacheKey, elements);
        // Clear cache after reasonable time
        setTimeout(() => this.selectorCache.delete(cacheKey), 30000);
      }

      return elements || [];
    } catch (error) {
      console.error('🔍 Element finding error:', error);
      return [];
    }
  }

  /**
   * Find elements in main document with retry logic
   */
  async _findInMain(elementFinder, config) {
    for (let attempt = 0; attempt < config.retryAttempts; attempt++) {
      try {
        const elements = this._parseAndFind(elementFinder, document);
        if (elements && elements.length > 0) {
          return Array.from(elements);
        }

        if (attempt < config.retryAttempts - 1) {
          await this._sleep(config.retryInterval);
        }
      } catch (error) {
        console.warn(`🔍 Main search attempt ${attempt + 1} failed:`, error);
      }
    }
    return [];
  }

  /**
   * Find elements in iframes with caching
   */
  async _findInIframes(elementFinder, config) {
    const iframes = this._getAllIframes();
    const results = [];

    for (const iframe of iframes) {
      try {
        const iframeDoc = this._getIframeDocument(iframe);
        if (!iframeDoc) continue;

        for (let attempt = 0; attempt < config.retryAttempts; attempt++) {
          try {
            const elements = this._parseAndFind(elementFinder, iframeDoc);
            if (elements && elements.length > 0) {
              results.push(...Array.from(elements));
              break; // Found in this iframe, move to next
            }

            if (attempt < config.retryAttempts - 1) {
              await this._sleep(config.retryInterval);
            }
          } catch (error) {
            console.warn(`🔍 Iframe search attempt ${attempt + 1} failed:`, error);
          }
        }
      } catch (error) {
        console.warn('🔍 Iframe access error:', error);
      }
    }

    return results;
  }

  /**
   * Parse selector string and find elements using appropriate method
   * Supports multiple selector types based on prefix
   */
  _parseAndFind(elementFinder, doc = document) {
    const finder = elementFinder.trim();

    // XPath selector (starts with // or / or xpath:)
    if (/^(\/\/|\/|xpath:)/i.test(finder)) {
      return this._findByXPath(finder.replace(/^xpath:/i, ''), doc);
    }

    // ID selector (starts with id:: or #)
    if (/^(id::|#)/i.test(finder)) {
      const id = finder.replace(/^(id::|#)/i, '');
      const element = doc.getElementById(id);
      return element ? [element] : [];
    }

    // CSS Selector (starts with Selector::)
    if (/^Selector::/i.test(finder)) {
      const selector = finder.replace(/^Selector::/i, '');
      return doc.querySelectorAll(selector);
    }

    // Class name selector (starts with ClassName::)
    if (/^ClassName::/i.test(finder)) {
      const className = finder.replace(/^ClassName::/i, '');
      return doc.getElementsByClassName(className);
    }

    // Name attribute selector (starts with Name::)
    if (/^Name::/i.test(finder)) {
      const name = finder.replace(/^Name::/i, '');
      return doc.getElementsByName(name);
    }

    // Tag name selector (starts with TagName::)
    if (/^TagName::/i.test(finder)) {
      const tagName = finder.replace(/^TagName::/i, '');
      return doc.getElementsByTagName(tagName);
    }

    // Default: treat as CSS selector
    try {
      return doc.querySelectorAll(finder);
    } catch (error) {
      console.warn('🔍 CSS selector failed, trying as XPath:', finder);
      return this._findByXPath(finder, doc);
    }
  }

  /**
   * Find elements using XPath with error handling
   */
  _findByXPath(xpath, doc = document) {
    try {
      const result = doc.evaluate(
        xpath,
        doc,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );

      const elements = [];
      for (let i = 0; i < result.snapshotLength; i++) {
        elements.push(result.snapshotItem(i));
      }
      return elements;
    } catch (error) {
      console.warn('🔍 XPath evaluation failed:', xpath, error);
      return [];
    }
  }

  /**
   * Try relaxed selector strategies when strict matching fails
   */
  async _findWithRelaxedSelectors(elementFinder, config) {
    const relaxedStrategies = [
      // Remove attribute constraints
      (selector) => selector.replace(/\[[^\]]*\]/g, ''),
      // Try partial class matching
      (selector) => selector.replace(/\./g, '[class*="').replace(/([^"]+)"?\]/g, '$1"]'),
      // Try partial ID matching
      (selector) => selector.replace(/#([^#\s]+)/g, '[id*="$1"]'),
      // Remove pseudo-selectors
      (selector) => selector.replace(/:([^:\s]+)/g, ''),
    ];

    for (const strategy of relaxedStrategies) {
      try {
        const relaxedSelector = strategy(elementFinder);
        if (relaxedSelector !== elementFinder) {
          console.log('🔍 Trying relaxed selector:', relaxedSelector);
          const elements = await this._findInMain(relaxedSelector, { ...config, retryAttempts: 1 });
          if (elements && elements.length > 0) {
            return elements;
          }
        }
      } catch (error) {
        console.warn('🔍 Relaxed strategy failed:', error);
      }
    }

    return [];
  }

  /**
   * Get all accessible iframes on the page
   */
  _getAllIframes() {
    const iframes = [];
    
    // Get direct iframes
    document.querySelectorAll('iframe').forEach(iframe => {
      iframes.push(iframe);
    });

    // Get nested iframes (recursively)
    const checkNestedIframes = (doc) => {
      try {
        doc.querySelectorAll('iframe').forEach(iframe => {
          const iframeDoc = this._getIframeDocument(iframe);
          if (iframeDoc) {
            iframes.push(iframe);
            checkNestedIframes(iframeDoc);
          }
        });
      } catch (error) {
        // Cross-origin iframe, skip
      }
    };

    checkNestedIframes(document);
    return iframes;
  }

  /**
   * Safely get iframe document
   */
  _getIframeDocument(iframe) {
    try {
      return iframe.contentDocument || iframe.contentWindow?.document;
    } catch (error) {
      // Cross-origin iframe
      return null;
    }
  }

  /**
   * Validate that elements are still in DOM
   */
  _validateElements(elements) {
    if (!elements || !Array.isArray(elements)) return false;
    return elements.every(el => el && el.isConnected);
  }

  /**
   * Wait for elements to appear with timeout
   */
  async waitForElements(elementFinder, options = {}) {
    const config = { ...this.config, ...options };
    const startTime = Date.now();

    while (Date.now() - startTime < config.elementWaitTimeout) {
      const elements = await this.getElements(elementFinder, { 
        ...config, 
        retryAttempts: 1 
      });
      
      if (elements && elements.length > 0) {
        return elements;
      }

      await this._sleep(Math.min(config.retryInterval, 500));
    }

    throw new Error(`Elements not found within timeout: ${elementFinder}`);
  }

  /**
   * Clear all caches
   */
  clearCache() {
    this.selectorCache.clear();
    this.iframeCache.clear();
  }

  /**
   * Get statistics about cached selectors
   */
  getCacheStats() {
    return {
      selectorCacheSize: this.selectorCache.size,
      iframeCacheSize: this.iframeCache.size
    };
  }

  /**
   * Sleep utility
   */
  async _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

console.log('✅ AdvancedElementSelector module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AdvancedElementSelector };
}