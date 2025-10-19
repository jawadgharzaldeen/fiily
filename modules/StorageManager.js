/**
 * StorageManager Module - Storage Abstraction Layer
 * 
 * Responsibilities:
 * - Load field mappings from storage/config
 * - Load input types configuration
 * - Abstract storage controller complexity
 * - Handle initialization and fallbacks
 */

class StorageManager {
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
      console.log('ℹ️ StorageManager already initialized');
      return true;
    }

    console.log('🔧 Initializing StorageManager...');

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
   */
  async _loadConfigurations() {
    // Try to load from JSON configs first using configLoader
    if (this.configLoader) {
      console.log('📦 Loading from JSON configuration files...');
      const configs = await this.configLoader.loadConfigs();

      // Check storage controller for user overrides
      if (this.storageController) {
        const storedMappings = await this.storageController.getAllMappings();
        const storedInputTypes = await this.storageController.getAllInputTypes();

        // Merge JSON configs with storage (storage takes precedence)
        this.fieldMappings = Object.keys(storedMappings).length > 0 
          ? storedMappings 
          : configs.fieldMappings;
        this.inputTypesConfig = Object.keys(storedInputTypes).length > 0 
          ? storedInputTypes 
          : configs.inputTypesConfig;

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
      this.inputTypesConfig = await this.storageController.getAllInputTypes();
      console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from storage`);
    } else if (typeof FIELD_MAPPINGS !== 'undefined') {
      // Fallback to default JS constants
      console.log('📦 Storage controller not available, using FIELD_MAPPINGS...');
      this.fieldMappings = FIELD_MAPPINGS;
      console.log(`✅ Loaded ${Object.keys(this.fieldMappings).length} field mappings from defaults`);
    } else {
      throw new Error('No field mappings available - critical initialization failure');
    }

    // Load input types configuration if not already loaded
    if (!this.inputTypesConfig || Object.keys(this.inputTypesConfig).length === 0) {
      if (this.storageController) {
        try {
          this.inputTypesConfig = await this.storageController.getAllInputTypes();
          console.log('✅ Loaded input types configuration from storage controller');
        } catch (error) {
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

console.log('✅ StorageManager module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StorageManager };
}
