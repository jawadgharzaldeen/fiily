/**
 * Form Submission Interceptor - Capture form data on submission and learn from it
 * Intercepts form submissions, extracts field data, and automatically adds to mappings
 *
 * @class FormSubmissionInterceptor
 * @description Monitors form submissions and learns field mappings from real user input
 */
class FormSubmissionInterceptor {
  constructor(options = {}) {
    this.enabled = false;
    this.interceptedForms = new WeakSet();
    this.capturedSubmissions = [];
    this.onFormCaptured = options.onFormCaptured || null;
    this.autoAddToMappings = options.autoAddToMappings !== false; // Default true
    this.showNotifications = options.showNotifications !== false; // Default true
    this.logger = window.Logger;
    
    this.logger?.log('✅ FormSubmissionInterceptor initialized');
  }

  /**
   * Start intercepting form submissions
   */
  start() {
    if (this.enabled) {
      console.warn('⚠️ FormSubmissionInterceptor already started');
      return;
    }

    console.log('🎣 Starting form submission interception...');

    // Intercept normal form submissions
    this._interceptFormSubmissions();
    
    // Intercept AJAX/Fetch submissions
    this._interceptAjaxSubmissions();
    
    // Intercept XMLHttpRequest submissions
    this._interceptXHRSubmissions();
    
    this.enabled = true;
    console.log('✅ Form submission interception started');
  }

  /**
   * Stop intercepting form submissions
   */
  stop() {
    if (!this.enabled) {
      return;
    }

    console.log('🛑 Stopping form submission interception...');
    
    // Remove event listeners (will be cleaned up on page reload)
    this.enabled = false;
    
    console.log('✅ Form submission interception stopped');
  }

  /**
   * Intercept traditional form submissions
   * @private
   */
  _interceptFormSubmissions() {
    document.addEventListener('submit', (event) => {
      if (!this.enabled) return;
      
      const form = event.target;
      
      if (this.interceptedForms.has(form)) {
        return; // Already processed this form
      }
      
      console.log('📝 Form submission detected!', form);
      
      // Capture form data
      const formData = this._extractFormData(form);
      
      if (formData.fields.length > 0) {
        this._handleCapturedSubmission(formData, form);
        this.interceptedForms.add(form);
      }
    }, true); // Use capture phase to get event before it bubbles
  }

  /**
   * Intercept Fetch API submissions
   * @private
   */
  _interceptAjaxSubmissions() {
    const originalFetch = window.fetch;
    const self = this;
    
    window.fetch = function(...args) {
      const [url, options] = args;
      
      // Check if it's a POST/PUT/PATCH request with FormData or JSON
      if (options && ['POST', 'PUT', 'PATCH'].includes(options.method?.toUpperCase())) {
        if (self.enabled) {
          console.log('🌐 AJAX submission detected (Fetch):', url);
          
          // Try to extract data from body
          if (options.body) {
            self._handleAjaxData(options.body, url, 'fetch');
          }
        }
      }
      
      return originalFetch.apply(this, args);
    };
  }

  /**
   * Intercept XMLHttpRequest submissions
   * @private
   */
  _interceptXHRSubmissions() {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;
    const self = this;
    
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
      this._interceptor_method = method;
      this._interceptor_url = url;
      return originalOpen.call(this, method, url, ...rest);
    };
    
