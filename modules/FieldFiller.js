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
    
    // Track context validity (prevents filling after extension updates)
    this.contextValid = true;
    
    // Listen for context invalidation
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.onMessage.addListener((message) => {
        if (message.type === 'CONTEXT_INVALID') {
          this.contextValid = false;
          console.warn('⚠️ Extension context invalidated - filling disabled');
        }
      });
    }
  }

  /**
   * Check if element is visible (enhanced version from Desktop extension)
   */
  isElementVisible(element) {
    if (!element) return false;
    
    // Check computed style
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    
    // Check if element has offsetParent (more reliable than checking styles)
    return element.offsetParent !== null;
  }

  /**
   * Enhanced fill with event simulation (Desktop extension approach)
   * Works with React, Vue, Angular, and other frameworks
   */
  async fillFieldEnhanced(field, value, fieldType = 'unknown') {
    // Context validation
    if (!this.contextValid) {
      console.warn('⚠️ Context invalid, skipping fill');
      return false;
    }
    
    if (!field || !this.isElementVisible(field)) {
      console.warn('⚠️ Attempted to fill non-visible or null field');
      return false;
    }

    try {
      // Check if field is disabled or readonly
      if (field.disabled || field.readOnly) {
        console.warn(`⚠️ Field is disabled/readonly:`, field);
        return false;
      }

      // Sanitize value if sanitizer available
      const sanitizedValue = this.inputSanitizer ? this.inputSanitizer.sanitizeText(value) : value;

      // Check if field already has the correct value (avoid duplicate work)
      if (field.value === sanitizedValue) {
        console.log(`✓ Field already has correct value: ${fieldType}`);
        return true;
      }

      // Set the value
      field.value = sanitizedValue;
      
      // 🚀 ENHANCED EVENT SIMULATION for framework compatibility
      // Dispatch events that common frameworks listen for
      field.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      field.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
      
      // Some frameworks need focus/blur for validation
      field.focus();
      field.blur();

      // React-specific: Clear value tracker if exists
      if (field._valueTracker) {
        field._valueTracker.setValue('');
      }

      // ✨ VISUAL FEEDBACK (Desktop extension feature)
      // Add green glow for 2 seconds
      const originalBoxShadow = field.style.boxShadow;
      field.style.boxShadow = '0 0 5px green';
      setTimeout(() => { 
        field.style.boxShadow = originalBoxShadow; 
      }, 2000);
      
      console.log(`✅ Field filled successfully: ${fieldType}`, {
        id: field.id || 'no-id',
        name: field.name || 'no-name',
        type: field.type || 'unknown-type',
        value: field.type === 'password' ? '********' : sanitizedValue
      });
      
      return true;
    } catch (error) {
      console.error(`❌ Error filling field ${fieldType}:`, error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'fillFieldEnhanced',
          context: { fieldType },
          severity: 'medium'
        });
      }
      return false;
    }
  }

  /**
   * Fill rich text editor (TinyMCE, contenteditable, iframe-based)
   * NEW FEATURE from Desktop extension
   */
  async fillRichTextEditor(field, value) {
    try {
      // Handle contenteditable divs
      if (field.contentEditable === 'true' || field.classList.contains('mceContentBody')) {
        field.innerHTML = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
        console.log('✅ Filled contenteditable field');
        return true;
      }
      
      // Handle iframe-based editors (TinyMCE)
      if (field.tagName.toLowerCase() === 'iframe') {
        try {
          const iframeDoc = field.contentDocument || field.contentWindow.document;
          const body = iframeDoc.body;
          if (body) {
            body.innerHTML = value;
            // Trigger events on iframe
            field.dispatchEvent(new Event('change', { bubbles: true }));
            console.log('✅ Filled iframe editor');
            return true;
          }
        } catch (iframeError) {
          console.warn('⚠️ Cannot access iframe content (cross-origin):', iframeError);
        }
      }
      
      return false;
    } catch (error) {
      console.error('❌ Error filling rich text editor:', error);
      return false;
    }
  }

  /**
   * Fill password fields (NEW FEATURE from Desktop extension)
   */
  async fillPasswordFields(passwordValue) {
    if (!passwordValue) {
      console.log('ℹ️ No password value to fill');
      return { filled: 0, total: 0 };
    }

    const passwordFields = document.querySelectorAll('input[type="password"]');
    console.log(`🔐 Found ${passwordFields.length} password fields`);
    
    let filled = 0;
    passwordFields.forEach(field => {
      if (this.isElementVisible(field) && field.value !== passwordValue) {
        const success = this.fillFieldEnhanced(field, passwordValue, 'password');
        if (success) filled++;
      } else if (this.isElementVisible(field) && field.value === passwordValue) {
        console.log('✓ Password field already has correct value');
      }
    });
    
    return { filled, total: passwordFields.length };
  }

  /**
   * Fill text input field (updated to use enhanced method)
   */
  async fillInput(selector, value, useTyping = false) {
    const element = document.querySelector(`input${selector}`);

    if (!element) {
      console.log(`⚠️ Input not found: input${selector}`);
      return false;
    }

    try {
      // Sanitize value if sanitizer available
      const sanitizedValue = this.inputSanitizer ? this.inputSanitizer.sanitizeText(value) : value;

      if (useTyping) {
        // Simulate typing for better compatibility
        element.focus();
        element.value = '';

        for (const char of sanitizedValue) {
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
      const sanitizedValue = this.inputSanitizer ? this.inputSanitizer.sanitizeText(value) : value;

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
      let matchedOption = options.find((opt) => opt.value === value || opt.text === value);

      // Try case-insensitive match
      if (!matchedOption) {
        const valueLower = value.toLowerCase();
        matchedOption = options.find(
          (opt) => opt.value.toLowerCase() === valueLower || opt.text.toLowerCase() === valueLower
        );
      }

      // Try partial match
      if (!matchedOption) {
        const valueLower = value.toLowerCase();
        matchedOption = options.find(
          (opt) => opt.value.toLowerCase().includes(valueLower) || opt.text.toLowerCase().includes(valueLower)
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
    if (!element) {
      return false;
    }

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
    if (!element) {
      return;
    }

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
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FieldFiller };
}

console.log('✅ FieldFiller module loaded');
