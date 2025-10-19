/**
 * Content Script - Modular Form Automation
 * ISSUE #9 FIX: Refactored into ES6 modules for better organization
 * 
 * Module Architecture:
 * - FormAutomation.js: Main orchestrator
 * - FormDetector.js: Field detection logic
 * - FieldFiller.js: Field filling strategies
 * - StorageManager.js: Configuration loading
 * - EventHandler.js: Message routing
 */

console.log('Universal Form Automation Extension Loading (Modular)...');

/**
 * Wait for all modules to be available
 */
function waitForModules() {
  return new Promise((resolve) => {
    const checkModules = setInterval(() => {
      if (typeof FormAutomation !== 'undefined' && 
          typeof EventHandler !== 'undefined') {
        clearInterval(checkModules);
        resolve();
      }
    }, 50);
    
    // Timeout after 5 seconds
    setTimeout(() => {
      clearInterval(checkModules);
      resolve();
    }, 5000);
  });
}

/**
 * Initialize the form automation system
 */
async function initializeFormAutomation() {
  console.log('🔧 Initializing modular form automation...');
  
  // Wait for modules to load
  await waitForModules();

  try {
    // Gather dependencies from global scope
    const dependencies = {
      storageController: typeof storageController !== 'undefined' ? storageController : null,
      configLoader: typeof configLoader !== 'undefined' ? configLoader : null,
      fieldIndexer: typeof fieldIndexer !== 'undefined' ? fieldIndexer : null,
      inputSanitizer: typeof inputSanitizer !== 'undefined' ? inputSanitizer : null,
      errorHandler: typeof errorHandler !== 'undefined' ? errorHandler : null
    };

    // Create FormAutomation instance
    const automation = new FormAutomation(dependencies);

    // Initialize
    await automation.initialize();

    // Create EventHandler with automation instance
    const messageValidator = typeof messageValidator !== 'undefined' ? messageValidator : null;
    const eventHandler = new EventHandler({
      formAutomation: automation,
      messageValidator: messageValidator,
      errorHandler: dependencies.errorHandler
    });

    // Set up message listener
    eventHandler.setupMessageListener();

    console.log('✅ Modular form automation initialized successfully');
    
    // Export to global scope for backward compatibility
    window.formAutomation = automation;
    window.eventHandler = eventHandler;

    return automation;

  } catch (error) {
    console.error('❌ Failed to initialize form automation:', error);
    
    // Try to report error if errorHandler available
    if (typeof errorHandler !== 'undefined') {
      errorHandler.handle(error, {
        operation: 'initializeFormAutomation',
        severity: 'critical',
        context: { module: 'content.js' }
      });
    }
    
    throw error;
  }
}

// Initialize when script loads
initializeFormAutomation().catch(error => {
  console.error('❌ Critical initialization error:', error);
});

console.log('✅ Modular content script loaded');
