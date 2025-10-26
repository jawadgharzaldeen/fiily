/**
 * Advanced DOM Path Generator - Inspired by ACF Extension
 * Generates robust XPath and CSS selectors for reliable element targeting
 */

class DOMPathGenerator {
  constructor() {
    this.utils = new DOMPathUtils();
  }

  /**
   * Generate multiple selector strategies for an element
   */
  generateSelectors(element) {
    if (!element || !element.ownerDocument) {
      throw new Error('Invalid element provided');
    }

    return {
      xpath: this.generateXPath(element),
      css: this.generateCSSPath(element),
      name: this.getElementName(element),
      attributes: this.getElementAttributes(element),
      backup: this.generateBackupSelectors(element)
    };
  }

  /**
   * Generate XPath for element - Core ACF pattern
   */
  generateXPath(element, optimized = true) {
    if (element.id) {
      return `//*[@id="${element.id}"]`;
    }

    const paths = [];
    
    for (; element && element.nodeType === Node.ELEMENT_NODE; element = element.parentNode) {
      let index = 0;
      let hasFollowingSiblings = false;
      
      for (let sibling = element.previousSibling; sibling; sibling = sibling.previousSibling) {
        if (sibling.nodeType === Node.ELEMENT_NODE && sibling.nodeName === element.nodeName) {
          index++;
        }
      }
      
      for (let sibling = element.nextSibling; sibling && !hasFollowingSiblings; sibling = sibling.nextSibling) {
        if (sibling.nodeName === element.nodeName) {
          hasFollowingSiblings = true;
        }
      }
      
      const tagName = element.nodeName.toLowerCase();
      const pathIndex = (index > 0 || hasFollowingSiblings) ? `[${index + 1}]` : '';
      paths.splice(0, 0, tagName + pathIndex);
    }
    
    return paths.length ? '/' + paths.join('/') : '';
  }

  /**
   * Generate CSS selector path
   */
  generateCSSPath(element) {
    if (element.id) {
      return `#${element.id}`;
    }

    const path = [];
    
    while (element && element.nodeType === Node.ELEMENT_NODE) {
      let selector = element.nodeName.toLowerCase();
      
      if (element.className && typeof element.className === 'string') {
        const classes = element.className.split(/\s+/).filter(c => c && /^[a-zA-Z]/.test(c));
        if (classes.length > 0) {
          selector += '.' + classes.slice(0, 3).join('.');
        }
      }
      
      if (element.getAttribute('name')) {
        selector += `[name="${element.getAttribute('name')}"]`;
      }
      
      path.unshift(selector);
      element = element.parentElement;
    }
    
    return path.join(' > ');
  }

  /**
   * Get meaningful element name - ACF pattern
   */
  getElementName(element) {
    return element.name || 
           element.id || 
           element.getAttribute('for') || 
           element.getAttribute('placeholder') || 
           element.getAttribute('aria-label') || 
           element.getAttribute('title') ||
           element.textContent?.trim().substring(0, 50) ||
           '';
  }

  /**
   * Get important element attributes
   */
  getElementAttributes(element) {
    const attrs = {};
    const importantAttrs = ['name', 'id', 'class', 'type', 'placeholder', 'aria-label', 'data-testid'];
    
    importantAttrs.forEach(attr => {
      const value = element.getAttribute(attr);
      if (value) {
        attrs[attr] = value;
      }
    });
    
    return attrs;
  }

  /**
   * Generate backup selectors for resilience
   */
  generateBackupSelectors(element) {
    const selectors = [];
    
    // By data attributes
    if (element.dataset) {
      Object.keys(element.dataset).forEach(key => {
        selectors.push(`[data-${key}="${element.dataset[key]}"]`);
      });
    }
    
    // By text content for buttons/labels
    if (element.textContent && ['BUTTON', 'A', 'LABEL'].includes(element.tagName)) {
      const text = element.textContent.trim();
      if (text) {
        selectors.push(`//*[text()="${text}"]`);
        selectors.push(`//*[contains(text(), "${text.substring(0, 20)}")]`);
      }
    }
    
    // By form association
    if (element.form) {
      const formName = element.form.name || element.form.id;
      if (formName) {
        selectors.push(`form[name="${formName}"] [name="${element.name}"]`);
      }
    }
    
    return selectors;
  }

  /**
   * Find element using multiple strategies - ACF resilience pattern
   */
  findElement(selectors, document = window.document) {
    const strategies = [
      () => selectors.xpath ? this.utils.evaluateXPath(selectors.xpath, document) : null,
      () => selectors.css ? document.querySelector(selectors.css) : null,
      () => selectors.attributes.id ? document.getElementById(selectors.attributes.id) : null,
      () => selectors.attributes.name ? document.querySelector(`[name="${selectors.attributes.name}"]`) : null,
      () => this.tryBackupSelectors(selectors.backup, document)
    ];

    for (const strategy of strategies) {
      try {
        const element = strategy();
        if (element) {
          console.log('🎯 Element found using strategy:', strategy.name || 'unknown');
          return element;
        }
      } catch (error) {
        console.warn('⚠️ Selector strategy failed:', error.message);
      }
    }

    return null;
  }

  /**
   * Try backup selectors
   */
  tryBackupSelectors(backupSelectors, document) {
    for (const selector of backupSelectors || []) {
      try {
        const element = selector.startsWith('/') 
          ? this.utils.evaluateXPath(selector, document)
          : document.querySelector(selector);
        
        if (element) {
          return element;
        }
      } catch (error) {
        // Continue to next backup
      }
    }
    return null;
  }
}

/**
 * DOM Path Utilities
 */
class DOMPathUtils {
  /**
   * Evaluate XPath expression
   */
  evaluateXPath(xpath, document = window.document) {
    try {
      const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      return result.singleNodeValue;
    } catch (error) {
      console.warn('XPath evaluation failed:', xpath, error);
      return null;
    }
  }

  /**
   * Get all elements matching XPath
   */
  evaluateXPathAll(xpath, document = window.document) {
    try {
      const result = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      const elements = [];
      for (let i = 0; i < result.snapshotLength; i++) {
        elements.push(result.snapshotItem(i));
      }
      return elements;
    } catch (error) {
      console.warn('XPath evaluation failed:', xpath, error);
      return [];
    }
  }

  /**
   * Clean XPath for option elements - ACF pattern
   */
  cleanXPath(xpath) {
    if (xpath.includes('/option')) {
      xpath = xpath.replace(/\/option.*/, '');
    }
    return xpath;
  }

  /**
   * Check if element is visible and interactable
   */
  isElementInteractable(element) {
    if (!element || !element.offsetParent) return false;
    
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           !element.disabled;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DOMPathGenerator, DOMPathUtils };
} else {
  window.DOMPathGenerator = DOMPathGenerator;
  window.DOMPathUtils = DOMPathUtils;
}