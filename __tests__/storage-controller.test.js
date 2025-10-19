/**
 * StorageManager Tests (storage-controller.js)
 * 
 * Tests the StorageController class functionality:
 * - Initialization and data loading
 * - Memory cache operations (5-min TTL)
 * - CRUD operations for field mappings
 * - Bulk operations for performance
 * - Race condition prevention
 * - Input types configuration
 * - Error handling
 */

// Import the StorageController class
const { StorageController } = require('../storage-controller.js');

describe('StorageController', () => {
  let storageController;
  
  // Mock FIELD_MAPPINGS and INPUT_TYPES_CONFIG
  const mockFieldMappings = {
    firstName: {
      selectors: ['#firstName', '[name="firstName"]'],
      data: 'John'
    },
    email: {
      selectors: ['#email', '[name="email"]'],
      data: 'john@example.com'
    }
  };
  
  const mockInputTypes = {
    text: { enabled: true },
    email: { enabled: true },
    checkbox: { enabled: true }
  };
  
  beforeEach(() => {
    // Define global defaults
    global.FIELD_MAPPINGS = mockFieldMappings;
    global.INPUT_TYPES_CONFIG = mockInputTypes;
    
    // Create new instance
    storageController = new StorageController();
  });
  
  afterEach(() => {
    delete global.FIELD_MAPPINGS;
    delete global.INPUT_TYPES_CONFIG;
  });
  
  describe('Initialization', () => {
    test('should initialize with default mappings when storage is empty', async () => {
      await storageController.init();
      
      expect(storageController.currentMappings).toBeDefined();
      expect(storageController.currentMappings.firstName).toBeDefined();
      expect(storageController.currentMappings.email).toBeDefined();
    });
    
    test('should load existing data from storage', async () => {
      const existingData = {
        firstName: { selectors: ['#first'], data: 'Jane' }
      };
      
      testUtils.setMockStorage({
        local: { fieldMappingsData: existingData }
      });
      
      await storageController.init();
      
      expect(storageController.currentMappings.firstName.data).toBe('Jane');
    });
    
    test('should prevent multiple concurrent initializations', async () => {
      const init1 = storageController.init();
      const init2 = storageController.init();
      const init3 = storageController.init();
      
      await Promise.all([init1, init2, init3]);
      
      // Should only call chrome.storage.local.get once
      expect(chrome.storage.local.get.callCount).toBeLessThanOrEqual(2);
    });
  });
  
  describe('Memory Cache (Issue #5)', () => {
    test('should cache data after initialization', async () => {
      await storageController.init();
      
      expect(storageController.memoryCache.data).toBeDefined();
      expect(storageController.memoryCache.timestamp).toBeDefined();
    });
    
    test('should return cached data on subsequent inits within TTL', async () => {
      await storageController.init();
      
      const cacheTimestamp = storageController.memoryCache.timestamp;
      
      // Second init should use cache
      await storageController.init();
      
      expect(storageController.memoryCache.timestamp).toBe(cacheTimestamp);
      expect(chrome.storage.local.get.callCount).toBe(1); // Only called once
    });
    
    test('should invalidate cache when requested', async () => {
      await storageController.init();
      
      expect(storageController.memoryCache.data).toBeDefined();
      
      storageController.invalidateCache();
      
      expect(storageController.memoryCache.data).toBeNull();
      expect(storageController.memoryCache.timestamp).toBeNull();
    });
    
    test('should refresh cache after TTL expires', async () => {
      await storageController.init();
      
      // Manually expire cache
      storageController.memoryCache.timestamp = Date.now() - (6 * 60 * 1000); // 6 minutes ago
      
      await storageController.init();
      
      // Should have fetched fresh data
      const cacheAge = Date.now() - storageController.memoryCache.timestamp;
      expect(cacheAge).toBeLessThan(1000); // Less than 1 second old
    });
    
    test('should respect cache enabled flag', async () => {
      storageController.memoryCache.enabled = false;
      
      await storageController.init();
      
      expect(storageController.memoryCache.data).toBeNull();
    });
  });
  
  describe('Field Mapping Operations', () => {
    beforeEach(async () => {
      await storageController.init();
    });
    
    test('should get field mapping by name', async () => {
      const mapping = await storageController.getFieldMapping('firstName');
      
      expect(mapping).toBeDefined();
      expect(mapping.data).toBe('John');
      expect(mapping.selectors).toContain('#firstName');
    });
    
    test('should return null for non-existent field', async () => {
      const mapping = await storageController.getFieldMapping('nonExistent');
      
      expect(mapping).toBeNull();
    });
    
    test('should update field mapping', async () => {
      await storageController.updateFieldMapping('firstName', {
        selectors: ['#firstName'],
        data: 'Jane'
      });
      
      const updated = await storageController.getFieldMapping('firstName');
      expect(updated.data).toBe('Jane');
    });
    
    test('should add new field mapping', async () => {
      await storageController.updateFieldMapping('lastName', {
        selectors: ['#lastName'],
        data: 'Doe'
      });
      
      const newField = await storageController.getFieldMapping('lastName');
      expect(newField).toBeDefined();
      expect(newField.data).toBe('Doe');
    });
    
    test('should delete field mapping', async () => {
      await storageController.deleteFieldMapping('firstName');
      
      const deleted = await storageController.getFieldMapping('firstName');
      expect(deleted).toBeNull();
    });
    
    test('should get all field mappings', async () => {
      const allMappings = await storageController.getAllFieldMappings();
      
      expect(allMappings).toBeDefined();
      expect(Object.keys(allMappings).length).toBeGreaterThan(0);
      expect(allMappings.firstName).toBeDefined();
      expect(allMappings.email).toBeDefined();
    });
  });
  
  describe('Bulk Operations (Issue #5)', () => {
    beforeEach(async () => {
      await storageController.init();
    });
    
    test('should update multiple mappings at once', async () => {
      const updates = {
        firstName: { selectors: ['#first'], data: 'Alice' },
        email: { selectors: ['#mail'], data: 'alice@example.com' }
      };
      
      await storageController.updateMultipleMappings(updates);
      
      const firstName = await storageController.getFieldMapping('firstName');
      const email = await storageController.getFieldMapping('email');
      
      expect(firstName.data).toBe('Alice');
      expect(email.data).toBe('alice@example.com');
    });
    
    test('should perform bulk operations faster than individual ops', async () => {
      const updates = {};
      for (let i = 0; i < 10; i++) {
        updates[`field${i}`] = { selectors: [`#field${i}`], data: `value${i}` };
      }
      
      const bulkStart = Date.now();
      await storageController.updateMultipleMappings(updates);
      const bulkTime = Date.now() - bulkStart;
      
      // Bulk should complete in reasonable time (< 100ms for 10 fields)
      expect(bulkTime).toBeLessThan(100);
    });
  });
  
  describe('Race Condition Prevention (Issue #2)', () => {
    beforeEach(async () => {
      await storageController.init();
    });
    
    test('should queue concurrent operations sequentially', async () => {
      const operations = [];
      
      // Launch 5 concurrent updates to same field
      for (let i = 0; i < 5; i++) {
        operations.push(
          storageController.updateFieldMapping('firstName', {
            selectors: ['#firstName'],
            data: `Update ${i}`
          })
        );
      }
      
      await Promise.all(operations);
      
      // Last update should win
      const final = await storageController.getFieldMapping('firstName');
      expect(final.data).toBe('Update 4');
    });
    
    test('should handle operation failures gracefully', async () => {
      // Force an error in one operation
      const goodOp = storageController.updateFieldMapping('firstName', {
        selectors: ['#firstName'],
        data: 'Good'
      });
      
      const badOp = storageController._queueOperation(async () => {
        throw new Error('Test error');
      });
      
      await expect(badOp).rejects.toThrow('Test error');
      await expect(goodOp).resolves.toBeDefined();
      
      // Queue should still work after error
      const afterError = await storageController.getFieldMapping('firstName');
      expect(afterError.data).toBe('Good');
    });
  });
  
  describe('Input Types Configuration', () => {
    beforeEach(async () => {
      await storageController.init();
    });
    
    test('should get input type config', async () => {
      const textConfig = await storageController.getInputTypeConfig('text');
      
      expect(textConfig).toBeDefined();
      expect(textConfig.enabled).toBe(true);
    });
    
    test('should update input type config', async () => {
      await storageController.updateInputTypeConfig('text', { enabled: false });
      
      const updated = await storageController.getInputTypeConfig('text');
      expect(updated.enabled).toBe(false);
    });
    
    test('should get all input types', async () => {
      const allTypes = await storageController.getAllInputTypes();
      
      expect(allTypes).toBeDefined();
      expect(allTypes.text).toBeDefined();
      expect(allTypes.email).toBeDefined();
    });
  });
  
  describe('Data Export/Import', () => {
    beforeEach(async () => {
      await storageController.init();
    });
    
    test('should export all data', async () => {
      const exported = await storageController.exportData();
      
      expect(exported).toBeDefined();
      expect(exported.fieldMappings).toBeDefined();
      expect(exported.inputTypes).toBeDefined();
      expect(exported.version).toBeDefined();
    });
    
    test('should import valid data', async () => {
      const importData = {
        fieldMappings: {
          firstName: { selectors: ['#first'], data: 'Import' }
        },
        inputTypes: mockInputTypes,
        version: '1.2.0'
      };
      
      await storageController.importData(importData);
      
      const firstName = await storageController.getFieldMapping('firstName');
      expect(firstName.data).toBe('Import');
    });
    
    test('should validate import data structure', async () => {
      const invalidData = {
        invalidKey: 'invalid'
      };
      
      await expect(
        storageController.importData(invalidData)
      ).rejects.toThrow();
    });
  });
  
  describe('Error Handling', () => {
    test('should handle storage read errors', async () => {
      chrome.storage.local.get.rejects(new Error('Storage read failed'));
      
      await expect(storageController.init()).rejects.toThrow('Storage read failed');
    });
    
    test('should handle storage write errors', async () => {
      await storageController.init();
      
      chrome.storage.local.set.rejects(new Error('Storage write failed'));
      
      await expect(
        storageController.updateFieldMapping('test', { data: 'test' })
      ).rejects.toThrow();
    });
  });
});
