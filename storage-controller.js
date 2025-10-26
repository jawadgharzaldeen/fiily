/**
 * Storage Controller - Manages field mappings data
 * Handles read, update, export, and import operations
 * Syncs data between Chrome storage and runtime
 *
 * ISSUE #2 FIX: Added Promise queue to prevent race conditions
 * Ensures sequential processing of storage operations
 */

class StorageController {
  constructor() {
    this.storageKey = 'fieldMappingsData';
    this.inputTypesKey = 'inputTypesConfig';
    this.defaultMappings = typeof FIELD_MAPPINGS !== 'undefined' ? FIELD_MAPPINGS : {};
    this.defaultInputTypes = typeof INPUT_TYPES_CONFIG !== 'undefined' ? INPUT_TYPES_CONFIG : {};
    this.currentMappings = null;
    this.currentInputTypes = null;

    // ERR-002 FIX: Replace busy-wait lock with PromiseQueue
    this.operationQueue = typeof PromiseQueue !== 'undefined' ? new PromiseQueue('StorageController') : null;
    this.initPromise = null; // Cache initialization promise

    // ISSUE #5 FIX: Memory cache with invalidation
    this.memoryCache = {
      enabled: true,
      data: null,
      timestamp: null,
      ttl: 5 * 60 * 1000 // 5 minutes cache lifetime
    };

    // ISSUE #5 FIX: Lazy loading flags
    this.inputTypesLoaded = false;
    this.mappingsLoaded = false;

    // ISSUE #14 FIX: Multi-tab synchronization
    this._initStorageListener();
  }

  /**
   * Queue an async operation to prevent race conditions
   * ERR-002 FIX: Uses PromiseQueue instead of busy-wait polling
   * @param {Function} operation - Async function to queue
   * @param {Object} context - Optional context for debugging
   * @returns {Promise} Result of the operation
   */
  async _queueOperation(operation, context = {}) {
    // Fallback to direct execution if PromiseQueue not available
    if (!this.operationQueue) {
      console.warn('⚠️ PromiseQueue not available, executing operation directly');
      return await operation();
    }

    return this.operationQueue.enqueue(operation, context);
  }

  /**
   * ISSUE #5 FIX: Check if memory cache is valid
   * @private
   */
  _isCacheValid() {
    if (!this.memoryCache.enabled || !this.memoryCache.data || !this.memoryCache.timestamp) {
      return false;
    }

    const age = Date.now() - this.memoryCache.timestamp;
    return age < this.memoryCache.ttl;
  }

  /**
   * ISSUE #5 FIX: Update memory cache
   * @private
   */
  _updateCache(mappings, inputTypes) {
    if (this.memoryCache.enabled) {
      this.memoryCache.data = { mappings, inputTypes };
      this.memoryCache.timestamp = Date.now();
    }
  }

  /**
   * Invalidate memory cache
   * ERR-002 FIX: Complete cache invalidation including all flags
   */
  invalidateCache() {
    this.memoryCache.data = null;
    this.memoryCache.timestamp = null;
    this.inputTypesLoaded = false;
    this.mappingsLoaded = false;
    console.log('🗑️ Memory cache invalidated');
  }

  /**
   * Get queue statistics (for monitoring dashboard)
   * @returns {Object} Queue statistics or null if queue not available
   */
  getQueueStats() {
    if (!this.operationQueue) {
      return null;
    }
    return this.operationQueue.getStats();
  }

