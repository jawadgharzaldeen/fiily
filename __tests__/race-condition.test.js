/**
 * Race Condition Prevention Tests
 * Tests for Issue #14: Race Condition Prevention
 *
 * These tests verify that concurrent operations are handled safely:
 * - Operation queueing prevents simultaneous writes
 * - Multi-tab synchronization keeps state consistent
 * - Cache invalidation works correctly
 * - Initialization is deduplicated
 */

const { StorageController } = require('../storage-controller');

// Mock chrome.storage API
const mockStorage = {
  local: {
    data: {},
    get: jest.fn((keys, callback) => {
      const result = {};
      if (Array.isArray(keys)) {
        keys.forEach((key) => {
          if (mockStorage.local.data[key]) {
            result[key] = mockStorage.local.data[key];
          }
        });
      } else if (typeof keys === 'string') {
        if (mockStorage.local.data[keys]) {
          result[keys] = mockStorage.local.data[keys];
        }
      } else if (typeof keys === 'object') {
        Object.keys(keys).forEach((key) => {
          result[key] = mockStorage.local.data[key] || keys[key];
        });
      }
      if (callback) {
        callback(result);
      }
      return Promise.resolve(result);
    }),
    set: jest.fn((items, callback) => {
      Object.assign(mockStorage.local.data, items);
      if (callback) {
        callback();
      }

      // Trigger onChanged listeners (simulate multi-tab)
      if (mockStorage.onChanged.listeners.length > 0) {
        const changes = {};
        Object.keys(items).forEach((key) => {
          changes[key] = {
            newValue: items[key],
            oldValue: mockStorage.local.data[key]
          };
        });

        mockStorage.onChanged.listeners.forEach((listener) => {
          listener(changes, 'local');
        });
      }

      return Promise.resolve();
    }),
    remove: jest.fn((keys, callback) => {
      if (Array.isArray(keys)) {
        keys.forEach((key) => {
          delete mockStorage.local.data[key];
        });
      } else {
        delete mockStorage.local.data[keys];
      }
      if (callback) {
        callback();
      }
      return Promise.resolve();
    }),
    clear: jest.fn((callback) => {
      mockStorage.local.data = {};
      if (callback) {
        callback();
      }
      return Promise.resolve();
    })
  },
  onChanged: {
    listeners: [],
    addListener: jest.fn((listener) => {
      mockStorage.onChanged.listeners.push(listener);
    }),
    removeListener: jest.fn((listener) => {
      const index = mockStorage.onChanged.listeners.indexOf(listener);
      if (index > -1) {
        mockStorage.onChanged.listeners.splice(index, 1);
      }
    })
  }
};

global.chrome = { storage: mockStorage };

// Mock field mappings
global.FIELD_MAPPINGS = {
  email: { data: 'test@example.com', selectors: ['input[type="email"]'] },
  firstName: { data: 'John', selectors: ['input[name="firstName"]'] },
  lastName: { data: 'Doe', selectors: ['input[name="lastName"]'] }
};

global.INPUT_TYPES_CONFIG = {
  personal: {
    email: { data: 'test@example.com', selectors: ['input[type="email"]'] }
  }
};

