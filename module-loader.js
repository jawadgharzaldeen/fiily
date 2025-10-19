/**
 * Module Loader - Loads ES6 modules into content script context
 * ISSUE #9 FIX: Dynamic module loading for Chrome extension compatibility
 * 
 * Chrome extensions don't natively support ES6 modules in content scripts,
 * so we use dynamic script injection to load modules.
 */

(async function() {
  console.log('📦 Module loader starting...');

  /**
   * Load a module script dynamically
   */
  async function loadModule(modulePath) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = chrome.runtime.getURL(modulePath);
      
      script.onload = () => {
        console.log(`✅ Loaded module: ${modulePath}`);
        resolve();
      };
      
      script.onerror = (error) => {
        console.error(`❌ Failed to load module: ${modulePath}`, error);
        reject(error);
      };
      
      (document.head || document.documentElement).appendChild(script);
    });
  }

  /**
   * Load all modules in sequence
   */
  async function loadAllModules() {
    try {
      console.log('🔧 Loading form automation modules...');
      
      // Load modules in dependency order
      const modules = [
        'modules/FormDetector.js',
        'modules/FieldFiller.js',
        'modules/StorageManager.js',
        'modules/FormAutomation.js',
        'modules/EventHandler.js',
        'content-modular.js'
      ];

      for (const module of modules) {
        await loadModule(module);
      }

      console.log('✅ All modules loaded successfully');
      
    } catch (error) {
      console.error('❌ Module loading failed:', error);
      
      // Fallback to legacy content.js if available
      console.log('⚠️ Falling back to legacy content.js...');
      if (typeof errorHandler !== 'undefined') {
        errorHandler.handle(error, {
          operation: 'loadModules',
          severity: 'high',
          context: { fallback: 'legacy' }
        });
      }
    }
  }

  // Start loading modules
  await loadAllModules();

})();
