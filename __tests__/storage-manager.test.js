/**
 * Tests for StorageManager module
 * Validates storage abstraction, configuration loading, and fallback logic
 */

const { StorageManager } = require('../modules/StorageManager');

describe('StorageManager', () => {
  let storageManager;
  let mockStorageController;
  let mockConfigLoader;
  let mockErrorHandler;

  beforeEach(() => {
    // Mock storage controller
    mockStorageController = {
      getAllMappings: jest.fn().mockResolvedValue({
        firstName: { selectors: ['[name="firstName"]'], data: 'John' },
        lastName: { selectors: ['[name="lastName"]'], data: 'Doe' }
      }),
      getAllInputTypes: jest.fn().mockResolvedValue({
        text: { type: 'text', validation: /.*/ },
        email: { type: 'email', validation: /^.+@.+\..+$/ }
      })
    };

    // Mock config loader
    mockConfigLoader = {
      loadConfigs: jest.fn().mockResolvedValue({
        fieldMappings: {
          email: { selectors: ['[name="email"]'], data: 'test@example.com' }
        },
        inputTypesConfig: {
          password: { type: 'password', minLength: 8 }
        }
      })
    };

    // Mock error handler
    mockErrorHandler = {
      handle: jest.fn()
    };
  });

  describe('Constructor', () => {
    test('should create instance with dependencies', () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader,
        errorHandler: mockErrorHandler
      });

      expect(storageManager).toBeInstanceOf(StorageManager);
      expect(storageManager.storageController).toBe(mockStorageController);
      expect(storageManager.configLoader).toBe(mockConfigLoader);
      expect(storageManager.errorHandler).toBe(mockErrorHandler);
      expect(storageManager.initialized).toBe(false);
    });

    test('should create instance without dependencies', () => {
      storageManager = new StorageManager();

      expect(storageManager).toBeInstanceOf(StorageManager);
      expect(storageManager.storageController).toBeNull();
      expect(storageManager.configLoader).toBeNull();
      expect(storageManager.errorHandler).toBeNull();
    });

    test('should initialize empty configurations', () => {
      storageManager = new StorageManager();

      expect(storageManager.fieldMappings).toEqual({});
      expect(storageManager.inputTypesConfig).toEqual({});
    });
  });

  describe('initialize()', () => {
    test('should initialize successfully with all dependencies', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader,
        errorHandler: mockErrorHandler
      });

      const result = await storageManager.initialize();

      expect(result).toBe(true);
      expect(storageManager.initialized).toBe(true);
      expect(mockConfigLoader.loadConfigs).toHaveBeenCalled();
      expect(mockStorageController.getAllMappings).toHaveBeenCalled();
      expect(mockStorageController.getAllInputTypes).toHaveBeenCalled();
    });

    test('should skip re-initialization if already initialized', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();
      mockConfigLoader.loadConfigs.mockClear();

      const result = await storageManager.initialize();

      expect(result).toBe(true);
      expect(mockConfigLoader.loadConfigs).not.toHaveBeenCalled();
    });

    test('should use storage data over JSON configs when available', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();

      // Storage data should take precedence
      expect(storageManager.fieldMappings.firstName).toBeDefined();
      expect(storageManager.fieldMappings.firstName.data).toBe('John');
    });

    test('should fallback to JSON configs when storage is empty', async () => {
      mockStorageController.getAllMappings.mockResolvedValue({});
      mockStorageController.getAllInputTypes.mockResolvedValue({});

      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();

      expect(storageManager.fieldMappings.email).toBeDefined();
      expect(storageManager.inputTypesConfig.password).toBeDefined();
    });

    test('should handle initialization errors with error handler', async () => {
      mockConfigLoader.loadConfigs.mockRejectedValue(new Error('Load failed'));

      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader,
        errorHandler: mockErrorHandler
      });

      await expect(storageManager.initialize()).rejects.toThrow('Load failed');
      expect(mockErrorHandler.handle).toHaveBeenCalled();
      expect(storageManager.initialized).toBe(false);
    });

    test('should throw error when no configurations available', async () => {
      storageManager = new StorageManager(); // No dependencies

      await expect(storageManager.initialize()).rejects.toThrow(
        'No field mappings available - critical initialization failure'
      );
    });
  });

  describe('getFieldMappings()', () => {
    test('should return all field mappings', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();
      const mappings = storageManager.getFieldMappings();

      expect(mappings).toBeDefined();
      expect(typeof mappings).toBe('object');
      expect(Object.keys(mappings).length).toBeGreaterThan(0);
    });

    test('should return empty object before initialization', () => {
      storageManager = new StorageManager();
      const mappings = storageManager.getFieldMappings();

      expect(mappings).toEqual({});
    });
  });

  describe('getInputTypesConfig()', () => {
    test('should return input types configuration', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();
      const config = storageManager.getInputTypesConfig();

      expect(config).toBeDefined();
      expect(typeof config).toBe('object');
    });

    test('should return empty object before initialization', () => {
      storageManager = new StorageManager();
      const config = storageManager.getInputTypesConfig();

      expect(config).toEqual({});
    });
  });

  describe('getMapping()', () => {
    test('should return specific field mapping', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();
      const mapping = storageManager.getMapping('firstName');

      expect(mapping).toBeDefined();
      expect(mapping.data).toBe('John');
      expect(Array.isArray(mapping.selectors)).toBe(true);
    });

    test('should return null for non-existent mapping', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();
      const mapping = storageManager.getMapping('nonExistent');

      expect(mapping).toBeNull();
    });
  });

  describe('isInitialized()', () => {
    test('should return false before initialization', () => {
      storageManager = new StorageManager({
        storageController: mockStorageController
      });

      expect(storageManager.isInitialized()).toBe(false);
    });

    test('should return true after initialization', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();

      expect(storageManager.isInitialized()).toBe(true);
    });
  });

  describe('reload()', () => {
    test('should reset and re-initialize', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();
      expect(storageManager.initialized).toBe(true);

      mockConfigLoader.loadConfigs.mockClear();
      await storageManager.reload();

      expect(mockConfigLoader.loadConfigs).toHaveBeenCalled();
      expect(storageManager.initialized).toBe(true);
    });

    test('should clear existing configurations before reload', async () => {
      storageManager = new StorageManager({
        storageController: mockStorageController,
        configLoader: mockConfigLoader
      });

      await storageManager.initialize();
      const oldMappings = storageManager.fieldMappings;

      // Change mock data
      mockStorageController.getAllMappings.mockResolvedValue({
        newField: { selectors: ['[name="new"]'], data: 'New' }
      });

      await storageManager.reload();

      expect(storageManager.fieldMappings).not.toBe(oldMappings);
      expect(storageManager.fieldMappings.newField).toBeDefined();
    });
  });
});
