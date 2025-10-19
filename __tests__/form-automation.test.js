/**
 * Tests for FormAutomation module
 * Validates orchestration of form detection, filling, and special actions
 */

// Mock the dependencies BEFORE importing FormAutomation
global.FormDetector = jest.fn().mockImplementation(function() {
  this.getFormStats = jest.fn();
  this.findAllDropdowns = jest.fn();
  this.findAllCheckboxes = jest.fn();
  this.findAllRadioGroups = jest.fn();
  this.findAllClearableFields = jest.fn();
  this.findFirstField = jest.fn();
  this.findSubmitButton = jest.fn();
});

global.FieldFiller = jest.fn().mockImplementation(function() {
  this.fillInput = jest.fn();
  this.fillTextarea = jest.fn();
  this.selectOption = jest.fn();
  this.fillCheckbox = jest.fn();
  this.fillDate = jest.fn();
  this.fillRange = jest.fn();
  this.fillColor = jest.fn();
  this.handleFileInput = jest.fn();
  this.triggerEvents = jest.fn();
  this.clearField = jest.fn();
});

global.StorageManager = jest.fn().mockImplementation(function() {
  this.initialize = jest.fn().mockResolvedValue(true);
  this.isInitialized = jest.fn().mockReturnValue(true);
  this.getFieldMappings = jest.fn().mockReturnValue({});
  this.getInputTypesConfig = jest.fn().mockReturnValue({});
});

// Now import FormAutomation
const { FormAutomation } = require('../modules/FormAutomation');

