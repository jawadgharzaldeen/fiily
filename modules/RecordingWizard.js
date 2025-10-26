/**
 * Recording Wizard System
 * Inspired by auto-clicker-auto-fill wizard functionality
 * 
 * Features:
 * - Automatic action recording
 * - Visual element highlighting
 * - Floating wizard popup
 * - Configuration generation from recorded actions
 */

class RecordingWizard {
  constructor(options = {}) {
    this.config = {
      enableHover: options.enableHover !== false,
      enableClick: options.enableClick !== false,
      enableInput: options.enableInput !== false,
      enableKeyboard: options.enableKeyboard !== false,
      maxActions: options.maxActions || 50,
      autoGenerateSelectors: options.autoGenerateSelectors !== false,
      showVisualFeedback: options.showVisualFeedback !== false,
      ...options
    };

    this.isRecording = false;
    this.actions = [];
    this.currentTarget = null;
    this.popup = null;
    this.eventListeners = new Map();
    this.boundMethods = this._bindMethods();
  }

  /**
   * Bind methods to maintain context
   */
  _bindMethods() {
    return {
      handleClick: this._handleClick.bind(this),
      handleInput: this._handleInput.bind(this),
      handleKeyboard: this._handleKeyboard.bind(this),
      handleMouseOver: this._handleMouseOver.bind(this),
      handleMouseOut: this._handleMouseOut.bind(this),
      handleFormSubmit: this._handleFormSubmit.bind(this)
    };
  }

  /**
   * Start recording user actions
   */
  async startRecording() {
    if (this.isRecording) {
      console.warn('⚠️ Recording already in progress');
      return false;
    }

    console.log('🎬 Starting action recording...');
    this.isRecording = true;
    this.actions = [];

    // Set up event listeners
    this._setupEventListeners();

    // Create and show popup
    await this._createWizardPopup();

    // Add visual feedback styles
    if (this.config.showVisualFeedback) {
      this._addVisualStyles();
    }

    console.log('✅ Recording started');
    this._notifyUser('Recording started - interact with the page', 'info');
    return true;
  }

  /**
   * Stop recording and return captured actions
   */
  stopRecording() {
    if (!this.isRecording) {
      console.warn('⚠️ No recording in progress');
      return [];
    }

    console.log('⏹️ Stopping action recording...');
    this.isRecording = false;

    // Remove event listeners
    this._removeEventListeners();

    // Hide popup
    this._hideWizardPopup();

    // Remove visual styles
    this._removeVisualStyles();

    console.log(`✅ Recording stopped. Captured ${this.actions.length} actions`);
    this._notifyUser(`Recording complete - ${this.actions.length} actions captured`, 'success');

    return [...this.actions];
  }

  /**
   * Set up event listeners for recording
   */
  _setupEventListeners() {
    const options = { capture: true, passive: false };

    if (this.config.enableClick) {
      document.addEventListener('click', this.boundMethods.handleClick, options);
    }

    if (this.config.enableInput) {
      document.addEventListener('input', this.boundMethods.handleInput, options);
      document.addEventListener('change', this.boundMethods.handleInput, options);
    }

    if (this.config.enableKeyboard) {
      document.addEventListener('keydown', this.boundMethods.handleKeyboard, options);
    }

    if (this.config.enableHover) {
      document.addEventListener('mouseover', this.boundMethods.handleMouseOver, options);
      document.addEventListener('mouseout', this.boundMethods.handleMouseOut, options);
    }

    // Prevent form submissions during recording
    document.addEventListener('submit', this.boundMethods.handleFormSubmit, options);

    // Store for cleanup
    this.eventListeners.set('click', this.boundMethods.handleClick);
    this.eventListeners.set('input', this.boundMethods.handleInput);
    this.eventListeners.set('change', this.boundMethods.handleInput);
    this.eventListeners.set('keydown', this.boundMethods.handleKeyboard);
    this.eventListeners.set('mouseover', this.boundMethods.handleMouseOver);
    this.eventListeners.set('mouseout', this.boundMethods.handleMouseOut);
    this.eventListeners.set('submit', this.boundMethods.handleFormSubmit);
  }

  /**
   * Remove all event listeners
   */
  _removeEventListeners() {
    const options = { capture: true };

    this.eventListeners.forEach((handler, event) => {
      document.removeEventListener(event, handler, options);
    });

    this.eventListeners.clear();
  }

