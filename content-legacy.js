// Content script - Universal Form Automation
console.log('Universal Form Automation Extension Loaded');

// Form automation class with smart field detection
class FormAutomation {
  constructor() {
    this.storageController = typeof storageController !== 'undefined' ? storageController : null;
    this.configLoader = typeof configLoader !== 'undefined' ? configLoader : null;
    this.fieldIndexer = typeof fieldIndexer !== 'undefined' ? fieldIndexer : null; // ISSUE #1 FIX
    this.inputSanitizer = typeof inputSanitizer !== 'undefined' ? inputSanitizer : null; // ISSUE #3 FIX
    this.errorHandler = typeof errorHandler !== 'undefined' ? errorHandler : null; // ISSUE #4 FIX
    this.fieldMappings = {};
    this.inputTypesConfig = {};
    this.isRunning = false;
    this.currentField = null;
    this.initialized = false;
  }

  // Initialize with data from storage or JSON configs
  // ISSUE #4 FIX: Error boundary wraps initialization
  async initialize() {
    if (this.initialized) {
      console.log('ℹ️ Already initialized');
      return true;
    }
    
    console.log('🔧 Initializing FormAutomation...');
    
    // Use error boundary if available
    if (this.errorHandler) {
      return await this.errorHandler.boundary(
        async () => await this._initializeCore(),
        {
          fallback: false,
          context: { operation: 'initialize', critical: true },
          onError: (result) => {
            console.error('🚨 Initialization failed:', result.userMessage);
          }
        }
      );
    }
    
    return await this._initializeCore();
  }
  
