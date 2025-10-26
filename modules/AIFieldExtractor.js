/**
 * AI Field Extractor - Extract form fields from ANY HTML with intelligent selector generation
 * Works even with poorly structured HTML, missing attributes, or mixed content
 *
 * @class AIFieldExtractor
 * @description Advanced field extraction with AI-powered pattern recognition
 */
class AIFieldExtractor {
  constructor() {
    this.logger = window.Logger;
    
    // Field type patterns - AI learns from these
    this.fieldPatterns = {
      // Personal Information
      firstName: ['first.*name', 'fname', 'given.*name', 'forename', 'prenom', 'vorname'],
      lastName: ['last.*name', 'lname', 'surname', 'family.*name', 'nom', 'nachname'],
      fullName: ['full.*name', 'name', 'your.*name', 'customer.*name', 'contact.*name'],
      email: ['e.*mail', 'email.*address', 'mail', 'correo', 'courriel'],
      phone: ['phone', 'telephone', 'mobile', 'tel', 'telefon', 'movil', 'cell'],
      
      // Address
      address: ['address', 'street', 'addr', 'direction', 'adresse', 'strasse'],
      city: ['city', 'town', 'ville', 'stadt', 'ciudad'],
      state: ['state', 'province', 'region', 'etat', 'provincia'],
      zip: ['zip', 'postal.*code', 'postcode', 'code.*postal', 'plz'],
      country: ['country', 'nation', 'pays', 'land', 'pais'],
      
      // Account
      username: ['user.*name', 'login', 'account', 'usuario', 'utilisateur'],
      password: ['pass.*word', 'pwd', 'pass', 'senha', 'mot.*de.*passe', 'passwort'],
      
      // Payment
      cardNumber: ['card.*number', 'cc.*number', 'credit.*card', 'numero.*carte'],
      cvv: ['cvv', 'cvc', 'security.*code', 'card.*code'],
      expiry: ['expir', 'exp.*date', 'valid.*date', 'fecha.*venc'],
      
      // Other
      company: ['company', 'organization', 'employer', 'empresa', 'entreprise'],
      website: ['website', 'url', 'web', 'site'],
      birthdate: ['birth', 'dob', 'date.*of.*birth', 'birthday', 'fecha.*nacimiento'],
      gender: ['gender', 'sex', 'genero', 'genre', 'geschlecht'],
      ssn: ['ssn', 'social.*security', 'tax.*id', 'numero.*seguro']
    };
    
    this.logger?.log('✅ AIFieldExtractor initialized');
  }

  /**
   * Extract ALL fields from HTML (even messy/unstructured)
   * @param {string|HTMLElement} html - HTML string or DOM element
   * @returns {Array} Extracted fields with all possible selectors
   */
  extractFields(html) {
    this.logger?.log('🤖 AI Field Extraction started...');
    
    let container;
    
    // Handle string HTML
    if (typeof html === 'string') {
      container = document.createElement('div');
      container.innerHTML = html;
    } else {
      container = html;
    }
    
    const fields = [];
    const processedElements = new WeakSet();
    
    // Find ALL interactive elements (even without proper tags)
    const interactiveElements = this._findAllInteractiveElements(container);
    
    this.logger?.log(`🔍 Found ${interactiveElements.length} interactive elements`);
    
    // Extract each field with full selector analysis
    for (const element of interactiveElements) {
      if (processedElements.has(element)) continue;
      
      const fieldData = this._extractFieldData(element, container);
      if (fieldData) {
        fields.push(fieldData);
        processedElements.add(element);
      }
    }
    
    this.logger?.log(`✅ Extracted ${fields.length} fields with AI analysis`);
    return fields;
  }

  /**
   * Find ALL interactive elements (inputs, selects, textareas, contenteditable, etc.)
   * @private
   */
  _findAllInteractiveElements(container) {
    const elements = [];
    
    // Standard form elements
    const standardSelectors = [
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"])',
      'select',
      'textarea',
      'button[type="button"]',
      '[contenteditable="true"]',
      '[role="textbox"]',
      '[role="combobox"]',
      '[role="spinbutton"]',
      '[role="searchbox"]',
      '[role="checkbox"]',
      '[role="radio"]',
      '[role="switch"]',
      '[role="slider"]'
    ];
    
    standardSelectors.forEach(selector => {
      const found = container.querySelectorAll(selector);
      elements.push(...Array.from(found));
    });
    
    // Find elements that LOOK like inputs (even without proper semantics)
    const allElements = container.querySelectorAll('*');
    for (const el of allElements) {
      // Check if it looks like an input field
      if (this._looksLikeInput(el) && !elements.includes(el)) {
        elements.push(el);
      }
    }
    
    return elements;
  }