  /**
   * ISSUE #14 FIX: Initialize storage change listener for multi-tab synchronization
   * Listens for changes made by other tabs and synchronizes local state
   * @private
   */
  _initStorageListener() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.onChanged) {
      console.warn('⚠️ chrome.storage.onChanged not available');
      return;
    }

    chrome.storage.onChanged.addListener((changes, areaName) => {
      // Only handle local storage changes
      if (areaName !== 'local') {
        return;
      }

      // Field mappings changed by another tab
      if (changes[this.storageKey]) {
        console.log('📢 Field mappings changed by another tab, synchronizing...');
        const newValue = changes[this.storageKey].newValue;

        if (newValue) {
          this.currentMappings = newValue;
          this.invalidateCache();
          console.log('✅ Field mappings synchronized from another tab');
        }
      }

      // Input types changed by another tab
      if (changes[this.inputTypesKey]) {
        console.log('📢 Input types changed by another tab, synchronizing...');
        const newValue = changes[this.inputTypesKey].newValue;

        if (newValue) {
          this.currentInputTypes = newValue;
          this.invalidateCache();
          console.log('✅ Input types synchronized from another tab');
        }
      }
    });

    console.log('✅ Multi-tab storage listener initialized');
  }

  /**
   * Initialize - Load data from Chrome storage or use defaults
   * Uses local storage instead of sync storage due to large data size
   *
   * ISSUE #2 FIX: Uses cached promise to prevent multiple concurrent initializations
   * ISSUE #5 FIX: Added memory cache layer for faster repeated access
   */
  async init() {
    // ISSUE #5 FIX: Return from memory cache if valid
    if (this._isCacheValid()) {
      console.log('⚡ Using memory cache (< 1ms)');
      this.currentMappings = this.memoryCache.data.mappings;
      this.currentInputTypes = this.memoryCache.data.inputTypes;
      return {
        mappings: this.currentMappings,
        inputTypes: this.currentInputTypes,
        source: 'memory-cache'
      };
    }

    // Return cached init promise if already initializing
    if (this.initPromise) {
      return this.initPromise;
    }

    // Return data if already initialized
    if (this.currentMappings && this.currentInputTypes) {
      return {
        mappings: this.currentMappings,
        inputTypes: this.currentInputTypes,
        source: 'initialized'
      };
    }

    console.log('🔧 Initializing Storage Controller...');
    const initStartTime = performance.now();

    // Check if Chrome storage API is available
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      console.error('❌ Chrome storage API not available - dashboard must be opened via chrome-extension:// URL');
      this.currentMappings = this.defaultMappings;
      this.currentInputTypes = this.defaultInputTypes;
      this.mappingsLoaded = true;
      this.inputTypesLoaded = true;
      return Promise.resolve();
    }

    // Cache the initialization promise
    this.initPromise = this._queueOperation(async () => {
      return new Promise((resolve) => {
        // ISSUE #5 FIX: Bulk load both keys in single storage call
        chrome.storage.local.get([this.storageKey, this.inputTypesKey], (result) => {
          // Load field mappings
          if (result[this.storageKey]) {
            this.currentMappings = result[this.storageKey];
            this.mappingsLoaded = true;
            console.log('✅ Loaded custom field mappings from storage');
          } else {
            this.currentMappings = this.defaultMappings;
            this.mappingsLoaded = true;
            console.log('✅ Using default field mappings');
          }

          // Load input types config
          if (result[this.inputTypesKey]) {
            this.currentInputTypes = result[this.inputTypesKey];
            this.inputTypesLoaded = true;
            console.log('✅ Loaded custom input types from storage');
          } else {
            this.currentInputTypes = this.defaultInputTypes;
            this.inputTypesLoaded = true;
            console.log('✅ Using default input types');
          }

          // ISSUE #5 FIX: Update memory cache
          this._updateCache(this.currentMappings, this.currentInputTypes);

          const initEndTime = performance.now();
          const initDuration = (initEndTime - initStartTime).toFixed(2);
          console.log(`⚡ Storage initialization: ${initDuration}ms`);

          resolve({
            mappings: this.currentMappings,
            inputTypes: this.currentInputTypes,
            source: 'storage',
            duration: initDuration
          });
        });
      });
    });

    return this.initPromise;
  }

  /**
   * Get all field mappings
   * @returns {Object} All field mappings
   */
  async getAllMappings() {
    if (!this.currentMappings) {
      await this.init();
    }
    return this.currentMappings;
  }

  /**
   * Get a specific field mapping
   * @param {string} fieldKey - The field key (e.g., 'email', 'firstName')
   * @returns {Object} Field mapping object with data and selectors
   */
  async getField(fieldKey) {
    if (!this.currentMappings) {
      await this.init();
    }
    return this.currentMappings[fieldKey] || null;
  }

  /**
   * Get just the data value for a field
   * @param {string} fieldKey - The field key
   * @returns {string} The data value
   */
  async getFieldValue(fieldKey) {
    const field = await this.getField(fieldKey);
    return field ? field.data : null;
  }

  /**
   * ISSUE #5 FIX: Get multiple field mappings in one call
   * @param {Array<string>} fieldKeys - Array of field keys
   * @returns {Object} Object with fieldKey: mapping pairs
   */
  async getBulkMappings(fieldKeys) {
    if (!this.currentMappings) {
      await this.init();
    }

    const result = {};
    for (const key of fieldKeys) {
      if (this.currentMappings[key]) {
        result[key] = this.currentMappings[key];
      }
    }

    return result;
  }

  /**
   * Update a single field's data value
   * @param {string} fieldKey - The field key to update
   * @param {string} newValue - The new data value
   * @returns {boolean} Success status
   *
   * ISSUE #2 FIX: Queued operation to prevent race conditions
   */
  async updateFieldValue(fieldKey, newValue) {
    return this._queueOperation(async () => {
      if (!this.currentMappings) {
        await this.init();
      }

      if (!this.currentMappings[fieldKey]) {
        console.error(`❌ Field '${fieldKey}' not found`);
        return false;
      }

      this.currentMappings[fieldKey].data = newValue;

      // ISSUE #5 FIX: Invalidate cache on write
      this.invalidateCache();

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
          console.log(`✅ Updated ${fieldKey}: "${newValue}"`);
          resolve(true);
        });
      });
    }, { operation: 'updateFieldValue', fieldKey }); // Add context
  }

  /**
   * Update multiple fields at once
   * @param {Object} updates - Object with fieldKey: newValue pairs
   * @returns {boolean} Success status
   *
   * ISSUE #2 FIX: Queued operation to prevent race conditions
   */
  async updateMultipleFields(updates) {
    return this._queueOperation(async () => {
      if (!this.currentMappings) {
        await this.init();
      }

      let updateCount = 0;

      for (const [fieldKey, newValue] of Object.entries(updates)) {
        if (this.currentMappings[fieldKey]) {
          this.currentMappings[fieldKey].data = newValue;
          updateCount++;
        } else {
          console.warn(`⚠️ Field '${fieldKey}' not found, skipping`);
        }
      }

      if (updateCount === 0) {
        console.error('❌ No valid fields to update');
        return false;
      }

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
          console.log(`✅ Updated ${updateCount} field(s)`);
          resolve(true);
        });
      });
    });
  }

  /**
   * Update a complete field mapping (data and selectors)
   * @param {string} fieldKey - The field key to update
   * @param {Object} mapping - The complete mapping object {data, selectors}
   * @returns {Promise<boolean>} Success status
   */
  async updateFieldMapping(fieldKey, mapping) {
    return this._queueOperation(async () => {
      if (!this.currentMappings) {
        await this.init();
      }

      if (!this.currentMappings[fieldKey]) {
        console.error(`❌ Field '${fieldKey}' not found`);
        return false;
      }

      // Validate mapping structure
      if (!Object.prototype.hasOwnProperty.call(mapping, 'data') || !Array.isArray(mapping.selectors)) {
        console.error(`❌ Invalid mapping structure for '${fieldKey}'`);
        return false;
      }

      this.currentMappings[fieldKey] = {
        data: mapping.data,
        selectors: mapping.selectors
      };

      // ISSUE #5 FIX: Invalidate cache on write
      this.invalidateCache();

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
          console.log(`✅ Updated field mapping: ${fieldKey}`);
          resolve(true);
        });
      });
    });
  }

  /**
   * Add a new field mapping
   * @param {string} fieldKey - The new field key
   * @param {string} data - The data value
   * @param {Array} selectors - Array of selector variations
   * @returns {boolean} Success status
   *
   * ✅ FIX: Added _queueOperation to prevent race conditions
   */
  async addField(fieldKey, data, selectors) {
    return this._queueOperation(async () => {
      if (!this.currentMappings) {
        await this.init();
      }

      if (this.currentMappings[fieldKey]) {
        console.warn(`⚠️ Field '${fieldKey}' already exists, use updateField instead`);
        return false;
      }

      this.currentMappings[fieldKey] = {
        data: data,
        selectors: selectors
      };

      // Invalidate cache on write
      this.invalidateCache();

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
          console.log(`✅ Added new field: ${fieldKey}`);
          resolve(true);
        });
      });
    });
  }

  /**
   * Delete a field mapping
   * @param {string} fieldKey - The field key to delete
   * @returns {boolean} Success status
   *
   * ✅ FIX: Added _queueOperation to prevent race conditions
   */
  async deleteField(fieldKey) {
    return this._queueOperation(async () => {
      if (!this.currentMappings) {
        await this.init();
      }

      if (!this.currentMappings[fieldKey]) {
        console.error(`❌ Field '${fieldKey}' not found`);
        return false;
      }

      delete this.currentMappings[fieldKey];

      // Invalidate cache on write
      this.invalidateCache();

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
          console.log(`✅ Deleted field: ${fieldKey}`);
          resolve(true);
        });
      });
    });
  }

  /**
   * Update all mappings at once (useful for adding new fields)
   * @param {Object} newMappings - Complete mappings object
   * @returns {Promise<boolean>} Success status
   *
   * ✅ FIX: Added _queueOperation to prevent race conditions
   */
  async updateAllMappings(newMappings) {
    return this._queueOperation(async () => {
      this.currentMappings = newMappings;

      // Invalidate cache on write
      this.invalidateCache();

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
          console.log('✅ Updated all mappings');
          resolve(true);
        });
      });
    });
  }

  /**
   * Reset to default mappings
   * @returns {boolean} Success status
   */
  async resetToDefaults() {
    // Create a deep copy and clear all data values (keep structure but empty values)
    this.currentMappings = JSON.parse(JSON.stringify(this.defaultMappings));

    // Clear all data values to empty strings
    for (const key in this.currentMappings) {
      if (this.currentMappings[key] && typeof this.currentMappings[key] === 'object') {
        this.currentMappings[key].data = '';
      }
    }

    return new Promise((resolve) => {
      chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
        console.log('✅ Reset field mappings - all values cleared');
        resolve(true);
      });
    });
  }

  /**
   * Export all mappings as JSON
   * @returns {string} JSON string of all mappings
   */
  async exportMappings() {
    if (!this.currentMappings) {
      await this.init();
    }
    return JSON.stringify(this.currentMappings, null, 2);
  }

  /**
   * Import mappings from JSON
   * @param {string} jsonString - JSON string of mappings
   * @returns {boolean} Success status
   */
  async importMappings(jsonString) {
    try {
      const importedMappings = JSON.parse(jsonString);

      // Validate structure
      for (const [key, value] of Object.entries(importedMappings)) {
        if (!value.data || !value.selectors || !Array.isArray(value.selectors)) {
          console.error(`❌ Invalid format for field '${key}'`);
          return false;
        }
      }

      this.currentMappings = importedMappings;

      // ISSUE #5 FIX: Invalidate cache on import
      this.invalidateCache();

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
          console.log('✅ Imported field mappings successfully');
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Import failed:', error.message);
      return false;
    }
  }

  /**
   * Get storage statistics
   * @returns {Object} Storage stats
   */
  async getStats() {
    if (!this.currentMappings) {
      await this.init();
    }

    const stats = {
      totalFields: Object.keys(this.currentMappings).length,
      totalSelectors: 0,
      categories: {},
      storageSize: JSON.stringify(this.currentMappings).length
    };

    for (const value of Object.values(this.currentMappings)) {
      stats.totalSelectors += value.selectors.length;
    }

    return stats;
  }

  /**
   * Search for fields by selector
   * @param {string} selectorName - The selector to search for
   * @returns {Array} Array of field keys that use this selector
   */
  async findFieldsBySelector(selectorName) {
    if (!this.currentMappings) {
      await this.init();
    }

    const matches = [];

    for (const [fieldKey, fieldConfig] of Object.entries(this.currentMappings)) {
      if (fieldConfig.selectors.includes(selectorName)) {
        matches.push(fieldKey);
      }
    }

    return matches;
  }

  /**
   * Add a selector to existing field
   * @param {string} fieldKey - The field to update
   * @param {string} newSelector - The selector to add
   * @returns {boolean} Success status
   */
  async addSelector(fieldKey, newSelector) {
    if (!this.currentMappings) {
      await this.init();
    }

    if (!this.currentMappings[fieldKey]) {
      console.error(`❌ Field '${fieldKey}' not found`);
      return false;
    }

    if (this.currentMappings[fieldKey].selectors.includes(newSelector)) {
      console.warn(`⚠️ Selector '${newSelector}' already exists for ${fieldKey}`);
      return false;
    }

    this.currentMappings[fieldKey].selectors.push(newSelector);

    return new Promise((resolve) => {
      chrome.storage.local.set({ [this.storageKey]: this.currentMappings }, () => {
        console.log(`✅ Added selector '${newSelector}' to ${fieldKey}`);
        resolve(true);
      });
    });
  }

  /**
   * Get all field keys
   * @returns {Array} Array of all field keys
   */
  async getFieldKeys() {
    if (!this.currentMappings) {
      await this.init();
    }
    return Object.keys(this.currentMappings);
  }

  /**
   * Check if field exists
   * @param {string} fieldKey - The field key to check
   * @returns {boolean} True if exists
   */
  async hasField(fieldKey) {
    if (!this.currentMappings) {
      await this.init();
    }
    return Object.prototype.hasOwnProperty.call(this.currentMappings, fieldKey);
  }

  /**
   * Get simplified data object (just key: value pairs)
   * @returns {Object} Simplified object with fieldKey: data pairs
   */
  async getSimplifiedData() {
    if (!this.currentMappings) {
      await this.init();
    }

    const simplified = {};
    for (const [key, value] of Object.entries(this.currentMappings)) {
      simplified[key] = value.data;
    }
    return simplified;
  }

  // ==================== INPUT TYPES MANAGEMENT ====================

  /**
   * ISSUE #5 FIX: Lazy load input types only when needed
   * @private
   */
  async _lazyLoadInputTypes() {
    if (this.inputTypesLoaded && this.currentInputTypes) {
      return;
    }

    console.log('⚡ Lazy loading input types...');
    const loadStart = performance.now();

    return new Promise((resolve) => {
      chrome.storage.local.get([this.inputTypesKey], (result) => {
        if (result[this.inputTypesKey]) {
          this.currentInputTypes = result[this.inputTypesKey];
          console.log('✅ Lazy loaded custom input types');
        } else {
          this.currentInputTypes = this.defaultInputTypes;
          console.log('✅ Using default input types (lazy)');
        }

        this.inputTypesLoaded = true;
        const loadEnd = performance.now();
        console.log(`⚡ Input types lazy load: ${(loadEnd - loadStart).toFixed(2)}ms`);
        resolve();
      });
    });
  }

  /**
   * Get all input types configuration
   * ISSUE #5 FIX: Uses lazy loading if not already loaded
   * @returns {Object} All input types config
   */
  async getAllInputTypes() {
    if (!this.inputTypesLoaded) {
      await this._lazyLoadInputTypes();
    }
    return this.currentInputTypes || this.defaultInputTypes;
  }

  /**
   * Get a specific input type category
   * @param {string} category - Category name (e.g., 'checkboxes', 'radioButtons')
   * @returns {Object} Input type category config
   */
  async getInputTypeCategory(category) {
    const allTypes = await this.getAllInputTypes();
    return allTypes[category] || {};
  }

  /**
   * Get a specific input field config
   * @param {string} category - Category name
   * @param {string} fieldKey - Field key within category
   * @returns {Object} Input field config
   */
  async getInputField(category, fieldKey) {
    const categoryConfig = await this.getInputTypeCategory(category);
    return categoryConfig[fieldKey] || null;
  }

  /**
   * Update input type field value
   * @param {string} category - Category name
   * @param {string} fieldKey - Field key
   * @param {any} newValue - New value for the field
   * @returns {Promise<boolean>} Success status
   */
  async updateInputFieldValue(category, fieldKey, newValue) {
    try {
      const allTypes = await this.getAllInputTypes();

      if (!allTypes[category] || !allTypes[category][fieldKey]) {
        console.error(`❌ Input field not found: ${category}.${fieldKey}`);
        return false;
      }

      allTypes[category][fieldKey].data = newValue;
      this.currentInputTypes = allTypes;

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.inputTypesKey]: allTypes }, () => {
          console.log(`✅ Updated ${category}.${fieldKey} = ${newValue}`);
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Error updating input field:', error);
      return false;
    }
  }

  /**
   * Add new input field to a category
   * @param {string} category - Category name
   * @param {string} fieldKey - New field key
   * @param {Object} config - Field configuration
   * @returns {Promise<boolean>} Success status
   */
  async addInputField(category, fieldKey, config) {
    try {
      const allTypes = await this.getAllInputTypes();

      if (!allTypes[category]) {
        allTypes[category] = {};
      }

      allTypes[category][fieldKey] = config;
      this.currentInputTypes = allTypes;

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.inputTypesKey]: allTypes }, () => {
          console.log(`✅ Added new field: ${category}.${fieldKey}`);
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Error adding input field:', error);
      return false;
    }
  }

  /**
   * Delete an input field from a category
   * @param {string} category - Category name
   * @param {string} fieldKey - Field key to delete
   * @returns {Promise<boolean>} Success status
   */
  async deleteInputField(category, fieldKey) {
    try {
      const allTypes = await this.getAllInputTypes();

      if (!allTypes[category] || !allTypes[category][fieldKey]) {
        console.error(`❌ Input field not found: ${category}.${fieldKey}`);
        return false;
      }

      delete allTypes[category][fieldKey];
      this.currentInputTypes = allTypes;

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.inputTypesKey]: allTypes }, () => {
          console.log(`✅ Deleted field: ${category}.${fieldKey}`);
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Error deleting input field:', error);
      return false;
    }
  }

  /**
   * Update all input types at once (useful for adding new input types)
   * @param {Object} newInputTypes - Complete input types object
   * @returns {Promise<boolean>} Success status
   */
  async updateAllInputTypes(newInputTypes) {
    try {
      if (!this._isValidInputTypesConfig(newInputTypes)) {
        console.error('❌ Error updating input types: invalid configuration format');
        return false;
      }

      this.currentInputTypes = newInputTypes;
      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.inputTypesKey]: this.currentInputTypes }, () => {
          console.log('✅ Updated all input types');
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Error updating all input types:', error);
      return false;
    }
  }

  /**
   * Update multiple input fields at once
   * @param {Object} updates - Object with category.fieldKey paths and values
   * @returns {Promise<boolean>} Success status
   */
  async updateMultipleInputFields(updates) {
    try {
      const allTypes = await this.getAllInputTypes();

      for (const [path, value] of Object.entries(updates)) {
        const [category, fieldKey] = path.split('.');

        if (allTypes[category] && allTypes[category][fieldKey]) {
          allTypes[category][fieldKey].data = value;
        }
      }

      this.currentInputTypes = allTypes;

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.inputTypesKey]: allTypes }, () => {
          console.log(`✅ Updated ${Object.keys(updates).length} input fields`);
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Error updating multiple input fields:', error);
      return false;
    }
  }

  /**
   * Reset input types to defaults
   * @returns {Promise<boolean>} Success status
   */
  async resetInputTypesToDefaults() {
    try {
      // Create a deep copy and clear all data values (keep structure but empty values)
      this.currentInputTypes = JSON.parse(JSON.stringify(this.defaultInputTypes));

      // Clear all data values for each category
      for (const category in this.currentInputTypes) {
        const fields = this.currentInputTypes[category];
        for (const key in fields) {
          if (fields[key] && typeof fields[key] === 'object') {
            // For checkboxes, set to false; for others, set to empty string
            if (category === 'checkboxes') {
              fields[key].data = false;
            } else {
              fields[key].data = '';
            }
          }
        }
      }

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.inputTypesKey]: this.currentInputTypes }, () => {
          console.log('✅ Reset input types - all values cleared');
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Error resetting input types:', error);
      return false;
    }
  }

  /**
   * Export input types configuration
   * @returns {Object} Input types config
   */
  async exportInputTypes() {
    const allTypes = await this.getAllInputTypes();
    return allTypes;
  }

  /**
   * Import input types configuration
   * @param {Object} config - Input types config to import
   * @returns {Promise<boolean>} Success status
   */
  async importInputTypes(config) {
    try {
      if (!this._isValidInputTypesConfig(config)) {
        console.error('❌ Error importing input types: invalid configuration format');
        return false;
      }

      this.currentInputTypes = config;

      return new Promise((resolve) => {
        chrome.storage.local.set({ [this.inputTypesKey]: config }, () => {
          console.log('✅ Imported input types configuration');
          resolve(true);
        });
      });
    } catch (error) {
      console.error('❌ Error importing input types:', error);
      return false;
    }
  }

  /**
   * Get statistics about input types
   * @returns {Object} Statistics
   */
  async getInputTypesStats() {
    const allTypes = await this.getAllInputTypes();

    const stats = {
      totalCategories: Object.keys(allTypes).length,
      totalFields: 0,
      totalSelectors: 0,
      categories: {}
    };

    for (const [category, fields] of Object.entries(allTypes)) {
      const fieldCount = Object.keys(fields).length;
      let selectorCount = 0;

      for (const field of Object.values(fields)) {
        if (field.selectors && Array.isArray(field.selectors)) {
          selectorCount += field.selectors.length;
        }
      }

      stats.categories[category] = {
        fields: fieldCount,
        selectors: selectorCount
      };

      stats.totalFields += fieldCount;
      stats.totalSelectors += selectorCount;
    }

    return stats;
  }

  _isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  _isValidInputTypesConfig(config) {
    if (!this._isPlainObject(config)) {
      return false;
    }

    for (const fields of Object.values(config)) {
      if (!this._isPlainObject(fields)) {
        return false;
      }

      for (const fieldConfig of Object.values(fields)) {
        if (!this._isPlainObject(fieldConfig)) {
          return false;
        }

        if (!Object.prototype.hasOwnProperty.call(fieldConfig, 'data')) {
          return false;
        }

        if (fieldConfig.selectors && !Array.isArray(fieldConfig.selectors)) {
          return false;
        }

        if (fieldConfig.options && !Array.isArray(fieldConfig.options)) {
          return false;
        }
      }
    }

    return true;
  }
}

// Create global instance
const storageController = new StorageController();

// Auto-initialize the global instance
(async function () {
  try {
    await storageController.init();
    console.log('✅ Global StorageController initialized');
  } catch (error) {
    console.error('❌ Failed to initialize global StorageController:', error);
  }
})();

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StorageController, storageController };
}
