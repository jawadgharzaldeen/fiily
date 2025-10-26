/**
 * EventHandler Module - Enhanced Message Listener & Orchestration
 *
 * Enhanced Responsibilities:
 * - Handle chrome.runtime.onMessage events
 * - Validate incoming messages
 * - Route actions to appropriate handlers
 * - Coordinate between modules
 * - Handle recording wizard commands
 * - Execute user scripts
 * - Manage status updates
 */

class EventHandler {
  constructor(dependencies = {}) {
    this.formAutomation = dependencies.formAutomation || null;
    this.messageValidator = dependencies.messageValidator || null;
    this.errorHandler = dependencies.errorHandler || null;
    this.recordingWizard = dependencies.recordingWizard || null;
    this.userScriptExecutor = dependencies.userScriptExecutor || null;
    this.statusBar = dependencies.statusBar || null;
    
    // SECURITY FIX: CSS Selector validation patterns
    this.allowedSelectorPatterns = [
      /^[a-zA-Z0-9_-]+$/, // Simple class/id names
      /^[a-zA-Z0-9_-]+\[[a-zA-Z0-9_-]+(?:="[^"]*")?\]$/, // Attribute selectors
      /^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/, // Element with class
      /^#[a-zA-Z0-9_-]+$/, // ID selectors
      /^\[[a-zA-Z0-9_-]+=["'][^"']*["']\]$/, // Attribute with value
      /^[a-zA-Z0-9_-]+:nth-(?:child|of-type)\(\d+\)$/ // nth-child selectors
    ];
    
    this.blockedSelectorPatterns = [
      /javascript:/i, // JavaScript URLs
      /expression\(/i, // CSS expressions
      /url\(/i, // CSS URLs
      /import/i, // CSS imports
      /<|>/, // HTML tags
      /\{|\}/, // CSS blocks
      /;/, // Statement terminators
    ];
  }

  /**
   * SECURITY FIX: Validate CSS selectors to prevent injection attacks
   * @param {string} selector - CSS selector to validate
   * @returns {Object} Validation result with success flag and sanitized selector
   */
  _validateCSSSelector(selector) {
    if (!selector || typeof selector !== 'string') {
      return {
        valid: false,
        error: 'Selector must be a non-empty string',
        sanitized: ''
      };
    }

    // Check against blocked patterns first
    for (const pattern of this.blockedSelectorPatterns) {
      if (pattern.test(selector)) {
        console.error(`🚨 Blocked dangerous selector pattern: ${selector}`);
        return {
          valid: false,
          error: 'Selector contains dangerous patterns',
          sanitized: ''
        };
      }
    }

    // Limit selector length to prevent DoS
    if (selector.length > 200) {
      return {
        valid: false,
        error: 'Selector too long (max 200 characters)',
        sanitized: ''
      };
    }

    // Check if selector matches allowed patterns
    const isAllowed = this.allowedSelectorPatterns.some(pattern => pattern.test(selector));
    
    if (!isAllowed) {
      // Try to sanitize complex selectors by removing spaces and validating parts
      const sanitized = selector
        .replace(/\s+/g, ' ') // Normalize whitespace
        .replace(/[^a-zA-Z0-9_\-\[\]="'#.:()]/g, '') // Remove dangerous chars
        .trim();
      
      // Test if sanitized version is safe
      if (sanitized.length < selector.length * 0.8) {
        return {
          valid: false,
          error: 'Selector contains too many invalid characters',
          sanitized: ''
        };
      }
      
      return {
        valid: true,
        warning: 'Selector was sanitized',
        sanitized: sanitized
      };
    }

    // Test that selector is actually valid CSS
    try {
      document.querySelector(selector);
      return {
        valid: true,
        sanitized: selector
      };
    } catch (error) {
      return {
        valid: false,
        error: 'Invalid CSS selector syntax',
        sanitized: ''
      };
    }
  }

  /**
   * Set up message listener
   */
  setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      console.log('📨 Message received:', request.action);

      (async () => {
        try {
          // ISSUE #8 FIX: Validate message before processing
          await this._validateMessage(request, sender, sendResponse);

          // Route to appropriate handler
          await this._routeMessage(request, sendResponse);
        } catch (error) {
          console.error('❌ Message handler error:', error);
          sendResponse({ success: false, message: error.message });
        }
      })();

      return true; // Keep channel open for async response
    });

    console.log('✅ Message listener configured');
  }

  /**
   * Validate incoming message
   */
  async _validateMessage(request, sender, sendResponse) {
    // Basic sender validation
    if (!sender || sender.id !== chrome.runtime.id) {
      console.error('🚨 Invalid sender:', sender?.id);
      sendResponse({
        success: false,
        message: 'Invalid sender',
        code: 'INVALID_SENDER'
      });
      throw new Error('Invalid sender');
    }

    // Full validation if validator loaded
    if (this.messageValidator) {
      const validation = await this.messageValidator.validate(request, sender);

      if (!validation.valid) {
        console.error('🚨 Message validation failed:', validation.error);
        sendResponse({
          success: false,
          message: validation.error,
          code: validation.code
        });
        throw new Error(validation.error);
      }
    }
  }

  /**
   * Route message to appropriate handler
   */
  async _routeMessage(request, sendResponse) {
    if (!this.formAutomation) {
      sendResponse({ success: false, message: 'Form automation not initialized' });
      return;
    }

    switch (request.action) {
      case 'ping':
        // Readiness check for popup.js
        sendResponse({ ready: true, version: '1.2.0' });
        break;

      case 'fillForm':
        await this._handleFillForm(sendResponse);
        break;

      case 'getFormStats':
        await this._handleGetStats(sendResponse);
        break;

      case 'autoSelectDropdowns':
        await this._handleAutoSelect(sendResponse);
        break;

      case 'autoCheckBoxes':
        await this._handleAutoCheck(sendResponse);
        break;

      case 'autoClickRadios':
        await this._handleAutoRadio(sendResponse);
        break;

      case 'clearForm':
        await this._handleClearForm(sendResponse);
        break;

      case 'focusFirstField':
        await this._handleFocusFirst(sendResponse);
        break;

      case 'clickSubmit':
        await this._handleClickSubmit(sendResponse);
        break;

      case 'aiAnalyzeForm':
        await this._handleAIAnalyze(sendResponse);
        break;

      case 'aiAnalyzeElement':
        await this._handleAIAnalyzeElement(request, sendResponse);
        break;

      case 'activateElementSelector':
        await this._handleActivateElementSelector(sendResponse);
        break;

      case 'updateConfig':
        sendResponse({ success: true, message: 'Using universal field mappings' });
        break;

      // Enhanced features
      case 'startRecording':
        await this._handleStartRecording(sendResponse);
        break;

      case 'stopRecording':
        await this._handleStopRecording(sendResponse);
        break;

      case 'executeUserScript':
        await this._handleExecuteUserScript(request, sendResponse);
        break;

      case 'testUserScript':
        await this._handleTestUserScript(request, sendResponse);
        break;

      case 'findElements':
        await this._handleFindElements(request, sendResponse);
        break;

      case 'waitForElements':
        await this._handleWaitForElements(request, sendResponse);
        break;

      case 'showStatus':
        await this._handleShowStatus(request, sendResponse);
        break;

      case 'hideStatus':
        await this._handleHideStatus(sendResponse);
        break;

      case 'exportRecordedActions':
        await this._handleExportActions(request, sendResponse);
        break;

      case 'importActions':
        await this._handleImportActions(request, sendResponse);
        break;

      default:
        sendResponse({ success: false, message: `Unknown action: ${request.action}` });
    }
  }

  /**
   * Handle fillForm action
   */
  async _handleFillForm(sendResponse) {
    try {
      console.log('🚀 Starting form fill...');
      const result = await this.formAutomation.detectAndFillForm();
      console.log('📤 Sending result:', result);
      sendResponse(result);
    } catch (error) {
      console.error('❌ Fill error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillForm',
          severity: 'high'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle getFormStats action
   */
  async _handleGetStats(sendResponse) {
    try {
      console.log('🔍 Getting form stats...');
      const stats = await this.formAutomation.getFormStats();
      console.log('📊 Stats:', stats);
      sendResponse({ success: true, stats });
    } catch (error) {
      console.error('❌ Stats error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'getFormStats',
          severity: 'low'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle autoSelectDropdowns action
   */
  async _handleAutoSelect(sendResponse) {
    try {
      console.log('📋 Auto-selecting dropdowns...');
      const result = await this.formAutomation.autoSelectAllDropdowns();
      sendResponse(result);
    } catch (error) {
      console.error('❌ Auto-select error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'autoSelectDropdowns',
          severity: 'medium'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle autoCheckBoxes action
   */
  async _handleAutoCheck(sendResponse) {
    try {
      console.log('☑️ Auto-checking checkboxes...');
      const result = await this.formAutomation.autoCheckAllBoxes();
      sendResponse(result);
    } catch (error) {
      console.error('❌ Auto-check error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'autoCheckBoxes',
          severity: 'medium'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle autoClickRadios action
   */
  async _handleAutoRadio(sendResponse) {
    try {
      console.log('🔘 Auto-clicking radio buttons...');
      const result = await this.formAutomation.autoClickRadioButtons();
      sendResponse(result);
    } catch (error) {
      console.error('❌ Auto-radio error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'autoClickRadios',
          severity: 'medium'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle clearForm action
   */
  async _handleClearForm(sendResponse) {
    try {
      console.log('🧹 Clearing form...');
      const result = await this.formAutomation.clearAllFields();
      sendResponse(result);
    } catch (error) {
      console.error('❌ Clear error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'clearForm',
          severity: 'low'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle focusFirstField action
   */
  async _handleFocusFirst(sendResponse) {
    try {
      console.log('🎯 Focusing first field...');
      const result = await this.formAutomation.focusFirstField();
      sendResponse(result);
    } catch (error) {
      console.error('❌ Focus error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'focusFirstField',
          severity: 'low'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle clickSubmit action
   */
  async _handleClickSubmit(sendResponse) {
    try {
      console.log('🚀 Clicking submit...');
      const result = await this.formAutomation.clickSubmitButton();
      sendResponse(result);
    } catch (error) {
      console.error('❌ Submit click error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'clickSubmit',
          severity: 'medium'
        });
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle AI form analysis action
   */
  async _handleAIAnalyze(sendResponse) {
    try {
      console.log('🤖 AI analyzing form...');

      // Check if AI Field Mapper is available
      if (typeof AIFieldMapper === 'undefined') {
        sendResponse({
          success: false,
          message: 'AI Field Mapper module not loaded'
        });
        return;
      }

      // Get API key from storage
      const config = await chrome.storage.local.get(['openaiApiKey', 'openaiModel', 'aiConfidenceThreshold']);

      if (!config.openaiApiKey) {
        sendResponse({
          success: false,
          message: 'OpenAI API key not configured. Please set it in AI Settings.'
        });
        return;
      }

      // Initialize AI mapper
      // eslint-disable-next-line no-undef
      const aiMapper = new AIFieldMapper({
        storageController: this.formAutomation?.dependencies?.storageController,
        logger: console
      });

      await aiMapper.initialize(config.openaiApiKey);

      // Set model and confidence threshold
      if (config.openaiModel) {
        aiMapper.model = config.openaiModel;
      }
      if (config.aiConfidenceThreshold) {
        aiMapper.confidenceThreshold = config.aiConfidenceThreshold;
      }

      // Find all forms on page
      const forms = document.querySelectorAll('form');
      let allSuggestions = [];

      if (forms.length === 0) {
        // No forms found, analyze all inputs on page
        const fakeForm = document.body;
        allSuggestions = await aiMapper.analyzeForm(fakeForm);
      } else {
        // Analyze each form
        for (const form of forms) {
          const suggestions = await aiMapper.analyzeForm(form);
          allSuggestions = allSuggestions.concat(suggestions);
        }
      }

      // Apply suggestions with auto-apply for high-confidence ones
      const results = await aiMapper.applySuggestions(allSuggestions, true);

      sendResponse({
        success: true,
        message: `AI analysis complete. Applied: ${results.applied.length}, Pending: ${results.pending.length}`,
        suggestions: allSuggestions,
        applied: results.applied.length,
        pending: results.pending.length,
        errors: results.errors.length
      });
    } catch (error) {
      console.error('❌ AI analysis error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'aiAnalyzeForm',
          severity: 'medium'
        });
      }
      sendResponse({
        success: false,
        message: 'AI analysis failed: ' + error.message
      });
    }
  }

  /**
   * Handle AI analysis of specific element
   * This is the USER'S PREFERRED METHOD - analyze specific element sent from user
   */
  async _handleAIAnalyzeElement(request, sendResponse) {
    try {
      console.log('🧠 AI analyzing specific element...');

      // SECURITY FIX: Validate CSS selector before using it
      const validation = this._validateCSSSelector(request.selector);
      if (!validation.valid) {
        sendResponse({
          success: false,
          message: `Invalid CSS selector: ${validation.error}`
        });
        return;
      }

      // Use sanitized selector
      const safeSelector = validation.sanitized;
      if (validation.warning) {
        console.warn(`⚠️ ${validation.warning}: ${request.selector} → ${safeSelector}`);
      }

      // Check if AIFieldMapper is available
      if (typeof AIFieldMapper === 'undefined') {
        throw new Error('AIFieldMapper module not loaded');
      }

      // Get API key from storage
      const config = await chrome.storage.local.get(['openaiApiKey', 'openaiModel', 'aiConfidenceThreshold']);

      if (!config.openaiApiKey) {
        sendResponse({
          success: false,
          message: 'OpenAI API key not configured. Please set it in AI Settings.'
        });
        return;
      }

      // Initialize AI mapper
      // eslint-disable-next-line no-undef
      const aiMapper = new AIFieldMapper({
        storageController: typeof storageController !== 'undefined' ? storageController : null
      });
      await aiMapper.initialize(config.openaiApiKey, {
        model: config.openaiModel || 'gpt-4o-mini',
        confidenceThreshold: config.aiConfidenceThreshold || 0.7
      });

      // Get element from sanitized selector
      const element = document.querySelector(safeSelector);
      if (!element) {
        sendResponse({
          success: false,
          message: `Element not found: ${safeSelector}`
        });
        return;
      }

      console.log('🎯 Analyzing element:', element);

      // Analyze single element
      const suggestions = await aiMapper.analyzeElement(element);

      console.log(`✅ AI analysis complete: ${suggestions.length} suggestion(s)`);

      // Apply suggestions with confidence threshold
      const threshold = config.aiConfidenceThreshold || 0.7;
      const applied = await aiMapper.applySuggestions(suggestions, threshold);

      sendResponse({
        success: true,
        message: 'AI analysis complete for element',
        data: {
          applied: applied.length,
          pending: suggestions.length - applied.length,
          suggestions: suggestions,
          selectorUsed: safeSelector
        }
      });
    } catch (error) {
      console.error('❌ AI element analysis error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'aiAnalyzeElement',
          severity: 'medium'
        });
      }
      sendResponse({
        success: false,
        message: 'AI element analysis failed: ' + error.message
      });
    }
  }

  /**
   * Handle activation of element selector mode
   * Allows user to visually select element on page
   */
  async _handleActivateElementSelector(sendResponse) {
    try {
      console.log('🎯 Activating element selector...');

      // Check if ElementSelector is available
      if (typeof ElementSelector === 'undefined') {
        throw new Error('ElementSelector module not loaded');
      }

      // Create element selector instance
      // eslint-disable-next-line no-undef
      const selector = new ElementSelector();

      // Activate selector
      selector.activate(async (element) => {
        console.log('✅ Element selected by user:', element);

        // Generate unique selector for this element
        const cssSelector = this._generateCSSSelector(element);

        // Send message to analyze this element
        chrome.runtime.sendMessage(
          {
            action: 'aiAnalyzeElement',
            selector: cssSelector
          },
          (response) => {
            if (response.success) {
              console.log('✅ Element analyzed successfully');
            } else {
              console.error('❌ Element analysis failed:', response.message);
            }
          }
        );
      });

      sendResponse({
        success: true,
        message: 'Element selector activated'
      });
    } catch (error) {
      console.error('❌ Element selector error:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'activateElementSelector',
          severity: 'medium'
        });
      }
      sendResponse({
        success: false,
        message: 'Element selector failed: ' + error.message
      });
    }
  }

  /**
   * Generate unique CSS selector for element
   */
  _generateCSSSelector(element) {
    // If element has ID, use it
    if (element.id) {
      return `#${element.id}`;
    }

    // If element has unique name
    if (element.name) {
      const siblings = document.querySelectorAll(`[name="${element.name}"]`);
      if (siblings.length === 1) {
        return `[name="${element.name}"]`;
      }
    }

    // Build path from parent hierarchy
    const path = [];
    let current = element;

    while (current && current.tagName) {
      let selector = current.tagName.toLowerCase();

      if (current.className) {
        const classes = Array.from(current.classList).join('.');
        if (classes) {
          selector += `.${classes}`;
        }
      }

      // Add nth-child if needed for uniqueness
      const parent = current.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((child) => child.tagName === current.tagName);
        if (siblings.length > 1) {
          const index = siblings.indexOf(current) + 1;
          selector += `:nth-of-type(${index})`;
        }
      }

      path.unshift(selector);
      current = parent;

      // Stop at form or body
      if (current && (current.tagName === 'FORM' || current.tagName === 'BODY')) {
        break;
      }
    }

    return path.join(' > ');
  }

  /**
   * Enhanced Action Handlers for New Features
   */

  /**
   * Handle start recording action
   */
  async _handleStartRecording(sendResponse) {
    try {
      if (!this.recordingWizard) {
        sendResponse({ success: false, message: 'Recording wizard not available' });
        return;
      }

      console.log('🎬 Starting action recording...');
      const result = await this.recordingWizard.startRecording();
      
      if (this.statusBar) {
        this.statusBar.info('🎬 Recording started - interact with the page');
      }

      sendResponse({ 
        success: result, 
        message: result ? 'Recording started' : 'Recording already in progress' 
      });
    } catch (error) {
      console.error('❌ Start recording error:', error);
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle stop recording action
   */
  async _handleStopRecording(sendResponse) {
    try {
      if (!this.recordingWizard) {
        sendResponse({ success: false, message: 'Recording wizard not available' });
        return;
      }

      console.log('⏹️ Stopping action recording...');
      const actions = this.recordingWizard.stopRecording();
      
      if (this.statusBar) {
        this.statusBar.success(`🎬 Recording stopped - ${actions.length} actions captured`);
      }

      sendResponse({ 
        success: true, 
        message: `Recording stopped - ${actions.length} actions captured`,
        actions: actions
      });
    } catch (error) {
      console.error('❌ Stop recording error:', error);
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle execute user script action
   */
  async _handleExecuteUserScript(request, sendResponse) {
    try {
      if (!this.userScriptExecutor) {
        sendResponse({ success: false, message: 'User script executor not available' });
        return;
      }

      const { script, context = {} } = request;
      if (!script || !script.value) {
        sendResponse({ success: false, message: 'Script value is required' });
        return;
      }

      console.log('🚀 Executing user script...');
      
      if (this.statusBar) {
        this.statusBar.info('🚀 Executing user script...');
      }

      const result = await this.userScriptExecutor.executeScript(script, context);
      
      if (this.statusBar) {
        if (result.success) {
          this.statusBar.success(`✅ Script executed successfully`);
        } else {
          this.statusBar.error(`❌ Script failed: ${result.error}`);
        }
      }

      sendResponse(result);
    } catch (error) {
      console.error('❌ Execute script error:', error);
      if (this.statusBar) {
        this.statusBar.error(`❌ Script execution failed: ${error.message}`);
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle test user script action
   */
  async _handleTestUserScript(request, sendResponse) {
    try {
      if (!this.userScriptExecutor) {
        sendResponse({ success: false, message: 'User script executor not available' });
        return;
      }

      const { script } = request;
      if (!script) {
        sendResponse({ success: false, message: 'Script is required' });
        return;
      }

      console.log('🧪 Testing user script...');
      const result = this.userScriptExecutor.testScript(script);
      
      sendResponse({ 
        success: true, 
        valid: result.valid,
        error: result.error
      });
    } catch (error) {
      console.error('❌ Test script error:', error);
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle find elements action
   */
  async _handleFindElements(request, sendResponse) {
    try {
      const { selector, options = {} } = request;
      if (!selector) {
        sendResponse({ success: false, message: 'Selector is required' });
        return;
      }

      console.log('🔍 Finding elements with selector:', selector);
      
      // Use advanced element selector if available
      let elements;
      if (window.elementSelector) {
        elements = await window.elementSelector.getElements(selector, options);
      } else {
        elements = Array.from(document.querySelectorAll(selector));
      }

      sendResponse({ 
        success: true, 
        count: elements.length,
        elements: elements.map(el => ({
          tagName: el.tagName,
          id: el.id,
          className: el.className,
          textContent: el.textContent?.substring(0, 100)
        }))
      });
    } catch (error) {
      console.error('❌ Find elements error:', error);
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle wait for elements action
   */
  async _handleWaitForElements(request, sendResponse) {
    try {
      const { selector, options = {} } = request;
      if (!selector) {
        sendResponse({ success: false, message: 'Selector is required' });
        return;
      }

      console.log('⏳ Waiting for elements:', selector);
      
      if (this.statusBar) {
        this.statusBar.info(`⏳ Waiting for elements: ${selector}`);
      }

      // Use advanced element selector if available
      let elements;
      if (window.elementSelector && window.elementSelector.waitForElements) {
        elements = await window.elementSelector.waitForElements(selector, options);
      } else {
        // Fallback implementation
        const timeout = options.timeout || 10000;
        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
          elements = Array.from(document.querySelectorAll(selector));
          if (elements.length > 0) break;
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      if (this.statusBar) {
        if (elements && elements.length > 0) {
          this.statusBar.success(`✅ Found ${elements.length} elements`);
        } else {
          this.statusBar.warning('⚠️ No elements found within timeout');
        }
      }

      sendResponse({ 
        success: elements && elements.length > 0, 
        count: elements ? elements.length : 0,
        message: elements && elements.length > 0 ? 
          `Found ${elements.length} elements` : 
          'No elements found within timeout'
      });
    } catch (error) {
      console.error('❌ Wait for elements error:', error);
      if (this.statusBar) {
        this.statusBar.error(`❌ Wait failed: ${error.message}`);
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle show status action
   */
  async _handleShowStatus(request, sendResponse) {
    try {
      if (!this.statusBar) {
        sendResponse({ success: false, message: 'Status bar not available' });
        return;
      }

      const { message, type = 'info', options = {} } = request;
      if (!message) {
        sendResponse({ success: false, message: 'Message is required' });
        return;
      }

      const messageId = this.statusBar.show(message, type, options);
      
      sendResponse({ 
        success: true, 
        messageId: messageId
      });
    } catch (error) {
      console.error('❌ Show status error:', error);
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle hide status action
   */
  async _handleHideStatus(sendResponse) {
    try {
      if (!this.statusBar) {
        sendResponse({ success: false, message: 'Status bar not available' });
        return;
      }

      this.statusBar.hide();
      
      sendResponse({ success: true });
    } catch (error) {
      console.error('❌ Hide status error:', error);
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle export recorded actions
   */
  async _handleExportActions(request, sendResponse) {
    try {
      if (!this.recordingWizard) {
        sendResponse({ success: false, message: 'Recording wizard not available' });
        return;
      }

      const actions = this.recordingWizard.getActions();
      const config = {
        name: request.name || `Recorded Actions ${new Date().toLocaleString()}`,
        url: window.location.href,
        actions: actions,
        timestamp: Date.now(),
        version: '1.0.0'
      };

      // Send to background for download or storage
      chrome.runtime.sendMessage({
        action: 'downloadFile',
        filename: 'recorded-actions.json',
        content: JSON.stringify(config, null, 2),
        mimeType: 'application/json'
      }).catch(err => {
        console.warn('Could not send to background:', err);
      });

      sendResponse({ 
        success: true, 
        config: config,
        message: 'Actions exported successfully'
      });
    } catch (error) {
      console.error('❌ Export actions error:', error);
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Handle import actions
   */
  async _handleImportActions(request, sendResponse) {
    try {
      const { config } = request;
      if (!config || !config.actions) {
        sendResponse({ success: false, message: 'Valid configuration is required' });
        return;
      }

      // Validate and process imported actions
      const processedActions = this._validateImportedActions(config.actions);
      
      if (this.statusBar) {
        this.statusBar.success(`✅ Imported ${processedActions.length} actions`);
      }

      sendResponse({ 
        success: true, 
        actions: processedActions,
        message: `Imported ${processedActions.length} actions successfully`
      });
    } catch (error) {
      console.error('❌ Import actions error:', error);
      if (this.statusBar) {
        this.statusBar.error(`❌ Import failed: ${error.message}`);
      }
      sendResponse({ success: false, message: error.message });
    }
  }

  /**
   * Validate imported actions
   */
  _validateImportedActions(actions) {
    if (!Array.isArray(actions)) {
      throw new Error('Actions must be an array');
    }

    return actions.filter(action => {
      // Basic validation
      if (!action || typeof action !== 'object') return false;
      if (!action.type || !action.elementFinder) return false;
      
      // Validate selector safety
      const selectorValidation = this._validateCSSSelector(action.elementFinder);
      if (!selectorValidation.valid) return false;
      
      return true;
    });
  }
}

console.log('✅ EventHandler module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EventHandler };
}