  /**
   * Handle click events
   */
  _handleClick(event) {
    if (!this.isRecording) return;

    // Don't record clicks on wizard popup
    if (this._isWizardElement(event.target)) return;

    event.preventDefault();
    event.stopPropagation();

    const target = event.target;
    const action = this._createAction('click', target, {
      button: event.button,
      ctrlKey: event.ctrlKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey
    });

    this._addAction(action);
    this._highlightElement(target, 'click');

    console.log('🖱️ Recorded click:', action);
  }

  /**
   * Handle input/change events
   */
  _handleInput(event) {
    if (!this.isRecording) return;
    if (this._isWizardElement(event.target)) return;

    const target = event.target;
    const value = target.value || target.textContent;

    // Skip empty values
    if (!value || value.trim() === '') return;

    const action = this._createAction('input', target, {
      value: value,
      inputType: target.type,
      eventType: event.type
    });

    this._addAction(action);
    this._highlightElement(target, 'input');

    console.log('⌨️ Recorded input:', action);
  }

  /**
   * Handle keyboard events
   */
  _handleKeyboard(event) {
    if (!this.isRecording) return;
    if (this._isWizardElement(event.target)) return;

    // Only record special keys or key combinations
    if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      return; // Skip regular character input
    }

    const action = this._createAction('keyboard', event.target, {
      key: event.key,
      code: event.code,
      ctrlKey: event.ctrlKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      metaKey: event.metaKey
    });

    this._addAction(action);