  // Core initialization logic
  async _initializeCore() {
    try {
      // Try to load from JSON configs first using configLoader
      if (this.configLoader) {
        console.log('📦 Loading from JSON configuration files...');
        const configs = await this.configLoader.loadConfigs();
        
        // Check storage controller for user overrides
        if (this.storageController) {
          const storedMappings = await this.storageController.getAllMappings();
          const storedInputTypes = await this.storageController.getAllInputTypes();
          
          // Merge JSON configs with storage (storage takes precedence)
          this.fieldMappings = Object.keys(storedMappings).length > 0 ? storedMappings : configs.fieldMappings;
          this.inputTypesConfig = Object.keys(storedInputTypes).length > 0 ? storedInputTypes : configs.inputTypesConfig;
          
          console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings`);
          console.log(`✅ Loaded ${Object.keys(this.inputTypesConfig).length} input type categories`);
        } else {
          // Use JSON configs directly
          this.fieldMappings = configs.fieldMappings;
          this.inputTypesConfig = configs.inputTypesConfig;
          console.log('✅ Using JSON configurations (no storage controller)');
        }
      } else if (this.storageController) {
        // Fallback to storage controller only
        console.log('📦 Loading from storage controller...');
        this.fieldMappings = await this.storageController.getAllMappings();
        console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from storage`);
      } else if (typeof FIELD_MAPPINGS !== 'undefined') {
        // Fallback to default JS constants
        console.log('📦 Storage controller not available, using FIELD_MAPPINGS...');
        this.fieldMappings = FIELD_MAPPINGS;
        console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from defaults`);
      } else {
        throw new Error('No field mappings available - critical initialization failure');
      }
      
      // Load input types configuration
      if (!this.inputTypesConfig || Object.keys(this.inputTypesConfig).length === 0) {
        if (this.storageController) {
          try {
            this.inputTypesConfig = await this.storageController.getAllInputTypes();
            console.log('✅ Loaded input types configuration from storage controller');
          } catch (error) {
            if (this.errorHandler) {
              this.errorHandler.handle(error, { 
                operation: 'loadInputTypes', 
                severity: 'medium' 
              });
            }
            console.warn('⚠️ Could not load input types from storage controller:', error);
            if (typeof INPUT_TYPES_CONFIG !== 'undefined') {
              this.inputTypesConfig = INPUT_TYPES_CONFIG;
              console.log('✅ Using default INPUT_TYPES_CONFIG');
            }
          }
        } else if (typeof INPUT_TYPES_CONFIG !== 'undefined') {
          this.inputTypesConfig = INPUT_TYPES_CONFIG;
          console.log('✅ Using default INPUT_TYPES_CONFIG');
        }
      }
      
      // ISSUE #1 FIX: Build field index for fast lookups
      if (this.fieldIndexer) {
        const indexStartTime = performance.now();
        const fieldCount = this.fieldIndexer.buildIndex();
        const indexEndTime = performance.now();
        console.log(`⚡ Field index built: ${fieldCount} fields in ${(indexEndTime - indexStartTime).toFixed(2)}ms`);
      }
      
      this.initialized = true;
      console.log('✅ Initialization complete!');
      return true;
      
    } catch (error) {
      console.error('❌ Initialization error:', error);
      
      // ISSUE #4 FIX: Structured error handling with recovery
      if (this.errorHandler) {
        const result = this.errorHandler.handle(error, { 
          operation: 'initialize',
          critical: true 
        });
        
        console.error('🚨 Error details:', result.userMessage);
      }
      
      // Try fallback to default mappings
      if (typeof FIELD_MAPPINGS !== 'undefined') {
        this.fieldMappings = FIELD_MAPPINGS;
        console.log('⚠️ Using fallback FIELD_MAPPINGS due to error');
        this.initialized = true;
        return true;
      }
      
      this.initialized = false;
      throw error;
    }
  }

  // Fill checkbox or radio button
  async fillCheckbox(selector, shouldCheck = true) {
    const input = document.querySelector(selector);
    
    if (!input) {
      console.log(`⏭️  Checkbox not found: ${selector}`);
      return false;
    }

    // Only handle checkbox and radio
    if (input.type !== 'checkbox' && input.type !== 'radio') {
      console.log(`⏭️  Not a checkbox/radio: ${selector}`);
      return false;
    }

    // Set checked state
    input.checked = shouldCheck;
    
    // Trigger events
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new Event('click', { bubbles: true }));

    console.log(`✅ ${shouldCheck ? 'Checked' : 'Unchecked'}: ${selector}`);
    return true;
  }

  // Handle file upload (can't set files via script, but can provide message)
  async handleFileInput(selector, message = 'File upload required') {
    const input = document.querySelector(selector);
    
    if (!input) {
      console.log(`⏭️  File input not found: ${selector}`);
      return false;
    }

    if (input.type !== 'file') {
      console.log(`⏭️  Not a file input: ${selector}`);
      return false;
    }

    console.log(`⚠️  File upload field found: ${selector} - ${message}`);
    return true;
  }

  // Fill date input
  async fillDate(selector, dateValue) {
    const input = document.querySelector(selector);
    
    if (!input) {
      console.log(`⏭️  Date input not found: ${selector}`);
      return false;
    }

    if (input.type !== 'date') {
      console.log(`⏭️  Not a date input: ${selector}`);
      return false;
    }

    // Set date value (format: YYYY-MM-DD)
    input.value = dateValue;
    
    // Trigger events
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    console.log(`✅ Filled date: ${selector} = "${dateValue}"`);
    return true;
  }

  // Fill range/slider input
  async fillRange(selector, value) {
    const input = document.querySelector(selector);
    
    if (!input) {
      console.log(`⏭️  Range input not found: ${selector}`);
      return false;
    }

    if (input.type !== 'range') {
      console.log(`⏭️  Not a range input: ${selector}`);
      return false;
    }

    // Set value
    input.value = value;
    
    // Trigger events
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    console.log(`✅ Filled range: ${selector} = "${value}"`);
    return true;
  }

  // Fill color picker
  async fillColor(selector, colorValue) {
    const input = document.querySelector(selector);
    
    if (!input) {
      console.log(`⏭️  Color input not found: ${selector}`);
      return false;
    }

    if (input.type !== 'color') {
      console.log(`⏭️  Not a color input: ${selector}`);
      return false;
    }

    // Set color value (format: #RRGGBB)
    input.value = colorValue;
    
    // Trigger events
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    console.log(`✅ Filled color: ${selector} = "${colorValue}"`);
    return true;
  }

  // Fill input field
  async fillInput(selector, value, useTyping = false) {
    const element = document.querySelector(selector);
    if (!element) {
      console.log(`❌ Element not found: ${selector}`);
      return false;
    }

    if (value === null || value === undefined) {
      console.log(`⏭️ Skipped (no value): ${selector}`);
      return false;
    }

    let stringValue = typeof value === 'string' ? value : String(value);
    if (stringValue.trim() === '') {
      console.log(`⏭️ Skipped (empty value): ${selector}`);
      return false;
    }

    // ISSUE #3 FIX: Sanitize input to prevent XSS attacks
    if (this.inputSanitizer) {
      const fieldType = element.type || 'text';
      stringValue = this.inputSanitizer.sanitizeFieldValue(stringValue, fieldType);
    }

    element.value = stringValue;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    
    console.log(`✅ Filled: ${selector} = "${stringValue.substring(0, 30)}..."`);
    return true;
  }

  // Fill textarea - uses same logic as fillInput
  async fillTextarea(selector, value) {
    const element = document.querySelector(selector);
    if (!element) {
      console.log(`❌ Textarea not found: ${selector}`);
      return false;
    }

    if (!value || value.trim() === '') {
      console.log(`⏭️ Skipped (empty value): ${selector}`);
      return false;
    }

    // ISSUE #3 FIX: Sanitize textarea input to prevent XSS attacks
    let sanitizedValue = value;
    if (this.inputSanitizer) {
      sanitizedValue = this.inputSanitizer.sanitizeText(value);
    }

    // Set value instantly
    element.value = sanitizedValue;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    
    console.log(`✅ Filled: ${selector} = "${sanitizedValue.substring(0, 30)}..."`);
    return true;
  }

  // Select dropdown option
  async selectOption(selector, value) {
    const element = document.querySelector(selector);
    if (!element) {
      console.log(`❌ Select element not found: ${selector}`);
      return false;
    }

    // Skip if value is empty or undefined
    if (!value || value.trim() === '') {
      console.log(`⏭️ Skipped (empty value): ${selector}`);
      return false;
    }

    // Helper function to find and select option
    const trySelectOption = () => {
      // Try to find by value
      let option = Array.from(element.options).find(opt => opt.value === value);
      
      // If not found, try by text
      if (!option) {
        option = Array.from(element.options).find(opt => 
          opt.text.toLowerCase().includes(value.toLowerCase())
        );
      }
      
      if (option) {
        element.value = option.value;
        
        // Trigger multiple events for compatibility with custom select boxes
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('click', { bubbles: true }));
        
        // Update custom select box label if it exists (common pattern)
        const customLabel = element.parentElement?.querySelector('.select-box-label');
        if (customLabel) {
          customLabel.textContent = option.text;
          console.log(`✅ Updated custom select box label: "${option.text}"`);
        }
        
        // Trigger jQuery change event if jQuery is available
        if (typeof jQuery !== 'undefined') {
          jQuery(element).trigger('change');
          console.log(`✅ Triggered jQuery change event`);
        }
        
        console.log(`✅ Selected: ${selector} = "${option.text}"`);
        return true;
      }
      return false;
    };

    // Try selection
    if (trySelectOption()) {
      return true;
    }
    
    console.log(`❌ Option not found for: ${selector} = ${value}`);
    return false;
  }

  /**
   * Sleep/delay helper
   * @param {number} ms - Milliseconds to sleep
   */
  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Upload file (simulation)
  async handleFileUpload(selector) {
    const element = document.querySelector(selector);
    if (element) {
      console.log('File upload field found - manual upload required');
    }
  }

  // Universal form filler - fills ALL fields on page using smart detection
  async fillAllFieldsOnPage() {
    // Ensure initialized
    await this.initialize();
    
    // ISSUE #1 FIX: Performance measurement
    const fillStartTime = performance.now();
    console.log('🔄 Scanning page for fillable fields...');
    
    let filledCount = 0;
    const filledFields = [];

    // ISSUE #1 FIX: Use FieldIndexer for optimized lookups if available
    const useIndexer = this.fieldIndexer && this.fieldIndexer.indexed;
    
    if (useIndexer) {
      console.log('⚡ Using optimized field index for fast lookups');
    } else {
      console.log('⚠️ Field indexer not available, using standard queries');
    }

    // Loop through each field mapping
    for (const [fieldKey, fieldConfig] of Object.entries(this.fieldMappings)) {
      const { data, selectors } = fieldConfig;
      
      if (!data || !selectors) continue;

      // Try each possible selector variation for this field
      for (const selector of selectors) {
        let filled = false;
        let element = null;

        // ISSUE #1 FIX: Use FieldIndexer for O(1) lookups when possible
        if (useIndexer) {
          element = this.fieldIndexer.findField(selector);
        } else {
          element = document.querySelector(selector);
        }

        if (!element) continue;

        const tagName = element.tagName.toLowerCase();
        const inputType = element.type ? element.type.toLowerCase() : tagName;

        // Handle different input types
        if (tagName === 'input') {
          if (inputType === 'checkbox' || inputType === 'radio') {
            // For checkbox/radio, check if data is truthy
            const shouldCheck = data === true || data === 'true' || data === '1' || data === 'yes';
            if (await this.fillCheckbox(selector, shouldCheck)) {
              filledCount++;
              filledFields.push(`${selector} (${inputType})`);
              filled = true;
            }
          } else if (inputType === 'date') {
            if (await this.fillDate(selector, data)) {
              filledCount++;
              filledFields.push(`${selector} (date)`);
              filled = true;
            }
          } else if (inputType === 'range') {
            if (await this.fillRange(selector, data)) {
              filledCount++;
              filledFields.push(`${selector} (range)`);
              filled = true;
            }
          } else if (inputType === 'color') {
            if (await this.fillColor(selector, data)) {
              filledCount++;
              filledFields.push(`${selector} (color)`);
              filled = true;
            }
          } else if (inputType === 'file') {
            if (await this.handleFileInput(selector, 'Please upload file manually')) {
              // Don't count file inputs as "filled" since we can't actually fill them
              console.log(`📎 File input detected: ${selector}`);
            }
          } else if (inputType !== 'hidden' && inputType !== 'submit' && inputType !== 'button') {
            // Handle all other text-like inputs (text, email, tel, url, number, password, etc.)
            if (await this.fillInput(selector, data)) {
              filledCount++;
              filledFields.push(`${selector} (${inputType})`);
              filled = true;
            }
          }
        } else if (tagName === 'textarea') {
          if (await this.fillTextarea(selector, data)) {
            filledCount++;
            filledFields.push(`${selector} (textarea)`);
            filled = true;
          }
        } else if (tagName === 'select') {
          if (await this.selectOption(selector, data)) {
            filledCount++;
            filledFields.push(`${selector} (select)`);
            filled = true;
          }
        }

        if (filled) break;
      }
    }

    // ISSUE #1 FIX: Performance measurement
    const fillEndTime = performance.now();
    const fillDuration = (fillEndTime - fillStartTime).toFixed(2);
    
    console.log(`✅ Filled ${filledCount} field(s) in ${fillDuration}ms!`);
    if (filledFields.length > 0) {
      console.log('📋 Filled fields:', filledFields.join(', '));
    }
    
    // ISSUE #1 FIX: Log performance improvement
    if (useIndexer) {
      console.log(`⚡ Performance: ${fillDuration}ms (optimized with field indexer)`);
    }
    
    return filledCount;
  }

  // Detect and fill form
  async detectAndFillForm() {
    if (this.isRunning) {
      console.log('Automation already running...');
      return { success: false, message: 'Already running' };
    }

    this.isRunning = true;

    try {
      console.log('� Scanning page for fields...');
      
      const filledCount = await this.fillAllFieldsOnPage();

      if (filledCount > 0) {
        return { 
          success: true, 
          message: `✅ Filled ${filledCount} field(s) successfully!` 
        };
      } else {
        return { success: false, message: 'No fillable fields found on this page' };
      }
    } catch (error) {
      console.error('Error during form automation:', error);
      
      // ISSUE #4 FIX: Structured error handling
      if (this.errorHandler) {
        const result = this.errorHandler.handle(error, { 
          operation: 'detectAndFillForm',
          severity: 'high'
        });
        return { 
          success: false, 
          message: result.userMessage,
          errorDetails: result.error 
        };
      }
      
      return { success: false, message: 'Error: ' + error.message };
    } finally {
      this.isRunning = false;
    }
  }

  // Get form statistics
  async getFormStats() {
    // Ensure initialized
    await this.initialize();
    
    // Count all input, textarea, and select fields on page
    const inputs = document.querySelectorAll('input[name]:not([type="hidden"]):not([type="submit"]):not([type="button"])');
    const textareas = document.querySelectorAll('textarea[name]');
    const selects = document.querySelectorAll('select[name]');
    
    const totalFields = inputs.length + textareas.length + selects.length;
    
    const stats = {
      totalFields: totalFields,
      inputs: inputs.length,
      textareas: textareas.length,
      selects: selects.length
    };
    
    return stats;
  }

  // Auto-select all dropdown fields on page
  async autoSelectAllDropdowns() {
    await this.initialize();
    console.log('📋 Auto-selecting all dropdowns on page...');
    
    const selects = document.querySelectorAll('select');
    let selectedCount = 0;
    
    for (const select of selects) {
      // Skip if already has a value selected
      if (select.value && select.value !== '') {
        continue;
      }
      
      // Get all non-empty options (skip placeholder options)
      const validOptions = Array.from(select.options).filter(opt => 
        opt.value && opt.value !== '' && !opt.disabled
      );
      
      if (validOptions.length > 0) {
        // Select first valid option
        const firstOption = validOptions[0];
        select.value = firstOption.value;
        
        // Trigger events
        select.dispatchEvent(new Event('change', { bubbles: true }));
        select.dispatchEvent(new Event('input', { bubbles: true }));
        
        console.log(`✅ Auto-selected: ${select.name || select.id || 'unnamed select'} = "${firstOption.text}"`);
        selectedCount++;
      }
    }
    
    if (selectedCount > 0) {
      return { success: true, message: `Auto-selected ${selectedCount} dropdown(s)` };
    } else {
      return { success: false, message: 'No dropdowns found to select' };
    }
  }

  // Auto-check all checkboxes on page
  async autoCheckAllBoxes() {
    await this.initialize();
    console.log('☑️ Auto-checking all checkboxes on page...');
    
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    let checkedCount = 0;
    
    for (const checkbox of checkboxes) {
      // Skip if already checked
      if (checkbox.checked) {
        continue;
      }
      
      // Check the checkbox
      checkbox.checked = true;
      
      // Trigger events
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      checkbox.dispatchEvent(new Event('click', { bubbles: true }));
      
      console.log(`✅ Auto-checked: ${checkbox.name || checkbox.id || 'unnamed checkbox'}`);
      checkedCount++;
    }
    
    if (checkedCount > 0) {
      return { success: true, message: `Auto-checked ${checkedCount} checkbox(es)` };
    } else {
      return { success: false, message: 'No checkboxes found to check' };
    }
  }

  // Auto-click radio buttons (first in each group)
  async autoClickRadioButtons() {
    await this.initialize();
    console.log('🔘 Auto-clicking radio buttons...');
    
    const radios = document.querySelectorAll('input[type="radio"]');
    const radioGroups = {};
    let clickedCount = 0;
    
    // Group radios by name
    for (const radio of radios) {
      const groupName = radio.name || 'unnamed';
      if (!radioGroups[groupName]) {
        radioGroups[groupName] = [];
      }
      radioGroups[groupName].push(radio);
    }
    
    // Click first unchecked radio in each group
    for (const [groupName, radioList] of Object.entries(radioGroups)) {
      // Check if any radio is already selected
      const hasSelection = radioList.some(r => r.checked);
      
      if (!hasSelection && radioList.length > 0) {
        // Click the first radio button
        const firstRadio = radioList[0];
        firstRadio.checked = true;
        
        // Trigger events
        firstRadio.dispatchEvent(new Event('change', { bubbles: true }));
        firstRadio.dispatchEvent(new Event('click', { bubbles: true }));
        
        console.log(`✅ Auto-clicked radio: ${groupName} (${firstRadio.value || 'first option'})`);
        clickedCount++;
      }
    }
    
    if (clickedCount > 0) {
      return { success: true, message: `Auto-clicked ${clickedCount} radio button(s)` };
    } else {
      return { success: false, message: 'No radio buttons found to click' };
    }
  }

  // Clear all form fields
  async clearAllFields() {
    await this.initialize();
    console.log('🧹 Clearing all form fields...');
    
    let clearedCount = 0;
    
    // Clear text inputs
    const textInputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input[type="number"], input[type="url"], input[type="search"], input:not([type])');
    for (const input of textInputs) {
      if (input.value) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        clearedCount++;
      }
    }
    
    // Clear textareas
    const textareas = document.querySelectorAll('textarea');
    for (const textarea of textareas) {
      if (textarea.value) {
        textarea.value = '';
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        clearedCount++;
      }
    }
    
    // Reset selects to first option
    const selects = document.querySelectorAll('select');
    for (const select of selects) {
      if (select.selectedIndex !== 0) {
        select.selectedIndex = 0;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        clearedCount++;
      }
    }
    
    // Uncheck checkboxes
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    for (const checkbox of checkboxes) {
      if (checkbox.checked) {
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        clearedCount++;
      }
    }
    
    // Uncheck radio buttons
    const radios = document.querySelectorAll('input[type="radio"]');
    for (const radio of radios) {
      if (radio.checked) {
        radio.checked = false;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        clearedCount++;
      }
    }
    
    if (clearedCount > 0) {
      console.log(`✅ Cleared ${clearedCount} field(s)`);
      return { success: true, message: `Cleared ${clearedCount} field(s)` };
    } else {
      return { success: false, message: 'No fields found to clear' };
    }
  }

  // Focus on first fillable field
  async focusFirstField() {
    await this.initialize();
    console.log('🎯 Focusing first fillable field...');
    
    // Try to find first visible input, textarea, or select
    const selectors = [
      'input[type="text"]:not([disabled]):not([readonly])',
      'input[type="email"]:not([disabled]):not([readonly])',
      'input[type="tel"]:not([disabled]):not([readonly])',
      'input[type="number"]:not([disabled]):not([readonly])',
      'input[type="search"]:not([disabled]):not([readonly])',
      'input:not([type]):not([disabled]):not([readonly])',
      'textarea:not([disabled]):not([readonly])',
      'select:not([disabled])'
    ];
    
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      for (const element of elements) {
        // Check if element is visible
        const rect = element.getBoundingClientRect();
        const isVisible = rect.width > 0 && rect.height > 0 && 
                         window.getComputedStyle(element).visibility !== 'hidden' &&
                         window.getComputedStyle(element).display !== 'none';
        
        if (isVisible) {
          element.focus();
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          
          const fieldName = element.name || element.id || element.placeholder || 'first field';
          console.log(`✅ Focused on: ${fieldName}`);
          return { success: true, message: `Focused on: ${fieldName}` };
        }
      }
    }
    
    return { success: false, message: 'No focusable field found' };
  }

  // Click submit button
  async clickSubmitButton() {
    await this.initialize();
    console.log('🚀 Looking for submit button...');
    
    // Try various submit button selectors
    const selectors = [
      'button[type="submit"]',
      'input[type="submit"]',
      'button.submit',
      'button.btn-submit',
      'a.submit'
    ];
    
    // Try exact selectors first
    for (const selector of selectors) {
      const button = document.querySelector(selector);
      if (button && !button.disabled) {
        const rect = button.getBoundingClientRect();
        const isVisible = rect.width > 0 && rect.height > 0;
        
        if (isVisible) {
          button.click();
          const buttonText = button.textContent || button.value || 'Submit';
          console.log(`✅ Clicked: ${buttonText}`);
          return { success: true, message: `Clicked: ${buttonText}` };
        }
      }
    }
    
    // Try finding buttons by text content
    const buttons = document.querySelectorAll('button, input[type="button"], a.btn');
    const submitKeywords = ['submit', 'send', 'continue', 'next', 'post', 'save', 'apply'];
    
    for (const button of buttons) {
      const text = (button.textContent || button.value || '').toLowerCase();
      const hasSubmitKeyword = submitKeywords.some(keyword => text.includes(keyword));
      
      if (hasSubmitKeyword && !button.disabled) {
        const rect = button.getBoundingClientRect();
        const isVisible = rect.width > 0 && rect.height > 0;
        
        if (isVisible) {
          button.click();
          const buttonText = button.textContent || button.value || 'Submit';
          console.log(`✅ Clicked: ${buttonText}`);
          return { success: true, message: `Clicked: ${buttonText}` };
        }
      }
    }
    
    return { success: false, message: 'Submit button not found' };
  }
}

// Initialize automation instance
const automation = new FormAutomation();

// Pre-initialize the automation on page load
(async function() {
  try {
    await automation.initialize();
    console.log('✅ Universal Form Automation Ready! 🚀');
    console.log(`📊 Loaded ${Object.keys(automation.fieldMappings).length} field mappings`);
  } catch (error) {
    console.error('❌ Failed to initialize automation:', error);
  }
})();

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Message received:', request.action);
  
  // ISSUE #8 FIX: Validate message before processing
  (async () => {
    try {
      // Validate sender is from our extension
      if (!sender || sender.id !== chrome.runtime.id) {
        console.error('🚨 Invalid sender:', sender?.id);
        sendResponse({ 
          success: false, 
          message: 'Invalid sender',
          code: 'INVALID_SENDER'
        });
        return;
      }
      
      // Check if messageValidator is available
      if (typeof messageValidator === 'undefined') {
        console.warn('⚠️ Message validator not loaded, using basic validation');
        // Fallback to basic sender validation only
      } else {
        // Full validation using MessageValidator
        const validation = await messageValidator.validate(request, sender);
        
        if (!validation.valid) {
          console.error('🚨 Message validation failed:', validation.error);
          sendResponse({ 
            success: false, 
            message: validation.error,
            code: validation.code
          });
          return;
        }
      }
      
      // Message validated - process action
      if (request.action === 'fillForm') {
        if (automation) {
          console.log('🚀 Starting form fill...');
          automation.detectAndFillForm().then(result => {
            console.log('📤 Sending result:', result);
            sendResponse(result);
          }).catch(error => {
            console.error('❌ Fill error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true; // Keep channel open for async response
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
      if (request.action === 'getFormStats') {
        if (automation) {
          console.log('🔍 Getting form stats...');
          automation.getFormStats().then(stats => {
            console.log('📊 Stats:', stats);
            sendResponse({ success: true, stats });
          }).catch(error => {
            console.error('❌ Stats error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true; // Keep channel open for async response
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
      if (request.action === 'updateConfig') {
        // Configuration updates can be handled if needed for custom data
        sendResponse({ success: true, message: 'Using universal field mappings' });
      }
      
      if (request.action === 'autoSelectDropdowns') {
        if (automation) {
          console.log('📋 Auto-selecting dropdowns...');
          automation.autoSelectAllDropdowns().then(result => {
            sendResponse(result);
          }).catch(error => {
            console.error('❌ Auto-select error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true;
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
      if (request.action === 'autoCheckBoxes') {
        if (automation) {
          console.log('☑️ Auto-checking checkboxes...');
          automation.autoCheckAllBoxes().then(result => {
            sendResponse(result);
          }).catch(error => {
            console.error('❌ Auto-check error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true;
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
      if (request.action === 'autoClickRadios') {
        if (automation) {
          console.log('🔘 Auto-clicking radio buttons...');
          automation.autoClickRadioButtons().then(result => {
            sendResponse(result);
          }).catch(error => {
            console.error('❌ Auto-radio error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true;
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
      if (request.action === 'clearForm') {
        if (automation) {
          console.log('🧹 Clearing form...');
          automation.clearAllFields().then(result => {
            sendResponse(result);
          }).catch(error => {
            console.error('❌ Clear error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true;
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
      if (request.action === 'focusFirstField') {
        if (automation) {
          console.log('🎯 Focusing first field...');
          automation.focusFirstField().then(result => {
            sendResponse(result);
          }).catch(error => {
            console.error('❌ Focus error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true;
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
      if (request.action === 'clickSubmit') {
        if (automation) {
          console.log('🚀 Clicking submit...');
          automation.clickSubmitButton().then(result => {
            sendResponse(result);
          }).catch(error => {
            console.error('❌ Submit click error:', error);
            sendResponse({ success: false, message: error.message });
          });
          return true;
        } else {
          sendResponse({ success: false, message: 'Automation not initialized' });
        }
      }
      
    } catch (error) {
      console.error('❌ Message handler error:', error);
      sendResponse({ success: false, message: error.message });
    }
  })();
  
  return true;
});
