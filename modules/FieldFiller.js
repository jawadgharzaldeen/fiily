/**
 * FieldFiller Module - Field Filling Strategies
 * 
 * Responsibilities:
 * - Fill text inputs and textareas
 * - Handle checkboxes and radio buttons
 * - Manage select/dropdown options
 * - Special input types (date, color, range, file)
 * - Trigger change events
 */

class FieldFiller {
  constructor(dependencies = {}) {
    this.inputSanitizer = dependencies.inputSanitizer || null;
    this.errorHandler = dependencies.errorHandler || null;
  }

  /**
   * Fill text input field
   */
  async fillInput(selector, value, useTyping = false) {
    const element = document.querySelector(`input${selector}`);
    
    if (!element) {
      console.log(`⚠️ Input not found: input${selector}`);
      return false;
    }

    try {
      // Sanitize value if sanitizer available
      const sanitizedValue = this.inputSanitizer 
        ? this.inputSanitizer.sanitizeText(value)
        : value;

      if (useTyping) {
        // Simulate typing for better compatibility
        element.focus();
        element.value = '';
        
        for (let char of sanitizedValue) {
          element.value += char;
          element.dispatchEvent(new Event('input', { bubbles: true }));
          await this.sleep(10);
        }
      } else {
        // Direct value assignment (faster)
        element.value = sanitizedValue;
      }

      // Trigger events for frameworks (React, Angular, Vue)
      this.triggerEvents(element);
      
      console.log(`✅ Filled input: ${selector.substring(0, 50)}`);
      return true;
    } catch (error) {
      console.error(`❌ Error filling input ${selector}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillInput',
          context: { selector },
          severity: 'medium'
        });
      }
      return false;
    }
  }

  /**
   * Fill textarea field
   */
  async fillTextarea(selector, value) {
    const element = document.querySelector(`textarea${selector}`);
    
    if (!element) {
      console.log(`⚠️ Textarea not found: textarea${selector}`);
      return false;
    }

    try {
      // Sanitize value
      const sanitizedValue = this.inputSanitizer 
        ? this.inputSanitizer.sanitizeText(value)
        : value;

      element.value = sanitizedValue;
      this.triggerEvents(element);
      
      console.log(`✅ Filled textarea: ${selector.substring(0, 50)}`);
      return true;
    } catch (error) {
      console.error(`❌ Error filling textarea ${selector}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillTextarea',
          context: { selector },
          severity: 'medium'
        });
      }
      return false;
    }
  }

  /**
   * Select option in dropdown
   */
  async selectOption(selector, value) {
    const element = document.querySelector(`select${selector}`);
    
    if (!element) {
      console.log(`⚠️ Select not found: select${selector}`);
      return false;
    }

    try {
      const options = Array.from(element.options);
      
      // Try exact match first
      let matchedOption = options.find(opt => 
        opt.value === value || opt.text === value
      );

      // Try case-insensitive match
      if (!matchedOption) {
        const valueLower = value.toLowerCase();
        matchedOption = options.find(opt => 
          opt.value.toLowerCase() === valueLower || 
          opt.text.toLowerCase() === valueLower
        );
      }

      // Try partial match
      if (!matchedOption) {
        const valueLower = value.toLowerCase();
        matchedOption = options.find(opt => 
          opt.value.toLowerCase().includes(valueLower) || 
          opt.text.toLowerCase().includes(valueLower)
        );
      }

      if (matchedOption) {
        element.value = matchedOption.value;
        this.triggerEvents(element);
        
        // Support for jQuery/custom frameworks
        if (typeof jQuery !== 'undefined') {
          jQuery(element).trigger('change');
        }
        
        console.log(`✅ Selected option: ${matchedOption.text}`);
        return true;
      } else {
        console.log(`⚠️ No matching option found for: ${value}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ Error selecting option ${selector}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'selectOption',
          context: { selector, value },
          severity: 'medium'
        });
      }
      return false;
    }
  }

  /**
   * Fill checkbox field
   */
  async fillCheckbox(selector, shouldCheck = true) {
    const element = document.querySelector(`input[type="checkbox"]${selector}`);
    
    if (!element) {
      console.log(`⚠️ Checkbox not found: ${selector}`);
      return false;
    }

    try {
      if (element.checked !== shouldCheck) {
        element.checked = shouldCheck;
        this.triggerEvents(element);
        console.log(`✅ ${shouldCheck ? 'Checked' : 'Unchecked'} checkbox: ${selector.substring(0, 50)}`);
      }
      return true;
    } catch (error) {
      console.error(`❌ Error filling checkbox ${selector}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillCheckbox',
          context: { selector },
          severity: 'low'
        });
      }
      return false;
    }
  }

  /**
   * Fill date input field
   */
  async fillDate(selector, dateValue) {
    const element = document.querySelector(`input[type="date"]${selector}, input[type="datetime-local"]${selector}`);
    
    if (!element) {
      console.log(`⚠️ Date input not found: ${selector}`);
      return false;
    }

    try {
      element.value = dateValue;
      this.triggerEvents(element);
      console.log(`✅ Filled date: ${dateValue}`);
      return true;
    } catch (error) {
      console.error(`❌ Error filling date ${selector}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillDate',
          context: { selector },
          severity: 'low'
        });
      }
      return false;
    }
  }

  /**
   * Fill range input field
   */
  async fillRange(selector, value) {
    const element = document.querySelector(`input[type="range"]${selector}`);
    
    if (!element) {
      console.log(`⚠️ Range input not found: ${selector}`);
      return false;
    }

    try {
      element.value = value;
      this.triggerEvents(element);
      console.log(`✅ Set range value: ${value}`);
      return true;
    } catch (error) {
      console.error(`❌ Error filling range ${selector}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillRange',
          context: { selector },
          severity: 'low'
        });
      }
      return false;
    }
  }

  /**
   * Fill color input field
   */
  async fillColor(selector, colorValue) {
    const element = document.querySelector(`input[type="color"]${selector}`);
    
    if (!element) {
      console.log(`⚠️ Color input not found: ${selector}`);
      return false;
    }

    try {
      element.value = colorValue;
      this.triggerEvents(element);
      console.log(`✅ Set color: ${colorValue}`);
      return true;
    } catch (error) {
      console.error(`❌ Error filling color ${selector}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillColor',
          context: { selector },
          severity: 'low'
        });
      }
      return false;
    }
  }

  /**
   * Handle file input (display message - can't auto-fill for security)
   */
  async handleFileInput(selector, message = 'File upload required') {
    const element = document.querySelector(`input[type="file"]${selector}`);
    
    if (!element) {
      console.log(`⚠️ File input not found: ${selector}`);
      return false;
    }

    console.log(`📎 File input detected: ${message}`);
    // Note: File inputs cannot be programmatically filled for security reasons
    return true;
  }

  /**
   * Clear field value
   */
  clearField(element) {
    if (!element) return false;

    try {
      if (element.type === 'checkbox' || element.type === 'radio') {
        element.checked = false;
      } else {
        element.value = '';
      }
      this.triggerEvents(element);
      return true;
    } catch (error) {
      console.error('❌ Error clearing field:', error);
      return false;
    }
  }

  /**
   * Trigger change events for frameworks
   */
  triggerEvents(element) {
    if (!element) return;

    try {
      // Native events
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.dispatchEvent(new Event('blur', { bubbles: true }));

      // React events (if React is detected)
      if (element._valueTracker) {
        element._valueTracker.setValue('');
      }
    } catch (error) {
      console.warn('⚠️ Error triggering events:', error);
    }
  }

  /**
   * Sleep utility for typing simulation
   */
  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FieldFiller };
}

console.log('✅ FieldFiller module loaded');
