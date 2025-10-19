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

    this.storage = new StorageManager({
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
      return await this.errorHandler.boundary(
        async () => await this.storage.initialize(),
        {
          fallback: false,
          context: { operation: 'initialize', critical: true },
          onError: (result) => {
            console.error('🚨 Initialization failed:', result.userMessage);
          }
        }
      );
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

    for (const [fieldName, mapping] of Object.entries(fieldMappings)) {
      if (!mapping || !mapping.selectors || !mapping.data) {
        continue;
      }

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
            filledCount++;
            break; // First successful selector wins
          }
        }

        // Try textarea
        if (!filled) {
          const textarea = document.querySelector(`textarea${selector}`);
          if (textarea) {
            filled = await this.filler.fillTextarea(selector, mapping.data);
            if (filled) {
              filledCount++;
              break;
            }
          }
        }

        // Try select
        if (!filled) {
          const select = document.querySelector(`select${selector}`);
          if (select) {
            filled = await this.filler.selectOption(selector, mapping.data);
            if (filled) {
              filledCount++;
              break;
            }
          }
        }

        if (filled) break;
      }

      // Small delay between fields
      await this._sleep(50);
    }

    return filledCount;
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
    try {
      const dropdowns = this.detector.findAllDropdowns();
      let selectedCount = 0;

      for (const dropdown of dropdowns) {
        if (dropdown.options.length > 1) {
          dropdown.selectedIndex = 1; // Select first non-default option
          this.filler.triggerEvents(dropdown);
          selectedCount++;
        }
      }

      const message = `Auto-selected ${selectedCount} dropdown${selectedCount !== 1 ? 's' : ''}`;
      console.log(`✅ ${message}`);
      return { success: true, message, selectedCount };
    } catch (error) {
      console.error('❌ Error auto-selecting dropdowns:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Auto-check all checkboxes
   */
  async autoCheckAllBoxes() {
    try {
      const checkboxes = this.detector.findAllCheckboxes();
      let checkedCount = 0;

      for (const checkbox of checkboxes) {
        if (!checkbox.checked) {
          checkbox.checked = true;
          this.filler.triggerEvents(checkbox);
          checkedCount++;
        }
      }

      const message = `Auto-checked ${checkedCount} checkbox${checkedCount !== 1 ? 'es' : ''}`;
      console.log(`✅ ${message}`);
      return { success: true, message, checkedCount };
    } catch (error) {
      console.error('❌ Error auto-checking boxes:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Auto-click radio buttons (first in each group)
   */
  async autoClickRadioButtons() {
    try {
      const radioGroups = this.detector.findAllRadioGroups();
      let clickedCount = 0;

      for (const [groupName, radios] of radioGroups) {
        if (radios.length > 0 && !radios.some(r => r.checked)) {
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
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

console.log('✅ FormAutomation module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FormAutomation };
}
