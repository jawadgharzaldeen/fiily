/**
 * Enhanced Content Script - ACF Extension Inspired
 * Integrates advanced patterns from Dhruv-Techapps/auto-clicker-auto-fill
 */

console.log('🚀 Enhanced Form Auto-Filler Starting (ACF Inspired)...');

// Global enhanced instances
let enhancedRecordingWizard = null;
let enhancedStatusSystem = null;
let domPathGenerator = null;
let formAutomation = null;

/**
 * Initialize enhanced modules with ACF patterns
 */
function initializeEnhancedModules() {
  try {
    console.log('🔧 Initializing enhanced modules...');

    // Initialize enhanced status system first for user feedback
    if (typeof EnhancedStatusSystem !== 'undefined') {
      enhancedStatusSystem = new EnhancedStatusSystem();
      console.log('✅ Enhanced Status System initialized');
    }

    // Initialize DOM path generator for robust element finding
    if (typeof DOMPathGenerator !== 'undefined') {
      domPathGenerator = new DOMPathGenerator();
      console.log('✅ DOM Path Generator initialized');
    }

    // Initialize enhanced recording wizard for visual recording
    if (typeof EnhancedRecordingWizard !== 'undefined') {
      enhancedRecordingWizard = new EnhancedRecordingWizard();
      console.log('✅ Enhanced Recording Wizard initialized');
    }

    // Initialize form automation with enhanced features
    if (typeof FormAutomation !== 'undefined') {
      formAutomation = new FormAutomation();
      console.log('✅ Form Automation initialized');
    }

    // Show success message
    if (enhancedStatusSystem) {
      enhancedStatusSystem.success('Enhanced Form Auto-Filler ready! 🚀');
    }

    return true;
  } catch (error) {
    console.error('❌ Failed to initialize enhanced modules:', error);
    if (enhancedStatusSystem) {
      enhancedStatusSystem.error(`Initialization failed: ${error.message}`);
    }
    return false;
  }
}

/**
 * Enhanced form filling with progress tracking
 */
async function fillFormWithEnhancedFeatures() {
  try {
    if (!enhancedStatusSystem) {
      console.warn('Enhanced status system not available - using basic filling');
      return await fillFormsBasic();
    }

    // Start operation with progress tracking
    enhancedStatusSystem.startOperation('Scanning page for form fields...', 100);

    // Scan for forms and fields
    const forms = document.querySelectorAll('form');
    const allFields = document.querySelectorAll('input, select, textarea, [contenteditable="true"]');
    
    enhancedStatusSystem.updateProgress(20, `Found ${forms.length} forms and ${allFields.length} fields`);

    if (formAutomation && typeof formAutomation.fillAllFieldsOnPage === 'function') {
      // Use enhanced form automation if available
      enhancedStatusSystem.updateProgress(40, 'Using enhanced form automation...');
      
      await formAutomation.fillAllFieldsOnPage();
      enhancedStatusSystem.completeOperation(`Successfully filled ${allFields.length} fields!`);
      
      return { 
        success: true, 
        message: `Filled ${allFields.length} fields using enhanced automation`,
        enhanced: true 
      };
    } else {
      // Fallback to enhanced basic filling
      enhancedStatusSystem.updateProgress(50, 'Using enhanced basic filling...');
      
      const result = await fillFormsEnhancedBasic(allFields);
      enhancedStatusSystem.completeOperation(result.message);
      
      return result;
    }
  } catch (error) {
    if (enhancedStatusSystem) {
      enhancedStatusSystem.error(`Form filling failed: ${error.message}`);
    }
    console.error('Enhanced form filling error:', error);
    return { success: false, message: error.message, enhanced: true };
  }
}

/**
 * Enhanced basic form filling with better field detection
 */
async function fillFormsEnhancedBasic(fields) {
  let filledCount = 0;
  const totalFields = fields.length;

  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    
    // Update progress
    if (enhancedStatusSystem) {
      const progress = 50 + (i / totalFields) * 40;
      const fieldName = getFieldName(field);
      enhancedStatusSystem.updateProgress(progress, `Filling: ${fieldName}`);
    }

    // Enhanced field filling
    if (await fillEnhancedField(field)) {
      filledCount++;
    }
    
    // Small delay for better UX
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return { 
    success: true, 
    message: `Filled ${filledCount}/${totalFields} fields`,
    enhanced: true,
    filledCount,
    totalFields 
  };
}

/**
 * Enhanced field filling with ACF-inspired detection
 */