  /**
   * Detect if element looks like an input (even without proper tags)
   * @private
   */
  _looksLikeInput(element) {
    const tag = element.tagName?.toLowerCase();
    
    // Already covered
    if (['input', 'select', 'textarea', 'button'].includes(tag)) {
      return false;
    }
    
    // Check attributes that suggest it's an input
    const inputAttributes = [
      'contenteditable',
      'data-input',
      'data-field',
      'data-value',
      'data-bind',
      'ng-model',
      'v-model',
      'x-model',
      'data-model'
    ];
    
    for (const attr of inputAttributes) {
      if (element.hasAttribute(attr)) return true;
    }
    
    // Check classes that suggest input
    const className = element.className?.toLowerCase() || '';
    const inputClassPatterns = [
      'input', 'field', 'textbox', 'text-field',
      'form-control', 'form-input', 'control',
      'editable', 'entry', 'value'
    ];
    
    for (const pattern of inputClassPatterns) {
      if (className.includes(pattern)) return true;
    }
    
    // Check if it has input-like styling
    if (element.isContentEditable) return true;
    
    return false;
  }

  /**
   * Extract complete field data with ALL possible selectors
   * @private
   */
  _extractFieldData(element, container) {
    const tag = element.tagName?.toLowerCase();
    const type = element.type?.toLowerCase() || element.getAttribute('type')?.toLowerCase() || 'text';
    
    // Generate ALL possible selectors
    const selectors = this._generateAllSelectors(element, container);
    
    // Detect field purpose using AI pattern matching
    const fieldType = this._detectFieldType(element);
    
    // Extract label/placeholder text
    const label = this._extractLabel(element);
    
    // Get current value
    const value = this._extractValue(element);
    
    // Build field data object
    const fieldData = {
      // Element info
      tag: tag,
      type: type,
      inputType: this._categorizeInputType(element),
      
      // Identification
      id: element.id || null,
      name: element.getAttribute('name') || null,
      label: label,
      placeholder: element.placeholder || element.getAttribute('placeholder') || null,
      
      // AI Detection
      detectedFieldType: fieldType,
      confidence: fieldType ? this._calculateConfidence(element, fieldType) : 0,
      
      // Selectors (ALL possible ways to select this element)
      selectors: selectors,
      
      // Current value
      value: value,
      
      // Attributes
      attributes: this._extractAllAttributes(element),
      
      // Validation hints
      required: element.required || element.hasAttribute('required') || element.getAttribute('aria-required') === 'true',
      pattern: element.pattern || element.getAttribute('pattern') || null,
      maxLength: element.maxLength > 0 ? element.maxLength : null,
      minLength: element.minLength > 0 ? element.minLength : null,
      
      // Context
      parentClasses: element.parentElement?.className || null,
      ariaLabel: element.getAttribute('aria-label') || null,
      ariaDescribedBy: element.getAttribute('aria-describedby') || null,
      
      // Position in DOM
      domPath: this._getDomPath(element),
      index: Array.from(container.querySelectorAll(tag)).indexOf(element)
    };
    
    return fieldData;
  }

  /**
   * Generate ALL possible selectors for an element
   * @private
   */
  _generateAllSelectors(element, container) {
    const selectors = {
      // CSS Selectors
      css: [],
      
      // XPath Selectors
      xpath: [],
      
      // Attribute Selectors
      attribute: [],
      
      // Combined Selectors
      combined: [],
      
      // Smart Selectors (best match)
      recommended: []
    };
    
    // 1. ID Selector (best if available)
    if (element.id) {
      selectors.css.push(`#${CSS.escape(element.id)}`);
      selectors.xpath.push(`//*[@id="${element.id}"]`);
      selectors.recommended.push(`#${CSS.escape(element.id)}`);
    }
    
    // 2. Name Selector
    const name = element.getAttribute('name');
    if (name) {
      selectors.css.push(`[name="${CSS.escape(name)}"]`);
      selectors.attribute.push(`name="${name}"`);
      selectors.xpath.push(`//*[@name="${name}"]`);
      if (!element.id) {
        selectors.recommended.push(`[name="${CSS.escape(name)}"]`);
      }
    }
    
    // 3. Class Selectors
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.trim().split(/\s+/).filter(c => c);
      if (classes.length > 0) {
        const classSelector = `.${classes.map(c => CSS.escape(c)).join('.')}`;
        selectors.css.push(classSelector);
        
        // Single class selectors
        classes.forEach(cls => {
          selectors.css.push(`.${CSS.escape(cls)}`);
        });
      }
    }
    