    console.log('⌨️ Recorded keyboard:', action);
  }

  /**
   * Handle mouse over events for highlighting
   */
  _handleMouseOver(event) {
    if (!this.isRecording || !this.config.showVisualFeedback) return;
    if (this._isWizardElement(event.target)) return;

    this._highlightElement(event.target, 'hover');
    this.currentTarget = event.target;
  }

  /**
   * Handle mouse out events
   */
  _handleMouseOut(event) {
    if (!this.isRecording || !this.config.showVisualFeedback) return;
    if (this._isWizardElement(event.target)) return;

    this._removeHighlight(event.target);
    if (this.currentTarget === event.target) {
      this.currentTarget = null;
    }
  }

  /**
   * Handle form submit events (prevent during recording)
   */
  _handleFormSubmit(event) {
    if (!this.isRecording) return;

    event.preventDefault();
    event.stopPropagation();

    const form = event.target;
    const action = this._createAction('submit', form, {
      formData: new FormData(form)
    });

    this._addAction(action);
    this._highlightElement(form, 'submit');

    console.log('📤 Recorded form submit:', action);
    this._notifyUser('Form submission recorded (not executed)', 'info');
  }

  /**
   * Create action object from element and event data
   */
  _createAction(type, element, data = {}) {
    const selectors = this._generateSelectors(element);
    
    return {
      id: this._generateId(),
      type: type,
      timestamp: Date.now(),
      element: {
        tagName: element.tagName,
        id: element.id,
        className: element.className,
        name: element.name,
        type: element.type,
        text: element.textContent?.trim()?.substring(0, 50) || '',
        value: element.value || ''
      },
      selectors: selectors,
      elementFinder: selectors.primary, // Use primary selector
      data: data,
      url: window.location.href
    };
  }

  /**
   * Generate multiple selector strategies for an element
   */
  _generateSelectors(element) {
    const selectors = {
      primary: '',
      alternatives: []
    };

    // Strategy 1: ID selector (most reliable)
    if (element.id) {
      const idSelector = `#${element.id}`;
      selectors.primary = idSelector;
      selectors.alternatives.push(`id::${element.id}`);
    }

    // Strategy 2: Name attribute
    if (element.name) {
      selectors.alternatives.push(`Name::${element.name}`);
      if (!selectors.primary) {
        selectors.primary = `[name="${element.name}"]`;
      }
    }

    // Strategy 3: Class-based selector
    if (element.className) {
      const classSelector = `.${element.className.split(' ').join('.')}`;
      selectors.alternatives.push(`ClassName::${element.className}`);
      if (!selectors.primary) {
        selectors.primary = classSelector;
      }
    }

    // Strategy 4: XPath selector
    const xpath = this._generateXPath(element);
    if (xpath) {
      selectors.alternatives.push(xpath);
      if (!selectors.primary) {
        selectors.primary = xpath;
      }
    }

    // Strategy 5: CSS selector with attributes
    const cssSelector = this._generateCSSSelector(element);
    if (cssSelector && !selectors.primary) {
      selectors.primary = cssSelector;
    }
    selectors.alternatives.push(`Selector::${cssSelector}`);

    // Fallback: basic tag selector
    if (!selectors.primary) {
      selectors.primary = element.tagName.toLowerCase();
    }

    return selectors;
  }

  /**
   * Generate XPath for element
   */
  _generateXPath(element) {
    if (element.id) {
      return `//*[@id="${element.id}"]`;
    }

    if (element.name) {
      return `//${element.tagName.toLowerCase()}[@name="${element.name}"]`;
    }

    const parts = [];
    let current = element;

    while (current && current !== document.body) {
      let selector = current.tagName.toLowerCase();
      
      if (current.id) {
        selector += `[@id="${current.id}"]`;
        parts.unshift(selector);
        break;
      }

      if (current.className) {
        const classes = current.className.split(' ').filter(c => c.trim());
        if (classes.length > 0) {
          selector += `[@class="${current.className}"]`;
        }
      }

      // Add position if needed
      const siblings = Array.from(current.parentNode?.children || [])
        .filter(child => child.tagName === current.tagName);
      
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `[${index}]`;
      }

      parts.unshift(selector);
      current = current.parentNode;
    }

    return '//' + parts.join('/');
  }

  /**
   * Generate CSS selector for element
   */
  _generateCSSSelector(element) {
    let selector = element.tagName.toLowerCase();

    if (element.id) {
      return `#${element.id}`;
    }

    if (element.name) {
      selector += `[name="${element.name}"]`;
    }

    if (element.type) {
      selector += `[type="${element.type}"]`;
    }

    if (element.className) {
      selector += `.${element.className.split(' ').join('.')}`;
    }

    return selector;
  }

  /**
   * Add action to recording list
   */
  _addAction(action) {
    // Check if we've reached max actions
    if (this.actions.length >= this.config.maxActions) {
      this._notifyUser(`Maximum actions (${this.config.maxActions}) reached`, 'warning');
      this.stopRecording();
      return;
    }

    this.actions.push(action);
    this._updateWizardPopup();
  }

  /**
   * Create floating wizard popup
   */
  async _createWizardPopup() {
    if (this.popup) return;

    this.popup = document.createElement('div');
    this.popup.id = 'recording-wizard-popup';
    this.popup.innerHTML = `
      <div class="wizard-header">
        <h3>🎬 Recording Actions</h3>
        <button id="wizard-stop">Stop</button>
      </div>
      <div class="wizard-body">
        <div class="action-count">Actions: <span id="action-count">0</span></div>
        <div class="wizard-actions" id="wizard-actions"></div>
      </div>
      <div class="wizard-footer">
        <button id="wizard-clear">Clear</button>
        <button id="wizard-export">Export</button>
      </div>
    `;

    // Add styles
    this.popup.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 320px;
      max-height: 400px;
      background: white;
      border: 2px solid #007cba;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 999999;
      font-family: Arial, sans-serif;
      font-size: 14px;
      overflow: hidden;
    `;

    // Add popup styles
    const style = document.createElement('style');
    style.textContent = `
      #recording-wizard-popup .wizard-header {
        background: #007cba;
        color: white;
        padding: 10px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      #recording-wizard-popup .wizard-header h3 {
        margin: 0;
        font-size: 16px;
      }
      #recording-wizard-popup button {
        background: #f0f0f0;
        border: 1px solid #ccc;
        border-radius: 4px;
        padding: 5px 10px;
        cursor: pointer;
        font-size: 12px;
      }
      #recording-wizard-popup button:hover {
        background: #e0e0e0;
      }
      #recording-wizard-popup .wizard-body {
        padding: 10px;
        max-height: 250px;
        overflow-y: auto;
      }
      #recording-wizard-popup .action-count {
        font-weight: bold;
        margin-bottom: 10px;
        color: #007cba;
      }
      #recording-wizard-popup .wizard-actions {
        font-size: 12px;
      }
      #recording-wizard-popup .action-item {
        padding: 5px;
        border-bottom: 1px solid #eee;
        background: #f9f9f9;
        margin-bottom: 2px;
        border-radius: 3px;
      }
      #recording-wizard-popup .wizard-footer {
        padding: 10px;
        border-top: 1px solid #eee;
        display: flex;
        gap: 10px;
      }
      .wizard-highlight-hover {
        outline: 2px solid #007cba !important;
        outline-offset: 2px !important;
      }
      .wizard-highlight-click {
        outline: 2px solid #28a745 !important;
        outline-offset: 2px !important;
        background-color: rgba(40, 167, 69, 0.1) !important;
      }
      .wizard-highlight-input {
        outline: 2px solid #ffc107 !important;
        outline-offset: 2px !important;
        background-color: rgba(255, 193, 7, 0.1) !important;
      }
    `;
    document.head.appendChild(style);

    // Add event listeners
    this.popup.querySelector('#wizard-stop').addEventListener('click', () => {
      this.stopRecording();
    });

    this.popup.querySelector('#wizard-clear').addEventListener('click', () => {
      this.actions = [];
      this._updateWizardPopup();
    });

    this.popup.querySelector('#wizard-export').addEventListener('click', () => {
      this._exportActions();
    });

    document.body.appendChild(this.popup);
  }

  /**
   * Update wizard popup with current actions
   */
  _updateWizardPopup() {
    if (!this.popup) return;

    const countElement = this.popup.querySelector('#action-count');
    const actionsElement = this.popup.querySelector('#wizard-actions');

    if (countElement) {
      countElement.textContent = this.actions.length;
    }

    if (actionsElement) {
      actionsElement.innerHTML = this.actions
        .slice(-10) // Show last 10 actions
        .map(action => `
          <div class="action-item">
            <strong>${action.type}</strong>: ${action.element.tagName}
            ${action.element.id ? `#${action.element.id}` : ''}
            ${action.data.value ? `= "${action.data.value.substring(0, 20)}"` : ''}
          </div>
        `).join('');
    }
  }

  /**
   * Hide wizard popup
   */
  _hideWizardPopup() {
    if (this.popup) {
      this.popup.remove();
      this.popup = null;
    }
  }

  /**
   * Export recorded actions
   */
  _exportActions() {
    const config = {
      name: `Recorded Actions ${new Date().toLocaleString()}`,
      url: window.location.href,
      actions: this.actions,
      timestamp: Date.now(),
      version: '1.0.0'
    };

    // Send to background for storage or download
    chrome.runtime.sendMessage({
      action: 'exportRecordedActions',
      data: config
    }).catch(err => {
      console.warn('Could not send to background:', err);
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(JSON.stringify(config, null, 2));
      this._notifyUser('Configuration copied to clipboard', 'success');
    });
  }

  /**
   * Add visual highlight styles
   */
  _addVisualStyles() {
    // Styles are added in _createWizardPopup
  }

  /**
   * Remove visual highlight styles
   */
  _removeVisualStyles() {
    // Remove all highlight classes
    document.querySelectorAll('[class*="wizard-highlight"]').forEach(el => {
      el.classList.remove('wizard-highlight-hover', 'wizard-highlight-click', 'wizard-highlight-input');
    });
  }

  /**
   * Highlight element with visual feedback
   */
  _highlightElement(element, type) {
    if (!this.config.showVisualFeedback) return;

    // Remove previous highlights
    this._removeHighlight(element);

    // Add new highlight
    element.classList.add(`wizard-highlight-${type}`);

    // Remove highlight after delay
    setTimeout(() => {
      if (type !== 'hover') {
        this._removeHighlight(element);
      }
    }, type === 'click' ? 1000 : 500);
  }

  /**
   * Remove highlight from element
   */
  _removeHighlight(element) {
    element.classList.remove('wizard-highlight-hover', 'wizard-highlight-click', 'wizard-highlight-input');
  }

  /**
   * Check if element is part of wizard popup
   */
  _isWizardElement(element) {
    return element.closest('#recording-wizard-popup') !== null;
  }

  /**
   * Generate unique ID
   */
  _generateId() {
    return 'action_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Show notification to user
   */
  _notifyUser(message, type = 'info') {
    // Try to use Chrome notifications
    if (chrome?.runtime?.sendMessage) {
      chrome.runtime.sendMessage({
        action: 'showNotification',
        data: { message, type }
      }).catch(() => {
        // Fallback to console
        console.log(`📢 ${type.toUpperCase()}: ${message}`);
      });
    } else {
      console.log(`📢 ${type.toUpperCase()}: ${message}`);
    }
  }

  /**
   * Get recorded actions
   */
  getActions() {
    return [...this.actions];
  }

  /**
   * Clear recorded actions
   */
  clearActions() {
    this.actions = [];
    this._updateWizardPopup();
  }

  /**
   * Get recording status
   */
  isCurrentlyRecording() {
    return this.isRecording;
  }
}

console.log('✅ RecordingWizard module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { RecordingWizard };
}