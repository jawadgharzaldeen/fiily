/**
 * Configuration Loader
 * Loads user-editable JSON configuration files with fallback to default JS configs
 * Provides flexibility for users to modify configs without editing code
 */

class ConfigLoader {
  constructor() {
    this.fieldMappings = null;
    this.inputTypesConfig = null;
    this.loadingPromise = null;
  }

  /**
   * Load all configuration files
   * @returns {Promise<Object>} Object containing fieldMappings and inputTypesConfig
   */
  async loadConfigs() {
    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.loadingPromise = this._loadConfigsInternal();
    return this.loadingPromise;
  }

  async _loadConfigsInternal() {
    try {
      console.log('📦 [Config Loader] Loading configurations...');

      // Try to load from JSON files first
      const [fieldMappingsJson, inputTypesJson] = await Promise.all([
        this.loadJsonConfig('config/field-mappings.json'),
        this.loadJsonConfig('config/input-types-config.json')
      ]);

      // Use JSON if available, fallback to JS constants
      this.fieldMappings = fieldMappingsJson || (typeof FIELD_MAPPINGS !== 'undefined' ? FIELD_MAPPINGS : {});
      this.inputTypesConfig = inputTypesJson || (typeof INPUT_TYPES_CONFIG !== 'undefined' ? INPUT_TYPES_CONFIG : {});

      console.log('✅ [Config Loader] Configurations loaded successfully');
      console.log(`   📝 Field Mappings: ${Object.keys(this.fieldMappings).length} fields`);
      console.log(`   🎛️ Input Types: ${Object.keys(this.inputTypesConfig).length} categories`);

      return {
        fieldMappings: this.fieldMappings,
        inputTypesConfig: this.inputTypesConfig
      };
    } catch (error) {
      console.error('❌ [Config Loader] Error loading configs:', error);
      
      // Ultimate fallback to JS constants
      this.fieldMappings = typeof FIELD_MAPPINGS !== 'undefined' ? FIELD_MAPPINGS : {};
      this.inputTypesConfig = typeof INPUT_TYPES_CONFIG !== 'undefined' ? INPUT_TYPES_CONFIG : {};
      
      return {
        fieldMappings: this.fieldMappings,
        inputTypesConfig: this.inputTypesConfig
      };
    }
  }

  /**
   * Load a JSON configuration file
   * @param {string} path - Path to the JSON file relative to extension root
   * @returns {Promise<Object|null>} Parsed JSON object or null if failed
   */
  async loadJsonConfig(path) {
    try {
      const url = chrome.runtime.getURL(path);
      console.log(`📄 [Config Loader] Loading: ${path}`);
      
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn(`⚠️ [Config Loader] Failed to load ${path}: ${response.status}`);
        return null;
      }

      const config = await response.json();
      console.log(`✅ [Config Loader] Loaded: ${path}`);
      return config;
    } catch (error) {
      console.warn(`⚠️ [Config Loader] Error loading ${path}:`, error.message);
      return null;
    }
  }

  /**
   * Save configurations to JSON files (for advanced users)
   * Note: This requires appropriate file system access
   * For now, this will save to Chrome storage
   */
  async saveConfigs(fieldMappings, inputTypesConfig) {
    try {
      console.log('💾 [Config Loader] Saving configurations to storage...');
      
      if (typeof storageController !== 'undefined') {
        await Promise.all([
          storageController.saveFieldMappings(fieldMappings),
          storageController.saveInputTypesConfig(inputTypesConfig)
        ]);
        
        console.log('✅ [Config Loader] Configurations saved successfully');
        
        // Reload configs
        this.loadingPromise = null;
        await this.loadConfigs();
      } else {
        console.error('❌ [Config Loader] storageController not available');
      }
    } catch (error) {
      console.error('❌ [Config Loader] Error saving configs:', error);
      throw error;
    }
  }

  /**
   * Export configurations as JSON string
   * @returns {string} JSON string of all configurations
   */
  exportConfigsAsJson() {
    return JSON.stringify({
      fieldMappings: this.fieldMappings,
      inputTypesConfig: this.inputTypesConfig
    }, null, 2);
  }

  /**
   * Import configurations from JSON string
   * @param {string} jsonString - JSON string containing configurations
   */
  async importConfigsFromJson(jsonString) {
    try {
      const configs = JSON.parse(jsonString);
      
      if (configs.fieldMappings) {
        this.fieldMappings = configs.fieldMappings;
      }
      
      if (configs.inputTypesConfig) {
        this.inputTypesConfig = configs.inputTypesConfig;
      }

      console.log('✅ [Config Loader] Configurations imported successfully');
      
      // Save to storage
      await this.saveConfigs(this.fieldMappings, this.inputTypesConfig);
    } catch (error) {
      console.error('❌ [Config Loader] Error importing configs:', error);
      throw error;
    }
  }

  /**
   * Get field mappings
   * @returns {Object} Field mappings configuration
   */
  getFieldMappings() {
    return this.fieldMappings || {};
  }

  /**
   * Get input types configuration
   * @returns {Object} Input types configuration
   */
  getInputTypesConfig() {
    return this.inputTypesConfig || {};
  }

  /**
   * Download configurations as JSON files
   */
  downloadConfigs() {
    // Download field mappings
    this.downloadJson(this.fieldMappings, 'field-mappings.json');
    
    // Download input types config
    this.downloadJson(this.inputTypesConfig, 'input-types-config.json');
    
    console.log('📥 [Config Loader] Configuration files downloaded');
  }

  /**
   * Helper to download an object as JSON file
   * @param {Object} data - Data to download
   * @param {string} filename - Filename for the download
   */
  downloadJson(data, filename) {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    
    URL.revokeObjectURL(url);
  }
}

// Create global instance
const configLoader = new ConfigLoader();

// Export for use in extension
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ConfigLoader, configLoader };
}
