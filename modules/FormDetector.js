/**
 * FormDetector Module - Field Detection Logic
 *
 * Responsibilities:
 * - Detect form fields on page
 * - Match fields to mappings
 * - Calculate form statistics
 * - Find specific field types (submit buttons, first field, etc.)
 */

class FormDetector {
  constructor(dependencies = {}) {
    this.fieldIndexer = dependencies.fieldIndexer || null;
    this.errorHandler = dependencies.errorHandler || null;
  }

  /**
   * Get form statistics - count fillable fields
   */
  async getFormStats(fieldMappings) {
    console.log('🔍 Analyzing page for form fields...');

    let totalFields = 0;
    const fieldTypes = {
      inputs: 0,
      textareas: 0,
      selects: 0,
      checkboxes: 0,
      radios: 0,
      dates: 0,
      files: 0
    };

    try {
      // Count each mapping's potential matches
      for (const [fieldName, mapping] of Object.entries(fieldMappings)) {
        if (!mapping || !mapping.selectors) {
          continue;
        }

        // Try each selector variant
        for (const selector of mapping.selectors) {
          // Check inputs
          const inputs = document.querySelectorAll(`input${selector}`);
          if (inputs.length > 0) {
            totalFields += inputs.length;

            // Categorize by type
            inputs.forEach((input) => {
              const type = input.type?.toLowerCase() || 'text';
              if (type === 'checkbox') {
                fieldTypes.checkboxes++;
              } else if (type === 'radio') {
                fieldTypes.radios++;
              } else if (type === 'date' || type === 'datetime-local') {
                fieldTypes.dates++;
              } else if (type === 'file') {
                fieldTypes.files++;
              } else {
                fieldTypes.inputs++;
              }
            });
            break; // First successful selector wins
          }

          // Check textareas
          const textareas = document.querySelectorAll(`textarea${selector}`);
          if (textareas.length > 0) {
            totalFields += textareas.length;
            fieldTypes.textareas += textareas.length;
            break;
          }

          // Check selects
          const selects = document.querySelectorAll(`select${selector}`);
          if (selects.length > 0) {
            totalFields += selects.length;
            fieldTypes.selects += selects.length;
            break;
          }
        }
      }

      console.log(`📊 Found ${totalFields} fillable fields:`, fieldTypes);

      return {
        totalFields,
        fieldTypes,
        hasForm: totalFields > 0
      };
    } catch (error) {
      console.error('❌ Error getting form stats:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'getFormStats',
          severity: 'low'
        });
      }
      throw error;
    }
  }

  /**
   * Find all dropdown/select elements on page
   */
  findAllDropdowns() {
    return Array.from(document.querySelectorAll('select'));
  }

  /**
   * Find all checkbox elements on page
   */
  findAllCheckboxes() {
    return Array.from(document.querySelectorAll('input[type="checkbox"]'));
  }

  /**
   * Find all radio button groups on page
   */
  findAllRadioGroups() {
    const radios = Array.from(document.querySelectorAll('input[type="radio"]'));
    const groups = new Map();

    radios.forEach((radio) => {
      const name = radio.name || radio.id || 'unnamed';
      if (!groups.has(name)) {
        groups.set(name, []);
      }
      groups.get(name).push(radio);
    });

    return groups;
  }

  /**
   * Find all clearable form fields
   */
  findAllClearableFields() {
    const inputs = Array.from(
      document.querySelectorAll('input:not([type="submit"]):not([type="button"]):not([type="image"])')
    );
    const textareas = Array.from(document.querySelectorAll('textarea'));
    const selects = Array.from(document.querySelectorAll('select'));

    return [...inputs, ...textareas, ...selects];
  }

  /**
   * Find first focusable input field
   */
  findFirstField() {
    const selectors = [
      'input[type="text"]:not([disabled]):not([readonly])',
      'input[type="email"]:not([disabled]):not([readonly])',
      'input[type="tel"]:not([disabled]):not([readonly])',
      'input[type="number"]:not([disabled]):not([readonly])',
      'input:not([type]):not([disabled]):not([readonly])',
      'textarea:not([disabled]):not([readonly])',
      'select:not([disabled])'
    ];

    for (const selector of selectors) {
      const field = document.querySelector(selector);
      if (field && this.isVisible(field)) {
        return field;
      }
    }

    return null;
  }

  /**
   * Find submit button on page
   */
  findSubmitButton() {
    // Try common submit button patterns
    const patterns = [
      'button[type="submit"]',
      'input[type="submit"]',
      'button:not([type])', // Default button type is submit
      '[role="button"][type="submit"]',
      'button.submit',
      'button.btn-submit',
      '#submit',
      '.submit-btn'
    ];

    for (const pattern of patterns) {
      const button = document.querySelector(pattern);
      if (button && this.isVisible(button)) {
        return button;
      }
    }

    // Fallback: Find button with text containing "submit"
    const allButtons = Array.from(document.querySelectorAll('button, input[type="button"]'));
    for (const button of allButtons) {
      const text = (button.textContent || button.value || '').toLowerCase();
      if (text.includes('submit') || text.includes('send') || text.includes('continue')) {
        if (this.isVisible(button)) {
          return button;
        }
      }
    }

    return null;
  }

  /**
   * Check if element is visible
   */
  isVisible(element) {
    if (!element) {
      return false;
    }

    const style = window.getComputedStyle(element);
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      style.opacity !== '0' &&
      element.offsetParent !== null
    );
  }

  /**
   * Find field by selector with fallback options
   */
  findField(selector) {
    // Try input first
    let field = document.querySelector(`input${selector}`);
    if (field) {
      return { element: field, type: 'input' };
    }

    // Try textarea
    field = document.querySelector(`textarea${selector}`);
    if (field) {
      return { element: field, type: 'textarea' };
    }

    // Try select
    field = document.querySelector(`select${selector}`);
    if (field) {
      return { element: field, type: 'select' };
    }

    return null;
  }

  /**
   * Find all matching fields for a selector
   */
  findAllFields(selector) {
    const inputs = Array.from(document.querySelectorAll(`input${selector}`));
    const textareas = Array.from(document.querySelectorAll(`textarea${selector}`));
    const selects = Array.from(document.querySelectorAll(`select${selector}`));

    return [...inputs, ...textareas, ...selects];
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FormDetector };
}

console.log('✅ FormDetector module loaded');