async function fillEnhancedField(field) {
  try {
    const fieldName = getFieldName(field).toLowerCase();
    const fieldType = field.type || field.tagName.toLowerCase();
    
    // Skip disabled or readonly fields
    if (field.disabled || field.readOnly) {
      return false;
    }

    // Enhanced field detection patterns
    const fieldPatterns = {
      name: ['name', 'full_name', 'fullname', 'first_name', 'lastname'],
      email: ['email', 'e_mail', 'mail', 'email_address'],
      phone: ['phone', 'telephone', 'tel', 'mobile', 'cell'],
      address: ['address', 'street', 'addr'],
      city: ['city', 'town'],
      state: ['state', 'region', 'province'],
      zip: ['zip', 'postal', 'postcode'],
      country: ['country'],
      company: ['company', 'organization', 'org'],
      title: ['title', 'position', 'job_title']
    };

    // Sample data for filling
    const sampleData = {
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '(555) 123-4567',
      address: '123 Main Street',
      city: 'New York',
      state: 'NY',
      zip: '10001',
      country: 'United States',
      company: 'Example Corp',
      title: 'Software Developer'
    };

    // Find matching pattern
    for (const [pattern, keywords] of Object.entries(fieldPatterns)) {
      if (keywords.some(keyword => fieldName.includes(keyword))) {
        return await setFieldValue(field, sampleData[pattern], fieldType);
      }
    }

    // Default text for unmatched text fields
    if (fieldType === 'text' || fieldType === 'textarea') {
      return await setFieldValue(field, 'Sample text', fieldType);
    }

    return false;
  } catch (error) {
    console.warn('Failed to fill enhanced field:', error);
    return false;
  }
}

/**
 * Set field value with proper event dispatch
 */
