/**
 * EventHandler Module - Message Listener & Orchestration
 * 
 * Responsibilities:
 * - Handle chrome.runtime.onMessage events
 * - Validate incoming messages
 * - Route actions to appropriate handlers
 * - Coordinate between modules
 */

class EventHandler {
  constructor(dependencies = {}) {
    this.formAutomation = dependencies.formAutomation || null;
    this.messageValidator = dependencies.messageValidator || null;
    this.errorHandler = dependencies.errorHandler || null;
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

      case 'updateConfig':
        sendResponse({ success: true, message: 'Using universal field mappings' });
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
}

console.log('✅ EventHandler module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EventHandler };
}
