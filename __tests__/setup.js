/**
 * Jest Test Setup for Chrome Extension
 *
 * This file runs before all tests to set up the testing environment:
 * - Mocks Chrome APIs
 * - Provides global test utilities
 * - Configures DOM environment
 */

// Mock performance.now() if not available
if (typeof performance === 'undefined') {
  global.performance = {
    now: () => Date.now()
  };
}

// Load DOMPurify for XSS protection tests
const fs = require('fs');
const path = require('path');
const dompurifyPath = path.join(__dirname, '..', 'dompurify.min.js');
const dompurifyCode = fs.readFileSync(dompurifyPath, 'utf8');

// Execute DOMPurify in global scope
eval(dompurifyCode);

// Mock storage backend
const mockStorage = {
  local: new Map(),
  sync: new Map()
};

// Create our own Chrome API mock
const chrome = {
  runtime: {
    id: 'test-extension-id',
    getURL: (path) => `chrome-extension://test-id/${path}`
  },

  storage: {
    local: {
      get: function (keys, callback) {
        const result = {};

        // Handle null/undefined to return all storage
        if (keys === null || keys === undefined) {
          Object.assign(result, Object.fromEntries(mockStorage.local));
        } else {
          const keyArray = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys);

          keyArray.forEach((key) => {
            if (mockStorage.local.has(key)) {
              result[key] = mockStorage.local.get(key);
            }
          });
        }

        // Call callback asynchronously
        if (callback) {
          setTimeout(() => callback(result));
        }

        return Promise.resolve(result);
      },

      set: function (items, callback) {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.local.set(key, value);
        });

        if (callback) {
          setTimeout(() => callback());
        }

        return Promise.resolve();
      },

      remove: function (keys, callback) {
        const keyArray = Array.isArray(keys) ? keys : [keys];

        keyArray.forEach((key) => {
          mockStorage.local.delete(key);
        });

        if (callback) {
          setTimeout(() => callback());
        }

        return Promise.resolve();
      },

      clear: function (callback) {
        mockStorage.local.clear();

        if (callback) {
          setTimeout(() => callback());
        }

        return Promise.resolve();
      }
    },

    sync: {
      get: function (keys, callback) {
        const result = {};

        if (keys === null || keys === undefined) {
          Object.assign(result, Object.fromEntries(mockStorage.sync));
        } else {
          const keyArray = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys);

          keyArray.forEach((key) => {
            if (mockStorage.sync.has(key)) {
              result[key] = mockStorage.sync.get(key);
            }
          });
        }

        if (callback) {
          setTimeout(() => callback(result));
        }

        return Promise.resolve(result);
      },

      set: function (items, callback) {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.sync.set(key, value);
        });

        if (callback) {
          setTimeout(() => callback());
        }

        return Promise.resolve();
      }
    }
  }
};

// Make chrome API available globally in tests
global.chrome = chrome;

// Reset storage between tests
beforeEach(() => {
  mockStorage.local.clear();
  mockStorage.sync.clear();
});

// Global test utilities
global.testUtils = {
  /**
   * Create a mock DOM element
   */
  createMockElement: (tag, attrs = {}) => {
    const element = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      element.setAttribute(key, value);
    });
    return element;
  },

  /**
   * Create a mock form with fields
   */
  createMockForm: (fields = []) => {
    const form = document.createElement('form');
    fields.forEach((field) => {
      const input = document.createElement(field.type === 'select' ? 'select' : 'input');
      if (field.type !== 'select') {
        input.type = field.type || 'text';
      }
      input.name = field.name;
      input.id = field.id || field.name;
      if (field.value) {
        input.value = field.value;
      }
      form.appendChild(input);
    });
    return form;
  },

  /**
   * Wait for async operations
   */
  wait: (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms)),

  /**
   * Get mock storage data
   */
  getMockStorage: () => ({
    local: Object.fromEntries(mockStorage.local),
    sync: Object.fromEntries(mockStorage.sync)
  }),

  /**
   * Set mock storage data
   */
  setMockStorage: (data) => {
    if (data.local) {
      Object.entries(data.local).forEach(([key, value]) => {
        mockStorage.local.set(key, value);
      });
    }
    if (data.sync) {
      Object.entries(data.sync).forEach(([key, value]) => {
        mockStorage.sync.set(key, value);
      });
    }
  }
};

// Console spy setup (optional - helps catch unexpected console errors)
global.consoleError = console.error;
console.error = jest.fn((...args) => {
  // Still log to see the error, but also track it
  global.consoleError(...args);
});

// Clean up after all tests
afterAll(() => {
  mockStorage.local.clear();
  mockStorage.sync.clear();
});
