/**
 * StorageController Basic Tests
 * 
 * Starting with core functionality to validate test setup
 */

// Import the StorageController class
const { StorageController } = require('../storage-controller.js');

describe('StorageController - Basic Tests', () => {
  let controller;
  
  const mockMappings = {
    firstName: {
      selectors: ['#firstName'],
      data: 'John'
    },
    email: {
      selectors: ['#email'],
      data: 'john@example.com'
    }
  };
  
  const mockInputTypes = {
    text: { enabled: true },
    email: { enabled: true }
  };
  
  beforeEach(() => {
    // Set up global mocks
    global.FIELD_MAPPINGS = mockMappings;
    global.INPUT_TYPES_CONFIG = mockInputTypes;
    
    // Create fresh instance
    controller = new StorageController();
  });
  
  afterEach(() => {
    delete global.FIELD_MAPPINGS;
    delete global.INPUT_TYPES_CONFIG;
  });
  
  describe('Constructor', () => {
    test('should create instance with default properties', () => {
      expect(controller).toBeDefined();
      expect(controller.storageKey).toBe('fieldMappingsData');
      expect(controller.inputTypesKey).toBe('inputTypesConfig');
      expect(controller.currentMappings).toBeNull();
      expect(controller.currentInputTypes).toBeNull();
    });
    
    test('should initialize memory cache', () => {
      expect(controller.memoryCache).toBeDefined();
      expect(controller.memoryCache.enabled).toBe(true);
      expect(controller.memoryCache.ttl).toBe(5 * 60 * 1000); // 5 minutes
    });
    
    test('should load default mappings from global', () => {
      expect(controller.defaultMappings).toEqual(mockMappings);
      expect(controller.defaultInputTypes).toEqual(mockInputTypes);
    });
  });
  
  describe('Cache Operations', () => {
    test('should validate cache correctly', () => {
      // Empty cache should be invalid
      expect(controller._isCacheValid()).toBe(false);
      
      // Set cache
      controller._updateCache(mockMappings, mockInputTypes);
      
      // Fresh cache should be valid
      expect(controller._isCacheValid()).toBe(true);
    });
    
    test('should detect expired cache', () => {
      controller._updateCache(mockMappings, mockInputTypes);
      
      // Manually expire cache (set timestamp to 6 minutes ago)
      controller.memoryCache.timestamp = Date.now() - (6 * 60 * 1000);
      
      expect(controller._isCacheValid()).toBe(false);
    });
    
    test('should invalidate cache manually', () => {
      controller._updateCache(mockMappings, mockInputTypes);
      expect(controller._isCacheValid()).toBe(true);
      
      controller.invalidateCache();
      
      expect(controller.memoryCache.data).toBeNull();
      expect(controller.memoryCache.timestamp).toBeNull();
      expect(controller._isCacheValid()).toBe(false);
    });
  });
  
  describe('Initialization', () => {
    test('should initialize with defaults when storage is empty', async () => {
      await controller.init();
      
      expect(controller.currentMappings).toBeDefined();
      expect(controller.currentMappings.firstName).toBeDefined();
      expect(controller.currentMappings.firstName.data).toBe('John');
    }, 10000);
    
    test('should load from storage when data exists', async () => {
      const storedData = {
        firstName: { selectors: ['#first'], data: 'Jane' },
        email: { selectors: ['#mail'], data: 'jane@test.com' }
      };
      
      testUtils.setMockStorage({
        local: { fieldMappingsData: storedData }
      });
      
      await controller.init();
      
      expect(controller.currentMappings.firstName.data).toBe('Jane');
      expect(controller.currentMappings.email.data).toBe('jane@test.com');
    }, 10000);
    
    test('should cache data after initialization', async () => {
      await controller.init();
      
      expect(controller.memoryCache.data).toBeDefined();
      expect(controller.memoryCache.data.mappings).toBeDefined();
      expect(controller._isCacheValid()).toBe(true);
    }, 10000);
  });
  
  describe('Field Operations', () => {
    beforeEach(async () => {
      await controller.init();
    }, 10000);
    
    test('should get existing field', async () => {
      const field = await controller.getField('firstName');
      
      expect(field).toBeDefined();
      expect(field.data).toBe('John');
      expect(field.selectors).toContain('#firstName');
    });
    
    test('should return null for non-existent field', async () => {
      const field = await controller.getField('nonExistent');
      
      expect(field).toBeNull();
    });
    
    test('should get field value directly', async () => {
      const value = await controller.getFieldValue('email');
      
      expect(value).toBe('john@example.com');
    });
    
    test('should update field value', async () => {
      const success = await controller.updateFieldValue('firstName', 'Jane');
      
      expect(success).toBe(true);
      
      const updated = await controller.getFieldValue('firstName');
      expect(updated).toBe('Jane');
    }, 10000);
  });
  
  describe('Queue Operations', () => {
    beforeEach(async () => {
      await controller.init();
    }, 10000);
    
    test('should queue operations sequentially', async () => {
      const results = [];
      
      const op1 = controller._queueOperation(async () => {
        results.push(1);
        await testUtils.wait(10);
        return 'op1';
      });
      
      const op2 = controller._queueOperation(async () => {
        results.push(2);
        return 'op2';
      });
      
      const op3 = controller._queueOperation(async () => {
        results.push(3);
        return 'op3';
      });
      
      await Promise.all([op1, op2, op3]);
      
      // Should execute in order despite different timing
      expect(results).toEqual([1, 2, 3]);
    });
    
    test('should handle operation errors gracefully', async () => {
      await controller.init();
      
      const goodOp = controller._queueOperation(async () => 'success');
      
      const badOp = controller._queueOperation(async () => {
        throw new Error('Test error');
      });
      
      const afterError = controller._queueOperation(async () => 'recovered');
      
      await expect(goodOp).resolves.toBe('success');
      await expect(badOp).rejects.toThrow('Test error');
      await expect(afterError).resolves.toBe('recovered');
    });
  });
});
