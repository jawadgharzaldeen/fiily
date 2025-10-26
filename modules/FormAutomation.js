/**
 * FormAutomation Module - Main Orchestrator
 *
 * Coordinates between all modules:
 * - FormDetector: Find fields
 * - FieldFiller: Fill fields
 * - StorageManager: Load configurations
 * - EventHandler: Handle messages
 */

class FormAutomation {
  constructor(dependencies = {}) {
    // External dependencies
    this.fieldIndexer = dependencies.fieldIndexer || null;
    this.inputSanitizer = dependencies.inputSanitizer || null;
    this.errorHandler = dependencies.errorHandler || null;
    this.storageController = dependencies.storageController || null;
    this.configLoader = dependencies.configLoader || null;

    // Initialize modules
    this.detector = new FormDetector({
      fieldIndexer: this.fieldIndexer,
      errorHandler: this.errorHandler
    });

    this.filler = new FieldFiller({
      inputSanitizer: this.inputSanitizer,
      errorHandler: this.errorHandler
    });

    this.storage = new FormStorageManager({
      storageController: this.storageController,
      configLoader: this.configLoader,
      errorHandler: this.errorHandler
    });

    // State
    this.isRunning = false;
    this.currentField = null;
  }

  /**
   * Initialize form automation
   */
  async initialize() {
    if (this.storage.isInitialized()) {
      console.log('ℹ️ Already initialized');
      return true;
    }

    console.log('🔧 Initializing FormAutomation...');

    // Use error boundary if available
    if (this.errorHandler) {
      return await this.errorHandler.boundary(async () => await this.storage.initialize(), {
        fallback: false,
        context: { operation: 'initialize', critical: true },
        onError: (result) => {
          console.error('🚨 Initialization failed:', result.userMessage);
        }
      });
    }

    return await this.storage.initialize();
  }

