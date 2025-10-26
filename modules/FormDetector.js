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
   * ENHANCED: Smart field finding with scoring system (Desktop extension approach)
   * Finds the BEST matching field, not just the first one
   * 
   * @param {string} serviceName - Name of the service/field (e.g., 'twitter', 'email')
   * @param {Array} serviceKeywords - Keywords to search for
   * @param {Array} selectors - CSS selectors to try
   * @returns {Object|null} - { element, score, matchType }
   */
  findFieldWithScoring(serviceName, serviceKeywords = [], selectors = []) {
    console.log(`🎯 Finding field for: ${serviceName}`);
    
    const allKeywords = [serviceName, ...serviceKeywords];
    
    // Helper to check if text matches any keyword
    const matchesKeywords = (text, keywords) => {
      if (!text) {
        return false;
      }
      text = text.toLowerCase();
      return keywords.some(kw => text.includes(kw.toLowerCase()));
    };
    
    // Helper to score a field's relevance
    const scoreField = (field) => {
      if (!field) {
        return -1000;
      }
      
      let score = 0;
      
      // 🎯 Direct attribute matches (highest priority)
      if (field.dataset && field.dataset.service?.toLowerCase() === serviceName.toLowerCase()) {
        score += 100;
      }
      if (field.id?.toLowerCase() === serviceName.toLowerCase()) {
        score += 90;
      }
      if (field.name?.toLowerCase() === serviceName.toLowerCase()) {
        score += 80;
      }
      
      // 🎯 Keyword matches in various attributes
      const placeholder = field.placeholder || '';
      const ariaLabel = field.getAttribute('aria-label') || '';
      const dataTestId = field.getAttribute('data-testid') || '';
      const dataName = field.getAttribute('data-name') || '';
      const className = field.className || '';
      
      if (matchesKeywords(placeholder, allKeywords)) {
        score += 60;
      }
      if (matchesKeywords(ariaLabel, allKeywords)) {
        score += 50;
      }
      if (matchesKeywords(className, allKeywords)) {
        score += 45;
      }
      if (matchesKeywords(dataTestId, allKeywords)) {
        score += 40;
      }
      if (matchesKeywords(dataName, allKeywords)) {
        score += 40;
      }
      
      // 🎯 Associated label text
      let labelText = '';
      if (field.id) {
        const labels = document.querySelectorAll(`label[for="${CSS.escape(field.id)}"]`);
        labels.forEach(lbl => labelText += ' ' + (lbl.textContent || ''));
      }
      const parentLabel = field.closest('label');
      if (parentLabel) {
        labelText += ' ' + (parentLabel.textContent || '');
      }
      
      if (matchesKeywords(labelText, allKeywords)) {
        score += 40;
      }
      
      // 🎯 Penalties for incorrect field types
      if (field.type === 'password' && serviceName.toLowerCase() !== 'password') {
        score -= 1000; // Never fill password fields with non-password data
      }
      if (field.type === 'hidden') {
        score -= 1000; // Never fill hidden fields
      }
      
      // 🎯 Visibility and usability penalties
      if (!this.isVisible(field)) {
        score -= 1000;
      }
      if (field.disabled || field.readOnly) {
        score -= 1000;
      }
      
      return score;
    };
    
    // 1️⃣ Try exact selectors first
    if (selectors && selectors.length > 0) {
      for (const selector of selectors) {
        try {
          const field = document.querySelector(selector);
          if (field && this.isVisible(field)) {
            const score = scoreField(field);
            if (score > 0) {
              console.log(`✅ Found via selector (score: ${score}): ${selector}`);
              return { element: field, score, matchType: 'selector' };
            }
          }
        } catch (e) {
          // Invalid selector, continue
          console.warn(`⚠️ Invalid selector: ${selector}`);
        }
      }
    }
    
    // 2️⃣ Fallback to keyword-based search across ALL inputs
    console.log(`🔍 Selector search failed, trying keyword search for: ${serviceName}`);
    
    const potentialFields = document.querySelectorAll(
      'input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea, select'
    );
    
    // Score and sort all fields
    const scoredFields = Array.from(potentialFields)
      .map(field => ({ field, score: scoreField(field) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score);
    
    // Return the highest scoring field
    if (scoredFields.length > 0) {
      const best = scoredFields[0];
      console.log(`✅ Found via keywords (score: ${best.score}):`, {
        id: best.field.id || 'no-id',
        name: best.field.name || 'no-name',
        placeholder: best.field.placeholder || 'no-placeholder'
      });
      return { element: best.field, score: best.score, matchType: 'keyword' };
    }
    
    console.log(`❌ No suitable field found for: ${serviceName}`);
    return null;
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
      for (const mapping of Object.values(fieldMappings)) {
        if (!mapping || !mapping.selectors) {
          continue;
        }

        // Try each selector variant
        for (const selector of mapping.selectors) {
          // Build proper CSS selectors for the attribute
          const cssSelectors = [
            `input[name="${selector}"]`,
            `input[id="${selector}"]`,
            `input[class*="${selector}"]`,
            `input[placeholder*="${selector}" i]`
          ];
          
          // Check inputs with proper selectors
          let foundInputs = false;
          for (const cssSelector of cssSelectors) {
            try {
              const inputs = document.querySelectorAll(cssSelector);
              if (inputs.length > 0) {
                totalFields += inputs.length;
                foundInputs = true;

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
            } catch (selectorError) {
              console.warn(`⚠️ Invalid CSS selector: ${cssSelector}`, selectorError);
              continue;
            }
          }

          // Check textareas if no inputs found
          if (!foundInputs) {
            const textareaSelectors = [
              `textarea[name="${selector}"]`,
              `textarea[id="${selector}"]`,
              `textarea[class*="${selector}"]`,
              `textarea[placeholder*="${selector}" i]`
            ];
            
            for (const cssSelector of textareaSelectors) {
              try {
                const textareas = document.querySelectorAll(cssSelector);
                if (textareas.length > 0) {
                  totalFields += textareas.length;
                  fieldTypes.textareas += textareas.length;
                  break;
                }
              } catch (selectorError) {
                console.warn(`⚠️ Invalid textarea CSS selector: ${cssSelector}`, selectorError);
                continue;
              }
            }
          }

          // Check selects if no inputs or textareas found
          if (!foundInputs) {
            const selectSelectors = [
              `select[name="${selector}"]`,
              `select[id="${selector}"]`,
              `select[class*="${selector}"]`
            ];
            
            for (const cssSelector of selectSelectors) {
              try {
                const selects = document.querySelectorAll(cssSelector);
                if (selects.length > 0) {
                  totalFields += selects.length;
                  fieldTypes.selects += selects.length;
                  break;
                }
              } catch (selectorError) {
                console.warn(`⚠️ Invalid select CSS selector: ${cssSelector}`, selectorError);
                continue;
              }
            }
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