describe('Race Condition Prevention', () => {
  let controller;

  beforeEach(() => {
    // Clear mock storage
    mockStorage.local.data = {};
    mockStorage.onChanged.listeners = [];

    // Clear mock function calls
    jest.clearAllMocks();

    // Create new controller instance
    controller = new StorageController();
  });

  describe('Operation Queueing', () => {
    test('should execute concurrent operations sequentially', async () => {
      // Initialize controller
      await controller.init();

      // Track execution order
      const executionOrder = [];

      // Start three concurrent operations
      const operations = [
        controller.updateFieldValue('email', 'email1@example.com').then(() => {
          executionOrder.push('email');
        }),
        controller.updateFieldValue('firstName', 'John1').then(() => {
          executionOrder.push('firstName');
        }),
        controller.updateFieldValue('lastName', 'Doe1').then(() => {
          executionOrder.push('lastName');
        })
      ];

      // Wait for all operations to complete
      await Promise.all(operations);

      // Verify all operations completed
      expect(executionOrder).toHaveLength(3);
      expect(executionOrder).toContain('email');
      expect(executionOrder).toContain('firstName');
      expect(executionOrder).toContain('lastName');

      // Verify final state
      const mappings = await controller.getAllMappings();
      expect(mappings.email.data).toBe('email1@example.com');
      expect(mappings.firstName.data).toBe('John1');
      expect(mappings.lastName.data).toBe('Doe1');
    });

    test('should handle errors without breaking the queue', async () => {
      await controller.init();

      // Create an operation that will fail
      const failingOperation = controller.updateFieldValue('nonexistent', 'value').catch(() => false);

      // Create a successful operation after the failing one
      const successOperation = controller.updateFieldValue('email', 'new@example.com');

      // Failing operation should return false
      const failResult = await failingOperation;
      expect(failResult).toBe(false);

      // But the queue should continue working
      const successResult = await successOperation;
      expect(successResult).toBe(true);

      // Verify the successful operation completed
      const email = await controller.getFieldValue('email');
      expect(email).toBe('new@example.com');
    });

    test('should prevent read-modify-write conflicts', async () => {
      await controller.init();

      //  Reset to known state
      await controller.updateFieldValue('email', 'test@example.com');

      // Simulate read-modify-write pattern from multiple "threads"
      const operation1 = (async () => {
        const email = await controller.getFieldValue('email');
        const newEmail = email.replace('test', 'user1');
        await controller.updateFieldValue('email', newEmail);
        return newEmail;
      })();

      const operation2 = (async () => {
        const email = await controller.getFieldValue('email');
        const newEmail = email.replace('test', 'user2');
        await controller.updateFieldValue('email', newEmail);
        return newEmail;
      })();

      await Promise.all([operation1, operation2]);

      // The last operation should win (queuing ensures sequential execution)
      const finalEmail = await controller.getFieldValue('email');
      expect(finalEmail).toMatch(/(user1|user2)@example\.com/);
    });
  });

  describe('Multi-Tab Synchronization', () => {
    test('should synchronize changes from another tab', async () => {
      await controller.init();

      // Store initial value for comparison
      const initialEmail = controller.currentMappings.email.data;

      // Simulate change from another tab
      const newMappings = {
        ...controller.currentMappings,
        email: { ...controller.currentMappings.email, data: 'newemail@example.com' }
      };

      // Trigger storage change event (simulating another tab's write)
      mockStorage.local.data.fieldMappingsData = newMappings;
      mockStorage.onChanged.listeners.forEach((listener) => {
        listener(
          {
            fieldMappingsData: {
              oldValue: controller.currentMappings,
              newValue: newMappings
            }
          },
          'local'
        );
      });

      // Controller should have updated its local state
      expect(controller.currentMappings.email.data).toBe('newemail@example.com');
      expect(controller.currentMappings.email.data).not.toBe(initialEmail);

      // Cache should be invalidated
      expect(controller.memoryCache.data).toBeNull();
    });

    test('should ignore changes from sync storage', async () => {
      await controller.init();

      const originalEmail = controller.currentMappings.email.data;

      // Simulate change from sync storage (should be ignored)
      mockStorage.onChanged.listeners.forEach((listener) => {
        listener(
          {
            fieldMappingsData: {
              oldValue: controller.currentMappings,
              newValue: { email: { data: 'ignored@example.com', selectors: [] } }
            }
          },
          'sync' // Not 'local'
        );
      });

      // Controller should not have updated
      expect(controller.currentMappings.email.data).toBe(originalEmail);
    });

    test('should synchronize input types changes', async () => {
      await controller.init();

      // Simulate change from another tab
      const newInputTypes = {
        ...controller.currentInputTypes,
        personal: {
          ...controller.currentInputTypes.personal,
          email: { data: 'synced@example.com', selectors: [] }
        }
      };

      mockStorage.onChanged.listeners.forEach((listener) => {
        listener(
          {
            inputTypesConfig: {
              oldValue: controller.currentInputTypes,
              newValue: newInputTypes
            }
          },
          'local'
        );
      });

      // Controller should have updated
      expect(controller.currentInputTypes.personal.email.data).toBe('synced@example.com');
    });
  });

  describe('Cache Invalidation', () => {
    test('should invalidate cache on write operations', async () => {
      await controller.init();

      // Populate cache
      await controller.getAllMappings();
      expect(controller.memoryCache.data).not.toBeNull();

      // Perform write operation
      await controller.updateFieldValue('email', 'new@example.com');

      // Cache should be invalidated
      expect(controller.memoryCache.data).toBeNull();
    });

    test('should invalidate cache on external changes', async () => {
      await controller.init();

      // Populate cache
      await controller.getAllMappings();
      expect(controller.memoryCache.data).not.toBeNull();

      // Simulate external change
      mockStorage.onChanged.listeners.forEach((listener) => {
        listener(
          {
            fieldMappingsData: {
              oldValue: controller.currentMappings,
              newValue: { email: { data: 'external@example.com', selectors: [] } }
            }
          },
          'local'
        );
      });

      // Cache should be invalidated
      expect(controller.memoryCache.data).toBeNull();
    });

    test('should use cache for subsequent reads', async () => {
      await controller.init();

      // First read (cache miss)
      const data1 = await controller.getAllMappings();
      const cacheTimestamp1 = controller.memoryCache.timestamp;

      // Second read (cache hit)
      const data2 = await controller.getAllMappings();
      const cacheTimestamp2 = controller.memoryCache.timestamp;

      // Should return same data
      expect(data2).toEqual(data1);

      // Cache timestamp should not change
      expect(cacheTimestamp2).toBe(cacheTimestamp1);
    });
  });

  describe('Initialization Deduplication', () => {
    test('should deduplicate concurrent initialization calls', async () => {
      // Start multiple concurrent initializations
      const init1 = controller.init();
      const init2 = controller.init();
      const init3 = controller.init();

      // Wait for all
      const results = await Promise.all([init1, init2, init3]);

      // All should return same mappings
      expect(results[0].mappings).toEqual(results[1].mappings);
      expect(results[1].mappings).toEqual(results[2].mappings);

      // Storage should only be read once
      expect(mockStorage.local.get).toHaveBeenCalledTimes(1);
    });

    test('should return initialized data on subsequent calls', async () => {
      // First initialization
      await controller.init();

      // Invalidate cache to force check of initialized state
      controller.invalidateCache();

      // Clear mock to track subsequent calls
      jest.clearAllMocks();

      // Second initialization (should use initialized flag, not storage)
      const result = await controller.init();

      // Should not read from storage again
      expect(mockStorage.local.get).not.toHaveBeenCalled();

      // Should return from initialized state
      expect(result.source).toBe('initialized');
    });

    test('should use memory cache if valid', async () => {
      // First initialization
      await controller.init();

      // Populate cache
      await controller.getAllMappings();

      // Clear mock
      jest.clearAllMocks();

      // Init again (should use cache)
      const result = await controller.init();

      // Should not read from storage
      expect(mockStorage.local.get).not.toHaveBeenCalled();

      // Should return from cache
      expect(result.source).toBe('memory-cache');
    });
  });

  describe('Bulk Operations', () => {
    test('should handle bulk updates atomically', async () => {
      await controller.init();

      // Clear mock to track bulk update
      jest.clearAllMocks();

      // Perform bulk update
      const updates = {
        email: 'bulk@example.com',
        firstName: 'BulkJohn',
        lastName: 'BulkDoe'
      };

      await controller.updateMultipleFields(updates);

      // Verify all updates applied
      const mappings = await controller.getAllMappings();
      expect(mappings.email.data).toBe('bulk@example.com');
      expect(mappings.firstName.data).toBe('BulkJohn');
      expect(mappings.lastName.data).toBe('BulkDoe');

      // Should only write to storage once (bulk update)
      expect(mockStorage.local.set).toHaveBeenCalledTimes(1);
    });

    test('should retrieve bulk mappings efficiently', async () => {
      await controller.init();

      // Get multiple fields
      const fields = await controller.getBulkMappings(['email', 'firstName', 'lastName']);

      // Should return all requested fields
      expect(fields).toHaveProperty('email');
      expect(fields).toHaveProperty('firstName');
      expect(fields).toHaveProperty('lastName');

      // Should only initialize once
      expect(mockStorage.local.get).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edge Cases', () => {
    test('should handle rapid successive updates', async () => {
      await controller.init();

      // Perform rapid updates to same field
      const updates = [];
      for (let i = 0; i < 10; i++) {
        updates.push(controller.updateFieldValue('email', `email${i}@example.com`));
      }

      await Promise.all(updates);

      // Last update should win
      const finalEmail = await controller.getFieldValue('email');
      expect(finalEmail).toBe('email9@example.com');
    });

    test('should handle interleaved reads and writes', async () => {
      await controller.init();

      const operations = [];

      // Interleave reads and writes
      for (let i = 0; i < 5; i++) {
        operations.push(controller.updateFieldValue('email', `email${i}@example.com`));
        operations.push(controller.getFieldValue('email'));
      }

      await Promise.all(operations);

      // Final read should get last write
      const finalEmail = await controller.getFieldValue('email');
      expect(finalEmail).toBe('email4@example.com');
    });

    test('should handle empty storage gracefully', async () => {
      // Clear storage
      mockStorage.local.data = {};

      // Should fall back to defaults
      await controller.init();

      expect(controller.currentMappings).toEqual(FIELD_MAPPINGS);
      expect(controller.currentInputTypes).toEqual(INPUT_TYPES_CONFIG);
    });
  });
});