describe('FormAutomation', () => {
  let formAutomation;
  let mockErrorHandler;
  let mockStorageController;

  beforeEach(() => {
    // Mock error handler
    mockErrorHandler = {
      handle: jest.fn(),
      boundary: jest.fn((fn) => fn())
    };

    // Mock storage controller
    mockStorageController = {
      getAllMappings: jest.fn().mockResolvedValue({})
    };

    // Clear all mocks
    jest.clearAllMocks();
  });

  describe('Constructor', () => {
    test('should create instance with dependencies', () => {
      formAutomation = new FormAutomation({
        errorHandler: mockErrorHandler,
        storageController: mockStorageController
      });

      expect(formAutomation).toBeInstanceOf(FormAutomation);
      expect(formAutomation.errorHandler).toBe(mockErrorHandler);
      expect(formAutomation.storageController).toBe(mockStorageController);
      expect(formAutomation.detector).toBeDefined();
      expect(formAutomation.filler).toBeDefined();
      expect(formAutomation.storage).toBeDefined();
    });

    test('should create instance without dependencies', () => {
      formAutomation = new FormAutomation();

      expect(formAutomation).toBeInstanceOf(FormAutomation);
      expect(formAutomation.errorHandler).toBeNull();
      expect(formAutomation.detector).toBeDefined();
      expect(formAutomation.filler).toBeDefined();
      expect(formAutomation.storage).toBeDefined();
    });

    test('should initialize state properties', () => {
      formAutomation = new FormAutomation();

      expect(formAutomation.isRunning).toBe(false);
      expect(formAutomation.currentField).toBeNull();
    });
  });

  describe('initialize()', () => {
    test('should initialize storage manager', async () => {
      formAutomation = new FormAutomation({
        errorHandler: mockErrorHandler
      });
      
      // Mock the storage initialization to return false first
      formAutomation.storage.isInitialized.mockReturnValueOnce(false);

      const result = await formAutomation.initialize();

      expect(result).toBe(true);
      // The initialize method calls storage.initialize internally
      expect(formAutomation.storage.initialize).toHaveBeenCalled();
    });

    test('should skip re-initialization if already initialized', async () => {
      formAutomation = new FormAutomation();
      formAutomation.storage.isInitialized.mockReturnValue(true);

      const result = await formAutomation.initialize();

      expect(result).toBe(true);
      expect(formAutomation.storage.initialize).not.toHaveBeenCalled();
    });

    test('should use error boundary when error handler available', async () => {
      // Create mock that tracks boundary calls
      const boundaryMock = jest.fn((fn) => fn());
      mockErrorHandler.boundary = boundaryMock;

      formAutomation = new FormAutomation({
        errorHandler: mockErrorHandler
      });
      
      formAutomation.storage.isInitialized.mockReturnValueOnce(false);

      await formAutomation.initialize();

      expect(boundaryMock).toHaveBeenCalled();
    });

    test('should handle initialization errors', async () => {
      formAutomation = new FormAutomation();
      formAutomation.storage.isInitialized.mockReturnValue(false);
      formAutomation.storage.initialize.mockRejectedValue(
        new Error('Init failed')
      );

      // Without error handler, it should throw
      await expect(formAutomation.initialize()).rejects.toThrow('Init failed');
    });
  });

  describe('detectAndFillForm()', () => {
    beforeEach(() => {
      formAutomation = new FormAutomation();
      formAutomation.storage.getFieldMappings.mockReturnValue({
        firstName: {
          selectors: ['[name="firstName"]'],
          data: 'John'
        },
        email: {
          selectors: ['[name="email"]'],
          data: 'test@example.com'
        }
      });

      // Reset document mock
      if (!global.document) {
        global.document = {};
      }
      global.document.querySelector = jest.fn().mockReturnValue({
        type: 'text',
        value: ''
      });
    });

    test('should prevent concurrent fills', async () => {
      formAutomation.isRunning = true;

      const result = await formAutomation.detectAndFillForm();

      expect(result).toEqual({
        success: false,
        message: 'Form filling already in progress'
      });
    });

    test('should initialize if not already initialized', async () => {
      formAutomation.storage.isInitialized.mockReturnValue(false);
      formAutomation.filler.fillInput.mockResolvedValue(true);

      await formAutomation.detectAndFillForm();

      expect(formAutomation.storage.initialize).toHaveBeenCalled();
    });

    test('should return success when fields are filled', async () => {
      formAutomation.filler.fillInput.mockResolvedValue(true);

      const result = await formAutomation.detectAndFillForm();

      expect(result.success).toBe(true);
      expect(result.filledFields).toBeGreaterThan(0);
      expect(result.message).toContain('Successfully filled');
    });

    test('should return failure when no fields filled', async () => {
      formAutomation.filler.fillInput.mockResolvedValue(false);
      formAutomation.filler.fillTextarea.mockResolvedValue(false);
      formAutomation.filler.selectOption.mockResolvedValue(false);
      global.document.querySelector = jest.fn().mockReturnValue(null);

      const result = await formAutomation.detectAndFillForm();

      expect(result.success).toBe(false);
      expect(result.message).toBe('No matching fields found to fill');
    });

    test('should reset isRunning flag after completion', async () => {
      formAutomation.filler.fillInput.mockResolvedValue(true);

      await formAutomation.detectAndFillForm();

      expect(formAutomation.isRunning).toBe(false);
    });

    test('should handle fill errors gracefully', async () => {
      formAutomation.filler.fillInput.mockRejectedValue(
        new Error('Fill error')
      );
      formAutomation.errorHandler = mockErrorHandler;

      const result = await formAutomation.detectAndFillForm();

      expect(result.success).toBe(false);
      expect(mockErrorHandler.handle).toHaveBeenCalled();
      expect(formAutomation.isRunning).toBe(false);
    });
  });

  describe('getFormStats()', () => {
    test('should initialize before getting stats', async () => {
      formAutomation = new FormAutomation();
      formAutomation.storage.isInitialized.mockReturnValue(false);
      formAutomation.detector.getFormStats.mockResolvedValue({
        totalFields: 5
      });

      await formAutomation.getFormStats();

      expect(formAutomation.storage.initialize).toHaveBeenCalled();
    });

    test('should return stats from detector', async () => {
      formAutomation = new FormAutomation();
      const mockStats = { totalFields: 10, filledFields: 5 };
      formAutomation.detector.getFormStats.mockResolvedValue(mockStats);

      const result = await formAutomation.getFormStats();

      expect(result).toEqual(mockStats);
      expect(formAutomation.detector.getFormStats).toHaveBeenCalled();
    });
  });

  describe('autoSelectAllDropdowns()', () => {
    test('should select first non-default option in dropdowns', async () => {
      formAutomation = new FormAutomation();

      const mockDropdown = {
        options: [
          { value: '', text: 'Select...' },
          { value: '1', text: 'Option 1' },
          { value: '2', text: 'Option 2' }
        ],
        selectedIndex: 0
      };

      formAutomation.detector.findAllDropdowns.mockReturnValue([
        mockDropdown
      ]);

      const result = await formAutomation.autoSelectAllDropdowns();

      expect(result.success).toBe(true);
      expect(result.selectedCount).toBe(1);
      expect(mockDropdown.selectedIndex).toBe(1);
      expect(formAutomation.filler.triggerEvents).toHaveBeenCalledWith(
        mockDropdown
      );
    });

    test('should skip dropdowns with only one option', async () => {
      formAutomation = new FormAutomation();

      const mockDropdown = {
        options: [{ value: '', text: 'Select...' }],
        selectedIndex: 0
      };

      formAutomation.detector.findAllDropdowns.mockReturnValue([
        mockDropdown
      ]);

      const result = await formAutomation.autoSelectAllDropdowns();

      expect(result.success).toBe(true);
      expect(result.selectedCount).toBe(0);
    });

    test('should handle errors in auto-select', async () => {
      formAutomation = new FormAutomation();
      formAutomation.detector.findAllDropdowns.mockImplementation(() => {
        throw new Error('Find error');
      });

      const result = await formAutomation.autoSelectAllDropdowns();

      expect(result.success).toBe(false);
      expect(result.message).toBe('Find error');
    });
  });

  describe('autoCheckAllBoxes()', () => {
    test('should check unchecked checkboxes', async () => {
      formAutomation = new FormAutomation();

      const mockCheckbox1 = { checked: false };
      const mockCheckbox2 = { checked: true };
      const mockCheckbox3 = { checked: false };

      formAutomation.detector.findAllCheckboxes.mockReturnValue([
        mockCheckbox1,
        mockCheckbox2,
        mockCheckbox3
      ]);

      const result = await formAutomation.autoCheckAllBoxes();

      expect(result.success).toBe(true);
      expect(result.checkedCount).toBe(2); // Only unchecked ones
      expect(mockCheckbox1.checked).toBe(true);
      expect(mockCheckbox3.checked).toBe(true);
      expect(formAutomation.filler.triggerEvents).toHaveBeenCalledTimes(2);
    });

    test('should handle errors in auto-check', async () => {
      formAutomation = new FormAutomation();
      formAutomation.detector.findAllCheckboxes.mockImplementation(() => {
        throw new Error('Find error');
      });

      const result = await formAutomation.autoCheckAllBoxes();

      expect(result.success).toBe(false);
    });
  });

  describe('autoClickRadioButtons()', () => {
    test('should click first radio in each unchecked group', async () => {
      formAutomation = new FormAutomation();

      const mockRadio1 = { checked: false };
      const mockRadio2 = { checked: false };
      const mockRadio3 = { checked: true };

      const radioGroups = new Map([
        ['gender', [mockRadio1, mockRadio2]],
        ['color', [mockRadio3]]
      ]);

      formAutomation.detector.findAllRadioGroups.mockReturnValue(
        radioGroups
      );

      const result = await formAutomation.autoClickRadioButtons();

      expect(result.success).toBe(true);
      expect(result.clickedCount).toBe(1); // Only gender group
      expect(mockRadio1.checked).toBe(true);
      expect(formAutomation.filler.triggerEvents).toHaveBeenCalledWith(
        mockRadio1
      );
    });
  });

  describe('clearAllFields()', () => {
    test('should clear all clearable fields', async () => {
      formAutomation = new FormAutomation();

      const mockFields = [
        { value: 'test1' },
        { value: 'test2' },
        { value: 'test3' }
      ];

      formAutomation.detector.findAllClearableFields.mockReturnValue(
        mockFields
      );
      formAutomation.filler.clearField.mockReturnValue(true);

      const result = await formAutomation.clearAllFields();

      expect(result.success).toBe(true);
      expect(result.clearedCount).toBe(3);
      expect(formAutomation.filler.clearField).toHaveBeenCalledTimes(3);
    });

    test('should handle errors in clear', async () => {
      formAutomation = new FormAutomation();
      formAutomation.detector.findAllClearableFields.mockImplementation(
        () => {
          throw new Error('Find error');
        }
      );

      const result = await formAutomation.clearAllFields();

      expect(result.success).toBe(false);
    });
  });

  describe('focusFirstField()', () => {
    test('should focus and scroll to first field', async () => {
      formAutomation = new FormAutomation();

      const mockField = {
        focus: jest.fn(),
        scrollIntoView: jest.fn()
      };

      formAutomation.detector.findFirstField.mockReturnValue(mockField);

      const result = await formAutomation.focusFirstField();

      expect(result.success).toBe(true);
      expect(mockField.focus).toHaveBeenCalled();
      expect(mockField.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center'
      });
    });

    test('should return failure when no field found', async () => {
      formAutomation = new FormAutomation();
      formAutomation.detector.findFirstField.mockReturnValue(null);

      const result = await formAutomation.focusFirstField();

      expect(result.success).toBe(false);
      expect(result.message).toBe('No focusable field found');
    });
  });

  describe('clickSubmitButton()', () => {
    test('should click submit button', async () => {
      formAutomation = new FormAutomation();

      const mockButton = {
        click: jest.fn()
      };

      formAutomation.detector.findSubmitButton.mockReturnValue(mockButton);

      const result = await formAutomation.clickSubmitButton();

      expect(result.success).toBe(true);
      expect(mockButton.click).toHaveBeenCalled();
    });

    test('should return failure when no submit button found', async () => {
      formAutomation = new FormAutomation();
      formAutomation.detector.findSubmitButton.mockReturnValue(null);

      const result = await formAutomation.clickSubmitButton();

      expect(result.success).toBe(false);
      expect(result.message).toBe('No submit button found');
    });
  });
});