async function setFieldValue(field, value, fieldType) {
  try {
    if (!value) return false;

    if (fieldType === 'select') {
      // Handle select elements
      const options = field.querySelectorAll('option');
      if (options.length > 1) {
        field.selectedIndex = 1; // Select first real option
        field.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    } else if (fieldType === 'checkbox' || fieldType === 'radio') {
      // Handle checkboxes and radio buttons
      if (!field.checked) {
        field.checked = true;
        field.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    } else if (field.isContentEditable) {
      // Handle content-editable elements
      field.textContent = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    } else {
      // Handle regular input fields
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    return false;
  } catch (error) {
    console.warn('Failed to set field value:', error);
    return false;
  }
}

/**
 * Get meaningful field name
 */
function getFieldName(field) {
  return field.name || 
         field.id || 
         field.getAttribute('placeholder') || 
         field.getAttribute('aria-label') || 
         field.getAttribute('title') ||
         field.tagName.toLowerCase();
}

/**
 * Enhanced message handler with ACF patterns
 */
function handleEnhancedMessages(message, sender, sendResponse) {
  console.log('📨 Enhanced message received:', message);

  try {
    switch (message.action) {
      case 'fillForm':
        fillFormWithEnhancedFeatures().then(sendResponse);
        return true; // Async response

      case 'startRecording':
        if (enhancedRecordingWizard) {
          enhancedRecordingWizard.startRecording();
          enhancedStatusSystem?.success('Recording started! Click elements to capture actions');
          sendResponse({ success: true, message: 'Enhanced recording started', enhanced: true });
        } else {
          sendResponse({ success: false, message: 'Enhanced recording not available' });
        }
        break;

      case 'stopRecording':
        if (enhancedRecordingWizard) {
          const actions = enhancedRecordingWizard.stopRecording();
          enhancedStatusSystem?.success(`Recording stopped! Captured ${actions.length} actions`);
          sendResponse({ 
            success: true, 
            actions, 
            message: `Captured ${actions.length} actions`,
            enhanced: true 
          });
        } else {
          sendResponse({ success: false, message: 'Enhanced recording not available' });
        }
        break;

      case 'getAdvancedElementInfo':
        if (domPathGenerator && message.selector) {
          try {
            const element = document.querySelector(message.selector);
            if (element) {
              const selectors = domPathGenerator.generateSelectors(element);
              sendResponse({ success: true, selectors, enhanced: true });
            } else {
              sendResponse({ success: false, message: 'Element not found' });
            }
          } catch (error) {
            sendResponse({ success: false, message: error.message });
          }
        } else {
          sendResponse({ success: false, message: 'Advanced element selector not available' });
        }
        break;

      case 'showStatus':
        if (enhancedStatusSystem) {
          enhancedStatusSystem.show(message.text, message.type || 'info', message.duration);
          sendResponse({ success: true, enhanced: true });
        } else {
          sendResponse({ success: false, message: 'Enhanced status system not available' });
        }
        break;

      case 'getFormStats':
        const stats = getEnhancedFormStats();
        sendResponse(stats);
        break;

      case 'testEnhancedFeatures':
        const testResult = testEnhancedFunctionality();
        sendResponse(testResult);
        break;

      case 'notify':
        if (enhancedStatusSystem && message.title && message.message) {
          enhancedStatusSystem.notify(message.title, message.message, message.type, message.duration);
          sendResponse({ success: true, enhanced: true });
        } else {
          sendResponse({ success: false, message: 'Enhanced notification system not available' });
        }
        break;

      default:
        sendResponse({ success: false, message: 'Unknown enhanced action' });
    }
  } catch (error) {
    console.error('Enhanced message handler error:', error);
    sendResponse({ success: false, message: error.message, enhanced: true });
  }
}

/**
 * Get enhanced form statistics
 */
function getEnhancedFormStats() {
  try {
    const forms = document.querySelectorAll('form');
    const inputs = document.querySelectorAll('input');
    const selects = document.querySelectorAll('select');
    const textareas = document.querySelectorAll('textarea');
    const contentEditables = document.querySelectorAll('[contenteditable="true"]');
    const buttons = document.querySelectorAll('button, input[type="submit"], input[type="button"]');

    return {
      success: true,
      enhanced: true,
      stats: {
        forms: forms.length,
        totalFields: inputs.length + selects.length + textareas.length + contentEditables.length,
        inputs: inputs.length,
        selects: selects.length,
        textareas: textareas.length,
        contentEditables: contentEditables.length,
        buttons: buttons.length,
        url: window.location.href,
        title: document.title,
        lastScanned: new Date().toISOString()
      }
    };
  } catch (error) {
    return { success: false, message: error.message, enhanced: true };
  }
}

/**
 * Test enhanced functionality
 */
function testEnhancedFunctionality() {
  const tests = {
    enhancedStatusSystem: !!enhancedStatusSystem,
    enhancedRecordingWizard: !!enhancedRecordingWizard,
    domPathGenerator: !!domPathGenerator,
    formAutomation: !!formAutomation,
    contentScript: true
  };

  const passedTests = Object.values(tests).filter(Boolean).length;
  const totalTests = Object.keys(tests).length;

  return {
    success: passedTests > 0,
    enhanced: true,
    message: `${passedTests}/${totalTests} enhanced features available`,
    details: tests,
    score: Math.round((passedTests / totalTests) * 100)
  };
}

/**
 * Fallback basic form filling for compatibility
 */
async function fillFormsBasic() {
  try {
    const fields = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], select, textarea');
    let filledCount = 0;

    for (const field of fields) {
      if (fillBasicField(field)) {
        filledCount++;
      }
    }

    return { 
      success: true, 
      message: `Filled ${filledCount} fields (basic mode)`,
      enhanced: false 
    };
  } catch (error) {
    return { success: false, message: error.message, enhanced: false };
  }
}

/**
 * Basic field filling for fallback
 */
function fillBasicField(field) {
  try {
    const fieldName = getFieldName(field).toLowerCase();
    
    if (field.tagName === 'INPUT') {
      if (field.type === 'text') {
        if (fieldName.includes('name')) {
          field.value = 'John Doe';
        } else if (fieldName.includes('email')) {
          field.value = 'john.doe@example.com';
        } else if (fieldName.includes('phone')) {
          field.value = '(555) 123-4567';
        } else {
          field.value = 'Sample text';
        }
        field.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      } else if (field.type === 'email') {
        field.value = 'john.doe@example.com';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      }
    } else if (field.tagName === 'SELECT' && field.options.length > 1) {
      field.selectedIndex = 1;
      field.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    
    return false;
  } catch (error) {
    console.warn('Basic field filling failed:', error);
    return false;
  }
}

// Initialize enhanced modules when DOM is ready
function initializeContentScript() {
  console.log('🔧 Initializing enhanced content script...');
  
  const initialized = initializeEnhancedModules();
  
  if (initialized) {
    console.log('🎯 Enhanced Content Script fully initialized');
  } else {
    console.warn('⚠️ Enhanced Content Script initialized with limited functionality');
  }

  // Setup message listener
  chrome.runtime.onMessage.addListener(handleEnhancedMessages);
}

// Initialize based on document state
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeContentScript);
} else {
  initializeContentScript();
}

// Global utilities for enhanced features
window.enhancedFormFiller = {
  fillForm: fillFormWithEnhancedFeatures,
  startRecording: () => enhancedRecordingWizard?.startRecording(),
  stopRecording: () => enhancedRecordingWizard?.stopRecording(),
  showStatus: (message, type, duration) => enhancedStatusSystem?.show(message, type, duration),
  getFormStats: getEnhancedFormStats,
  testFeatures: testEnhancedFunctionality,
  enhanced: true
};

console.log('✨ Enhanced Form Auto-Filler Content Script loaded with ACF patterns!');