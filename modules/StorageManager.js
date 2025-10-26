/**
 * FormStorageManager Module - Storage Abstraction Layer
 *
 * Responsibilities:
 * - Load field mappings from storage/config
 * - Load input types configuration
 * - Abstract storage controller complexity
 * - Handle initialization and fallbacks
 */

class FormStorageManager {
  constructor(dependencies = {}) {
    this.storageController = dependencies.storageController || null;
    this.configLoader = dependencies.configLoader || null;
    this.errorHandler = dependencies.errorHandler || null;
    this.fieldMappings = {};
    this.inputTypesConfig = {};
    this.initialized = false;
  }

  /**
   * Initialize storage and load configurations
   */
  async initialize() {
    if (this.initialized) {
      console.log('ℹ️ FormStorageManager already initialized');
      return true;
    }

    console.log('🔧 Initializing FormStorageManager...');

    try {
      await this._loadConfigurations();
      this.initialized = true;
      console.log('✅ StorageManager initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ StorageManager initialization failed:', error);
      if (this.errorHandler) {
        this.errorHandler.handle(error, {
          operation: 'StorageManager.initialize',
          severity: 'critical'
        });
      }
      throw error;
    }
  }

  /**
   * Load configurations from storage/JSON
   * LAZY LOADING FIX: Request data from background service worker cache
   */
  async _loadConfigurations() {
    // Try to load from background service worker (lazy loading with cache)
    try {
      console.log('📦 Requesting field mappings from background service worker...');
      const mappingsResponse = await chrome.runtime.sendMessage({ action: 'getFieldMappings' });

      if (mappingsResponse?.success && mappingsResponse.data) {
        this.fieldMappings = mappingsResponse.data;
        console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from cache`);
      } else {
        throw new Error('Failed to fetch field mappings from background');
      }
    } catch (error) {
      console.warn('⚠️ Could not load field mappings from background, trying fallback:', error);

      // Fallback: Try storage controller
      if (this.storageController) {
        try {
          console.log('📦 Fallback: Loading from storage controller...');
          this.fieldMappings = await this.storageController.getAllMappings();
          console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from storage`);
        } catch (storageError) {
          console.warn('⚠️ Storage controller failed, trying embedded constants:', storageError);
          if (typeof FIELD_MAPPINGS !== 'undefined') {
            console.log('📦 Fallback: Using embedded FIELD_MAPPINGS...');
            this.fieldMappings = FIELD_MAPPINGS;
            console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from defaults`);
          } else {
            throw new Error('No field mappings available - critical initialization failure');
          }
        }
      } else if (typeof FIELD_MAPPINGS !== 'undefined') {
        // Last resort: Use embedded constants
        console.log('📦 Fallback: Using embedded FIELD_MAPPINGS...');
        this.fieldMappings = FIELD_MAPPINGS;
        console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from defaults`);
      } else {
        throw new Error('No field mappings available - critical initialization failure');
      }
    }

    // Load input types configuration
    try {
      console.log('📦 Requesting input types from background service worker...');
      const typesResponse = await chrome.runtime.sendMessage({ action: 'getInputTypes' });

      if (typesResponse?.success && typesResponse.data) {
        this.inputTypesConfig = typesResponse.data;
        console.log(`✅ Loaded ${Object.keys(this.inputTypesConfig).length} input type categories from cache`);
      } else {
        throw new Error('Failed to fetch input types from background');
      }
    } catch (error) {
      console.warn('⚠️ Could not load input types from background, using fallback:', error);

      // Fallback options
      if (this.storageController) {
        try {
          this.inputTypesConfig = await this.storageController.getAllInputTypes();
          console.log('✅ Loaded input types from storage controller');
        } catch (storageError) {
          console.warn('⚠️ Storage controller failed:', storageError);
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
  }

  /**
   * Get field mappings
   */
  getFieldMappings() {
    return this.fieldMappings;
  }

  /**
   * Get input types configuration
   */
  getInputTypesConfig() {
    return this.inputTypesConfig;
  }

  /**
   * Get specific field mapping by name
   */
  getMapping(fieldName) {
    return this.fieldMappings[fieldName] || null;
  }

  /**
   * Check if initialized
   */
  isInitialized() {
    return this.initialized;
  }

  /**
   * Reload configurations (useful for testing or config updates)
   */
  async reload() {
    this.initialized = false;
    this.fieldMappings = {};
    this.inputTypesConfig = {};
    await this.initialize();
  }
}

console.log('✅ FormStorageManager module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FormStorageManager };
}