  /**
   * Detect and fill form fields
   */
  async detectAndFillForm() {
    if (this.isRunning) {
      console.log('⚠️ Form filling already in progress');
      return { success: false, message: 'Form filling already in progress' };
    }

    if (!this.storage.isInitialized()) {
      await this.initialize();
    }

    this.isRunning = true;

    try {
      console.log('🔍 Scanning page for form fields...');
      const fieldMappings = this.storage.getFieldMappings();
      const filledFields = await this._fillAllFields(fieldMappings);

      this.isRunning = false;

      if (filledFields > 0) {
        const message = `Successfully filled ${filledFields} field${filledFields !== 1 ? 's' : ''}`;
        console.log(`✅ ${message}`);
        return { success: true, message, filledFields };
      } else {
        console.log('⚠️ No fields were filled');
        return { success: false, message: 'No matching fields found to fill' };
      }
    } catch (error) {
      this.isRunning = false;
      console.error('❌ Error during form fill:', error);

      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'detectAndFillForm',
          severity: 'high'
        });
      }

      return { success: false, message: error.message };
    }
  }

  /**
   * Fill all fields on page
   */
  async _fillAllFields(fieldMappings) {
    let filledCount = 0;

    for (const mapping of Object.values(fieldMappings)) {
      if (!mapping || !mapping.selectors || !mapping.data) {
        continue;
      }

      // ERROR BOUNDARY FIX: Wrap each field operation in error boundary
      const fieldResult = await this._safelyFillField(mapping);
      if (fieldResult.success) {
        filledCount++;
      }

      // Small delay between fields
      await this._sleep(50);
    }

    return filledCount;
  }

  /**
   * ERROR BOUNDARY FIX: Safely fill a single field with error isolation
   * @param {Object} mapping - Field mapping with selectors and data
   * @returns {Object} Result object with success flag
   */
  async _safelyFillField(mapping) {
    // Use error boundary if available
    if (this.errorHandler) {
      return await this.errorHandler.boundary(
        async () => {
          return await this._attemptFieldFill(mapping);
        },
        {
          fallback: { success: false, error: 'Field fill failed safely' },
          context: { 
            operation: 'fillField',
            fieldData: mapping.data?.substring(0, 50) || 'undefined'
          },
          onError: (result) => {
            console.warn(`⚠️ Field fill failed gracefully: ${result.error.message}`);
          }
        }
      );
    } else {
      // Fallback if error handler not available
      try {
        return await this._attemptFieldFill(mapping);
      } catch (error) {
        console.error('❌ Field fill error (no error handler):', error);
        return { success: false, error: error.message };
      }
    }
  }

  /**
   * ERROR BOUNDARY FIX: Attempt to fill a field with all selector variants
   * @param {Object} mapping - Field mapping with selectors and data  
   * @returns {Object} Result object with success flag
   */
  async _attemptFieldFill(mapping) {
    // Try each selector variant
    for (const selector of mapping.selectors) {
      let filled = false;

      // Try input field
      const input = document.querySelector(`input${selector}`);
      if (input) {
        const inputType = input.type?.toLowerCase() || 'text';

        if (inputType === 'checkbox') {
          filled = await this.filler.fillCheckbox(selector, mapping.data === 'true' || mapping.data === true);
        } else if (inputType === 'radio') {
          // Radio buttons handled separately
          continue;
        } else if (inputType === 'date' || inputType === 'datetime-local') {
          filled = await this.filler.fillDate(selector, mapping.data);
        } else if (inputType === 'range') {
          filled = await this.filler.fillRange(selector, mapping.data);
        } else if (inputType === 'color') {
          filled = await this.filler.fillColor(selector, mapping.data);
        } else if (inputType === 'file') {
          filled = await this.filler.handleFileInput(selector);
        } else {
          filled = await this.filler.fillInput(selector, mapping.data);
        }

        if (filled) {
          return { success: true, selector, inputType };
        }
      }

      // Try textarea
      if (!filled) {
        const textarea = document.querySelector(`textarea${selector}`);
        if (textarea) {
          filled = await this.filler.fillTextarea(selector, mapping.data);
          if (filled) {
            return { success: true, selector, elementType: 'textarea' };
          }
        }
      }

      // Try select
      if (!filled) {
        const select = document.querySelector(`select${selector}`);
        if (select) {
          filled = await this.filler.selectOption(selector, mapping.data);
          if (filled) {
            return { success: true, selector, elementType: 'select' };
          }
        }
      }

      if (filled) {
        return { success: true, selector };
      }
    }

    return { success: false, error: 'No matching elements found for any selector' };
  }

  /**
   * Get form statistics
   */
  async getFormStats() {
    if (!this.storage.isInitialized()) {
      await this.initialize();
    }

    const fieldMappings = this.storage.getFieldMappings();
    return await this.detector.getFormStats(fieldMappings);
  }

  /**
   * Auto-select all dropdowns (first option)
   */
  async autoSelectAllDropdowns() {
    // ERROR BOUNDARY FIX: Wrap dropdown operations
    if (this.errorHandler) {
      return await this.errorHandler.boundary(
        async () => await this._performAutoSelectDropdowns(),
        {
          fallback: { success: false, message: 'Auto-select failed safely', selectedCount: 0 },
          context: { operation: 'autoSelectDropdowns' }
        }
      );
    } else {
      return await this._performAutoSelectDropdowns();
    }
  }

  async _performAutoSelectDropdowns() {
    const dropdowns = this.detector.findAllDropdowns();
    let selectedCount = 0;

    for (const dropdown of dropdowns) {
      try {
        if (dropdown.options.length > 1) {
          dropdown.selectedIndex = 1; // Select first non-default option
          this.filler.triggerEvents(dropdown);
          selectedCount++;
        }
      } catch (error) {
        console.warn('⚠️ Failed to select dropdown option:', error);
        // Continue with other dropdowns
      }
    }

    const message = `Auto-selected ${selectedCount} dropdown${selectedCount !== 1 ? 's' : ''}`;
    console.log(`✅ ${message}`);
    return { success: true, message, selectedCount };
  }

  /**
   * Auto-check all checkboxes
   */
  async autoCheckAllBoxes() {
    // ERROR BOUNDARY FIX: Wrap checkbox operations
    if (this.errorHandler) {
      return await this.errorHandler.boundary(
        async () => await this._performAutoCheckBoxes(),
        {
          fallback: { success: false, message: 'Auto-check failed safely', checkedCount: 0 },
          context: { operation: 'autoCheckBoxes' }
        }
      );
    } else {
      return await this._performAutoCheckBoxes();
    }
  }

  async _performAutoCheckBoxes() {
    const checkboxes = this.detector.findAllCheckboxes();
    let checkedCount = 0;

    for (const checkbox of checkboxes) {
      try {
        if (!checkbox.checked) {
          checkbox.checked = true;
          this.filler.triggerEvents(checkbox);
          checkedCount++;
        }
      } catch (error) {
        console.warn('⚠️ Failed to check checkbox:', error);
        // Continue with other checkboxes
      }
    }

    const message = `Auto-checked ${checkedCount} checkbox${checkedCount !== 1 ? 'es' : ''}`;
    console.log(`✅ ${message}`);
    return { success: true, message, checkedCount };
  }

  /**
   * Auto-click radio buttons (first in each group)
   */
  async autoClickRadioButtons() {
    try {
      const radioGroups = this.detector.findAllRadioGroups();
      let clickedCount = 0;

      for (const radios of radioGroups.values()) {
        if (radios.length > 0 && !radios.some((r) => r.checked)) {
          radios[0].checked = true;
          this.filler.triggerEvents(radios[0]);
          clickedCount++;
        }
      }

      const message = `Auto-clicked ${clickedCount} radio group${clickedCount !== 1 ? 's' : ''}`;
      console.log(`✅ ${message}`);
      return { success: true, message, clickedCount };
    } catch (error) {
      console.error('❌ Error auto-clicking radios:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Clear all form fields
   */
  async clearAllFields() {
    try {
      const fields = this.detector.findAllClearableFields();
      let clearedCount = 0;

      for (const field of fields) {
        if (this.filler.clearField(field)) {
          clearedCount++;
        }
      }

      const message = `Cleared ${clearedCount} field${clearedCount !== 1 ? 's' : ''}`;
      console.log(`✅ ${message}`);
      return { success: true, message, clearedCount };
    } catch (error) {
      console.error('❌ Error clearing fields:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Focus first input field
   */
  async focusFirstField() {
    try {
      const firstField = this.detector.findFirstField();

      if (firstField) {
        firstField.focus();
        firstField.scrollIntoView({ behavior: 'smooth', block: 'center' });
        console.log('✅ Focused first field');
        return { success: true, message: 'Focused first field' };
      } else {
        console.log('⚠️ No focusable field found');
        return { success: false, message: 'No focusable field found' };
      }
    } catch (error) {
      console.error('❌ Error focusing first field:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Click submit button
   */
  async clickSubmitButton() {
    try {
      const submitButton = this.detector.findSubmitButton();

      if (submitButton) {
        submitButton.click();
        console.log('✅ Clicked submit button');
        return { success: true, message: 'Clicked submit button' };
      } else {
        console.log('⚠️ No submit button found');
        return { success: false, message: 'No submit button found' };
      }
    } catch (error) {
      console.error('❌ Error clicking submit:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Sleep utility
   */
  async _sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

console.log('✅ FormAutomation module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FormAutomation };
}