    XMLHttpRequest.prototype.send = function(data) {
      if (self.enabled && ['POST', 'PUT', 'PATCH'].includes(this._interceptor_method?.toUpperCase())) {
        console.log('🌐 AJAX submission detected (XHR):', this._interceptor_url);
        
        if (data) {
          self._handleAjaxData(data, this._interceptor_url, 'xhr');
        }
      }
      
      return originalSend.call(this, data);
    };
  }

  /**
   * Handle AJAX data (Fetch or XHR)
   * @private
   */
  _handleAjaxData(data, url, source) {
    let extractedData = null;
    
    // Handle FormData
    if (data instanceof FormData) {
      extractedData = this._extractFromFormData(data);
    }
    // Handle JSON string
    else if (typeof data === 'string') {
      try {
        const json = JSON.parse(data);
        extractedData = this._extractFromJSON(json);
      } catch (e) {
        // Not JSON, try URLSearchParams
        try {
          const params = new URLSearchParams(data);
          extractedData = this._extractFromURLParams(params);
        } catch (err) {
          console.warn('Could not parse AJAX data:', err);
        }
      }
    }
    // Handle object (will be JSON.stringified)
    else if (typeof data === 'object' && data !== null) {
      extractedData = this._extractFromJSON(data);
    }
    
    if (extractedData && extractedData.fields.length > 0) {
      extractedData.submissionUrl = url;
      extractedData.submissionMethod = source;
      this._handleCapturedSubmission(extractedData, null);
    }
  }

  /**
   * Extract form data from a form element
   * @private
   */
  _extractFormData(form) {
    const formData = new FormData(form);
    const fields = [];
    const formInfo = {
      action: form.action || window.location.href,
      method: form.method || 'GET',
      fields: [],
      timestamp: new Date().toISOString(),
      url: window.location.href,
      domain: window.location.hostname
    };
    
    // Extract from FormData
    for (const [name, value] of formData.entries()) {
      // Skip empty values and hidden fields (optional)
      if (value === '' || value === null) continue;
      
      // Find the actual input element
      const element = form.querySelector(`[name="${name}"]`);
      
      if (element) {
        const fieldData = this._extractFieldInfo(element, value);
        if (fieldData) {
          fields.push(fieldData);
        }
      }
    }
    
    // Also check for fields not in FormData (like unchecked checkboxes)
    const allInputs = form.querySelectorAll('input, select, textarea');
    allInputs.forEach(element => {
      const name = element.name || element.id;
      if (!name) return;
      
      // Skip if already processed
      if (fields.some(f => f.name === name)) return;
      
      const value = this._getElementValue(element);
      if (value !== null && value !== '') {
        const fieldData = this._extractFieldInfo(element, value);
        if (fieldData) {
          fields.push(fieldData);
        }
      }
    });
    
    formInfo.fields = fields;
    return formInfo;
  }

  /**
   * Extract field information from an element
   * @private
   */
  _extractFieldInfo(element, value) {
    const tag = element.tagName.toLowerCase();
    const type = element.type?.toLowerCase() || 'text';
    const name = element.name || element.id;
    const id = element.id;
    
    // Generate all selectors for this element
    const selectors = this._generateSelectors(element);
    
    // Detect field type using AI patterns
    const detectedType = this._detectFieldType(element);
    
    // Extract label
    const label = this._extractLabel(element);
    
    return {
      name: name,
      id: id,
      value: value,
      type: type,
      tag: tag,
      detectedType: detectedType,
      label: label,
      selectors: selectors,
      placeholder: element.placeholder || null,
      required: element.required || element.hasAttribute('required'),
      pattern: element.pattern || null,
      
      // Full element context
      attributes: this._getElementAttributes(element),
      domPath: this._getDomPath(element)
    };
  }

  /**
   * Extract from FormData object
   * @private
   */
  _extractFromFormData(formData) {
    const fields = [];
    
    for (const [name, value] of formData.entries()) {
      if (value === '' || value === null) continue;
      
      fields.push({
        name: name,
        value: value,
        detectedType: this._detectFieldTypeFromName(name),
        source: 'formdata'
      });
    }
    
    return {
      fields: fields,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      domain: window.location.hostname
    };
  }

  /**
   * Extract from JSON object
   * @private
   */
  _extractFromJSON(json) {
    const fields = [];
    
    const extractRecursive = (obj, prefix = '') => {
      for (const [key, value] of Object.entries(obj)) {
        const fieldName = prefix ? `${prefix}.${key}` : key;
        
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          // Nested object, recurse
          extractRecursive(value, fieldName);
        } else if (value !== null && value !== '' && value !== undefined) {
          fields.push({
            name: fieldName,
            value: value,
            detectedType: this._detectFieldTypeFromName(fieldName),
            source: 'json'
          });
        }
      }
    };
    
    extractRecursive(json);
    
    return {
      fields: fields,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      domain: window.location.hostname
    };
  }

  /**
   * Extract from URL parameters
   * @private
   */
  _extractFromURLParams(params) {
    const fields = [];
    
    for (const [name, value] of params.entries()) {
      if (value === '' || value === null) continue;
      
      fields.push({
        name: name,
        value: value,
        detectedType: this._detectFieldTypeFromName(name),
        source: 'urlparams'
      });
    }
    
    return {
      fields: fields,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      domain: window.location.hostname
    };
  }

  /**
   * Handle captured submission
   * @private
   */
  _handleCapturedSubmission(formData, formElement) {
    console.log('🎉 Captured form submission:', formData);
    
    // Store in history
    this.capturedSubmissions.push(formData);
    
    // Notify UI
    if (this.showNotifications) {
      this._showNotification(formData);
    }
    
    // Auto-add to mappings if enabled
    if (this.autoAddToMappings) {
      this._addToMappings(formData);
    }
    
    // Trigger callback
    if (this.onFormCaptured) {
      this.onFormCaptured(formData, formElement);
    }
    
    // Send to background/dashboard
    this._sendToBackground(formData);
  }

  /**
   * Add captured data to field mappings
   * @private
   */
  async _addToMappings(formData) {
    console.log('💾 Adding captured fields to mappings...');
    
    let addedCount = 0;
    
    for (const field of formData.fields) {
      const key = field.detectedType || field.name || field.id;
      
      if (!key) continue;
      
      try {
        // Check if we have storage controller
        if (typeof storageController !== 'undefined' && storageController.addCustomMapping) {
          await storageController.addCustomMapping(key, {
            selectors: field.selectors || [`[name="${field.name}"]`],
            data: field.value,
            label: field.label || field.name || key
          });
          addedCount++;
        } else {
          // Send to background to add
          chrome.runtime.sendMessage({
            action: 'addFieldMapping',
            key: key,
            mapping: {
              selectors: field.selectors || [`[name="${field.name}"]`],
              data: field.value,
              label: field.label || field.name || key
            }
          });
          addedCount++;
        }
      } catch (error) {
        console.error(`Error adding field ${key}:`, error);
      }
    }
    
    console.log(`✅ Added ${addedCount} fields to mappings`);
  }

  /**
   * Show notification to user
   * @private
   */
  _showNotification(formData) {
    // Create a toast notification
    const notification = document.createElement('div');
    notification.className = 'form-interceptor-notification';
    notification.innerHTML = `
      <div class="notification-content">
        <div class="notification-icon">🎉</div>
        <div class="notification-text">
          <strong>Form Captured!</strong>
          <p>${formData.fields.length} fields learned and added to mappings</p>
        </div>
        <button class="notification-close">×</button>
      </div>
    `;
    
    // Add styles
    const style = document.createElement('style');
    style.textContent = `
      .form-interceptor-notification {
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 16px 20px;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        z-index: 999999;
        animation: slideIn 0.3s ease;
        max-width: 350px;
      }
      
      .notification-content {
        display: flex;
        align-items: start;
        gap: 12px;
      }
      
      .notification-icon {
        font-size: 24px;
      }
      
      .notification-text {
        flex: 1;
      }
      
      .notification-text strong {
        display: block;
        font-size: 16px;
        margin-bottom: 4px;
      }
      
      .notification-text p {
        margin: 0;
        font-size: 14px;
        opacity: 0.95;
      }
      
      .notification-close {
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        line-height: 1;
        opacity: 0.8;
      }
      
      .notification-close:hover {
        opacity: 1;
      }
      
      @keyframes slideIn {
        from {
          transform: translateX(400px);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(notification);
    
    // Close button
    notification.querySelector('.notification-close').addEventListener('click', () => {
      notification.remove();
    });
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      notification.remove();
    }, 5000);
  }

  /**
   * Send captured data to background script
   * @private
   */
  _sendToBackground(formData) {
    try {
      chrome.runtime.sendMessage({
        action: 'formCaptured',
        data: formData
      });
    } catch (error) {
      console.warn('Could not send to background:', error);
    }
  }

  /**
   * Get element value
   * @private
   */
  _getElementValue(element) {
    const tag = element.tagName.toLowerCase();
    const type = element.type?.toLowerCase();
    
    if (tag === 'input') {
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
    
    return element.value || null;
  }

  /**
   * Generate selectors for an element (simplified version)
   * @private
   */
  _generateSelectors(element) {
    const selectors = [];
    
    if (element.id) {
      selectors.push(`#${element.id}`);
    }
    
    if (element.name) {
      selectors.push(`[name="${element.name}"]`);
    }
    
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.trim().split(/\s+/);
      if (classes.length > 0) {
        selectors.push(`.${classes[0]}`);
      }
    }
    
    const type = element.type;
    if (type) {
      selectors.push(`[type="${type}"]`);
    }
    
    return selectors;
  }

  /**
   * Detect field type from element
   * @private
   */
  _detectFieldType(element) {
    const patterns = {
      email: /e.*mail|mail|correo|courriel/i,
      phone: /phone|telephone|mobile|tel|telefon|movil|cell/i,
      firstName: /first.*name|fname|given.*name|forename|prenom|vorname/i,
      lastName: /last.*name|lname|surname|family.*name|nom|nachname/i,
      fullName: /full.*name|name|your.*name|customer.*name/i,
      address: /address|street|addr|direction|adresse/i,
      city: /city|town|ville|stadt|ciudad/i,
      zip: /zip|postal.*code|postcode|code.*postal|plz/i,
      country: /country|nation|pays|land|pais/i,
      username: /user.*name|login|account|usuario/i,
      password: /pass.*word|pwd|pass|senha|mot.*de.*passe/i
    };
    
    const indicators = [
      element.id?.toLowerCase() || '',
      element.name?.toLowerCase() || '',
      element.placeholder?.toLowerCase() || '',
      this._extractLabel(element)?.toLowerCase() || ''
    ].join(' ');
    
    for (const [type, pattern] of Object.entries(patterns)) {
      if (pattern.test(indicators)) {
        return type;
      }
    }
    
    // Check input type
    const inputType = element.type?.toLowerCase();
    if (inputType === 'email') return 'email';
    if (inputType === 'tel') return 'phone';
    if (inputType === 'password') return 'password';
    
    return null;
  }

  /**
   * Detect field type from name only
   * @private
   */
  _detectFieldTypeFromName(name) {
    const patterns = {
      email: /e.*mail|mail/i,
      phone: /phone|tel/i,
      firstName: /first.*name|fname/i,
      lastName: /last.*name|lname/i,
      fullName: /full.*name|name/i,
      address: /address|street/i,
      city: /city/i,
      zip: /zip|postal/i,
      country: /country/i,
      username: /user.*name|login/i,
      password: /pass.*word|pwd/i
    };
    
    const nameLower = name.toLowerCase();
    
    for (const [type, pattern] of Object.entries(patterns)) {
      if (pattern.test(nameLower)) {
        return type;
      }
    }
    
    return null;
  }

  /**
   * Extract label text
   * @private
   */
  _extractLabel(element) {
    // Check for label with for attribute
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent?.trim();
    }
    
    // Check if wrapped in label
    const parentLabel = element.closest('label');
    if (parentLabel) {
      const clone = parentLabel.cloneNode(true);
      const inputs = clone.querySelectorAll('input, select, textarea');
      inputs.forEach(inp => inp.remove());
      return clone.textContent?.trim();
    }
    
    return null;
  }

  /**
   * Get element attributes
   * @private
   */
  _getElementAttributes(element) {
    const attrs = {};
    Array.from(element.attributes).forEach(attr => {
      attrs[attr.name] = attr.value;
    });
    return attrs;
  }

  /**
   * Get DOM path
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
        break;
      }
      
      path.unshift(selector);
      current = current.parentElement;
    }
    
    return path.join(' > ');
  }

  /**
   * Get captured submissions history
   */
  getHistory() {
    return this.capturedSubmissions;
  }

  /**
   * Clear history
   */
  clearHistory() {
    this.capturedSubmissions = [];
    console.log('🗑️ Cleared submission history');
  }

  /**
   * Get status
   */
  getStatus() {
    return {
      enabled: this.enabled,
      capturedCount: this.capturedSubmissions.length,
      autoAddToMappings: this.autoAddToMappings,
      showNotifications: this.showNotifications
    };
  }
}

// Export
if (typeof window !== 'undefined') {
  window.FormSubmissionInterceptor = FormSubmissionInterceptor;
}

console.log('✅ FormSubmissionInterceptor module loaded - Learn from real form submissions!');