    // 4. Type Selector (for inputs)
    const type = element.type || element.getAttribute('type');
    if (type) {
      selectors.css.push(`[type="${type}"]`);
      selectors.attribute.push(`type="${type}"`);
      selectors.xpath.push(`//*[@type="${type}"]`);
    }
    
    // 5. Placeholder Selector
    if (element.placeholder) {
      selectors.css.push(`[placeholder="${CSS.escape(element.placeholder)}"]`);
      selectors.attribute.push(`placeholder="${element.placeholder}"`);
    }
    
    // 6. Data Attributes
    const dataAttrs = Array.from(element.attributes)
      .filter(attr => attr.name.startsWith('data-'));
    
    dataAttrs.forEach(attr => {
      selectors.css.push(`[${attr.name}="${CSS.escape(attr.value)}"]`);
      selectors.attribute.push(`${attr.name}="${attr.value}"`);
      selectors.xpath.push(`//*[@${attr.name}="${attr.value}"]`);
    });
    
    // 7. Aria Attributes
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) {
      selectors.css.push(`[aria-label="${CSS.escape(ariaLabel)}"]`);
      selectors.attribute.push(`aria-label="${ariaLabel}"`);
    }
    
    // 8. Tag + Type Combination
    const tag = element.tagName.toLowerCase();
    if (type) {
      selectors.combined.push(`${tag}[type="${type}"]`);
    }
    
    // 9. Tag + Name Combination
    if (name) {
      selectors.combined.push(`${tag}[name="${CSS.escape(name)}"]`);
    }
    
    // 10. Tag + Class Combination
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.trim().split(/\s+/).filter(c => c);
      if (classes.length > 0) {
        selectors.combined.push(`${tag}.${classes.map(c => CSS.escape(c)).join('.')}`);
      }
    }
    
    // 11. nth-child/nth-of-type
    if (element.parentElement) {
      const siblings = Array.from(element.parentElement.children);
      const index = siblings.indexOf(element) + 1;
      selectors.css.push(`:nth-child(${index})`);
      
      const typeSiblings = Array.from(element.parentElement.children)
        .filter(el => el.tagName === element.tagName);
      const typeIndex = typeSiblings.indexOf(element) + 1;
      selectors.css.push(`${tag}:nth-of-type(${typeIndex})`);
    }
    
    // 12. XPath - Full Path
    selectors.xpath.push(this._getXPath(element));
    
    // 13. XPath - Contains Text (for labels)
    const text = element.textContent?.trim();
    if (text && text.length < 50) {
      selectors.xpath.push(`//*[contains(text(), "${text}")]`);
    }
    
    // 14. Combined Smart Selector (parent context + element)
    if (element.parentElement) {
      const parentClass = element.parentElement.className;
      if (parentClass && typeof parentClass === 'string') {
        const parentClasses = parentClass.trim().split(/\s+/).filter(c => c);
        if (parentClasses.length > 0 && element.id) {
          selectors.combined.push(`.${CSS.escape(parentClasses[0])} #${CSS.escape(element.id)}`);
        }
        if (parentClasses.length > 0 && name) {
          selectors.combined.push(`.${CSS.escape(parentClasses[0])} [name="${CSS.escape(name)}"]`);
        }
      }
    }
    
    // 15. Test ID / QA Attributes
    const testAttrs = ['data-testid', 'data-test', 'data-qa', 'data-cy', 'data-test-id'];
    testAttrs.forEach(attr => {
      const val = element.getAttribute(attr);
      if (val) {
        selectors.css.push(`[${attr}="${CSS.escape(val)}"]`);
        selectors.recommended.push(`[${attr}="${CSS.escape(val)}"]`); // Prefer test IDs
      }
    });
    
    // 16. Framework-specific (React, Vue, Angular)
    const frameworkAttrs = ['data-reactid', 'data-v-', 'ng-model', 'v-model', 'x-model'];
    frameworkAttrs.forEach(attr => {
      if (attr.endsWith('-')) {
        // Prefix match for data-v-*
        const matched = Array.from(element.attributes).find(a => a.name.startsWith(attr));
        if (matched) {
          selectors.attribute.push(`${matched.name}="${matched.value}"`);
        }
      } else {
        const val = element.getAttribute(attr);
        if (val) {
          selectors.css.push(`[${attr}="${CSS.escape(val)}"]`);
          selectors.attribute.push(`${attr}="${val}"`);
        }
      }
    });
    
    // Deduplicate
    Object.keys(selectors).forEach(key => {
      selectors[key] = [...new Set(selectors[key])];
    });
    
    return selectors;
  }

  /**
   * Detect field type using AI pattern matching
   * @private
   */
  _detectFieldType(element) {
    const indicators = [
      element.id?.toLowerCase() || '',
      element.name?.toLowerCase() || '',
      element.className?.toLowerCase() || '',
      element.placeholder?.toLowerCase() || '',
      element.getAttribute('aria-label')?.toLowerCase() || '',
      this._extractLabel(element)?.toLowerCase() || ''
    ].join(' ');
    
    // Try each pattern
    for (const [fieldType, patterns] of Object.entries(this.fieldPatterns)) {
      for (const pattern of patterns) {
        const regex = new RegExp(pattern, 'i');
        if (regex.test(indicators)) {
          return fieldType;
        }
      }
    }
    
    // Check input type hints
    const type = element.type?.toLowerCase();
    if (type === 'email') return 'email';
    if (type === 'tel') return 'phone';
    if (type === 'url') return 'website';
    if (type === 'date') return 'birthdate';
    if (type === 'password') return 'password';
    
    return null;
  }

  /**
   * Calculate confidence score for field type detection
   * @private
   */
  _calculateConfidence(element, fieldType) {
    let score = 0;
    const patterns = this.fieldPatterns[fieldType] || [];
    
    const checks = {
      id: element.id?.toLowerCase() || '',
      name: element.name?.toLowerCase() || '',
      className: element.className?.toLowerCase() || '',
      placeholder: element.placeholder?.toLowerCase() || '',
      ariaLabel: element.getAttribute('aria-label')?.toLowerCase() || '',
      label: this._extractLabel(element)?.toLowerCase() || '',
      type: element.type?.toLowerCase() || ''
    };
    
    // Check each indicator
    for (const [indicator, value] of Object.entries(checks)) {
      if (!value) continue;
      
      for (const pattern of patterns) {
        const regex = new RegExp(pattern, 'i');
        if (regex.test(value)) {
          // Weight different indicators
          if (indicator === 'id') score += 30;
          else if (indicator === 'name') score += 25;
          else if (indicator === 'label') score += 20;
          else if (indicator === 'placeholder') score += 15;
          else if (indicator === 'type') score += 10;
          else score += 5;
        }
      }
    }
    
    return Math.min(score, 100); // Cap at 100%
  }

  /**
   * Extract label text for a field
   * @private
   */
  _extractLabel(element) {
    // 1. Check for explicit <label> with for attribute
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent?.trim();
    }
    
    // 2. Check if wrapped in <label>
    const parentLabel = element.closest('label');
    if (parentLabel) {
      // Clone and remove the input to get just label text
      const clone = parentLabel.cloneNode(true);
      const inputs = clone.querySelectorAll('input, select, textarea');
      inputs.forEach(inp => inp.remove());
      return clone.textContent?.trim();
    }
    
    // 3. Check aria-label
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) return ariaLabel.trim();
    
    // 4. Check aria-labelledby
    const labelledBy = element.getAttribute('aria-labelledby');
    if (labelledBy) {
      const labelEl = document.getElementById(labelledBy);
      if (labelEl) return labelEl.textContent?.trim();
    }
    
    // 5. Check previous sibling text
    const prevSibling = element.previousElementSibling;
    if (prevSibling && ['label', 'span', 'div', 'p'].includes(prevSibling.tagName.toLowerCase())) {
      const text = prevSibling.textContent?.trim();
      if (text && text.length < 50) return text;
    }
    
    // 6. Check parent's text (common in custom components)
    if (element.parentElement) {
      const parent = element.parentElement;
      const clone = parent.cloneNode(true);
      
      // Remove child inputs to isolate label text
      const children = clone.querySelectorAll('input, select, textarea, button');
      children.forEach(child => child.remove());
      
      const text = clone.textContent?.trim();
      if (text && text.length > 0 && text.length < 100) {
        return text;
      }
    }
    
    return null;
  }

  /**
   * Extract current value from element
   * @private
   */
  _extractValue(element) {
    const tag = element.tagName?.toLowerCase();
    
    if (tag === 'input') {
      const type = element.type?.toLowerCase();
      if (type === 'checkbox' || type === 'radio') {
        return element.checked;
      }
      return element.value;
    }
    
    if (tag === 'select') {
      if (element.multiple) {
        return Array.from(element.selectedOptions).map(opt => opt.value);
      }
      return element.value;
    }
    
    if (tag === 'textarea') {
      return element.value;
    }
    
    // Contenteditable
    if (element.isContentEditable) {
      return element.textContent?.trim();
    }
    
    // Data binding attributes
    const dataValue = element.getAttribute('data-value') || 
                     element.getAttribute('value') ||
                     element.getAttribute('data-bind');
    
    return dataValue || null;
  }

  /**
   * Extract ALL attributes from element
   * @private
   */
  _extractAllAttributes(element) {
    const attrs = {};
    Array.from(element.attributes).forEach(attr => {
      attrs[attr.name] = attr.value;
    });
    return attrs;
  }

  /**
   * Categorize input type for better handling
   * @private
   */
  _categorizeInputType(element) {
    const tag = element.tagName?.toLowerCase();
    const type = element.type?.toLowerCase();
    
    if (tag === 'select') return 'select';
    if (tag === 'textarea') return 'textarea';
    if (element.isContentEditable) return 'contenteditable';
    
    if (tag === 'input') {
      if (['checkbox', 'radio'].includes(type)) return type;
      if (['date', 'datetime-local', 'time', 'month', 'week'].includes(type)) return 'date';
      if (['number', 'range'].includes(type)) return 'number';
      if (['email', 'tel', 'url'].includes(type)) return type;
      if (type === 'password') return 'password';
      if (type === 'file') return 'file';
      if (type === 'color') return 'color';
      return 'text';
    }
    
    return 'unknown';
  }

  /**
   * Get DOM path (breadcrumb) for element
   * @private
   */
  _getDomPath(element) {
    const path = [];
    let current = element;
    
    while (current && current !== document.body) {
      let selector = current.tagName.toLowerCase();
      
      if (current.id) {
        selector += `#${current.id}`;
        path.unshift(selector);
        break; // ID is unique, stop here
      }
      
      if (current.className && typeof current.className === 'string') {
        const classes = current.className.trim().split(/\s+/).filter(c => c);
        if (classes.length > 0) {
          selector += `.${classes[0]}`;
        }
      }
      
      path.unshift(selector);
      current = current.parentElement;
    }
    
    return path.join(' > ');
  }

  /**
   * Get XPath for element
   * @private
   */
  _getXPath(element) {
    if (element.id) {
      return `//*[@id="${element.id}"]`;
    }
    
    const parts = [];
    let current = element;
    
    while (current && current.nodeType === Node.ELEMENT_NODE) {
      let index = 0;
      let sibling = current.previousSibling;
      
      while (sibling) {
        if (sibling.nodeType === Node.ELEMENT_NODE && sibling.tagName === current.tagName) {
          index++;
        }
        sibling = sibling.previousSibling;
      }
      
      const tagName = current.tagName.toLowerCase();
      const pathIndex = index > 0 ? `[${index + 1}]` : '';
      parts.unshift(`${tagName}${pathIndex}`);
      
      current = current.parentElement;
    }
    
    return parts.length ? `/${parts.join('/')}` : '';
  }

  /**
   * Export extracted fields as JSON
   */
  exportAsJSON(fields) {
    return JSON.stringify(fields, null, 2);
  }

  /**
   * Export as field mappings format
   */
  exportAsFieldMappings(fields) {
    const mappings = {};
    
    fields.forEach((field, index) => {
      const key = field.detectedFieldType || `field_${index}`;
      
      mappings[key] = {
        selectors: field.selectors.recommended.length > 0 
          ? field.selectors.recommended 
          : field.selectors.css.slice(0, 5), // Top 5 CSS selectors
        data: field.value || '',
        type: field.inputType,
        label: field.label || '',
        confidence: field.confidence || 0
      };
    });
    
    return mappings;
  }
}

// Export
if (typeof window !== 'undefined') {
  window.AIFieldExtractor = AIFieldExtractor;
}

console.log('✅ AIFieldExtractor module loaded - Extract fields from ANY HTML!');
