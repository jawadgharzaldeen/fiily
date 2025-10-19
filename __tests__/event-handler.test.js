/**
 * Tests for EventHandler module
 * Validates message routing, validation, and action handling
 */

const { EventHandler } = require('../modules/EventHandler');

describe('EventHandler', () => {
  let eventHandler;
  let mockFormAutomation;
  let mockMessageValidator;
  let mockErrorHandler;

  beforeEach(() => {
    // Mock FormAutomation
    mockFormAutomation = {
      detectAndFillForm: jest.fn().mockResolvedValue({
        success: true,
        message: 'Form filled',
        filledFields: 5
      }),
      getFormStats: jest.fn().mockResolvedValue({
        totalFields: 10,
        filledFields: 5
      }),
      autoSelectAllDropdowns: jest.fn().mockResolvedValue({
        success: true,
        selectedCount: 3
      }),
      autoCheckAllBoxes: jest.fn().mockResolvedValue({
        success: true,
        checkedCount: 2
      }),
      autoClickRadioButtons: jest.fn().mockResolvedValue({
        success: true,
        clickedCount: 1
      }),
      clearAllFields: jest.fn().mockResolvedValue({
        success: true,
        clearedCount: 8
      }),
      focusFirstField: jest.fn().mockResolvedValue({
        success: true
      }),
      clickSubmitButton: jest.fn().mockResolvedValue({
        success: true
      })
    };

    // Mock MessageValidator
    mockMessageValidator = {
      validate: jest.fn().mockResolvedValue({ valid: true })
    };

    // Mock ErrorHandler
    mockErrorHandler = {
      handle: jest.fn()
    };

    // Mock chrome.runtime
    global.chrome = {
      runtime: {
        id: 'test-extension-id',
        onMessage: {
          addListener: jest.fn()
        }
      }
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Constructor', () => {
    test('should create instance with dependencies', () => {
      eventHandler = new EventHandler({
        formAutomation: mockFormAutomation,
        messageValidator: mockMessageValidator,
        errorHandler: mockErrorHandler
      });

      expect(eventHandler).toBeInstanceOf(EventHandler);
      expect(eventHandler.formAutomation).toBe(mockFormAutomation);
      expect(eventHandler.messageValidator).toBe(mockMessageValidator);
      expect(eventHandler.errorHandler).toBe(mockErrorHandler);
    });

    test('should create instance without dependencies', () => {
      eventHandler = new EventHandler();

      expect(eventHandler).toBeInstanceOf(EventHandler);
      expect(eventHandler.formAutomation).toBeNull();
      expect(eventHandler.messageValidator).toBeNull();
      expect(eventHandler.errorHandler).toBeNull();
    });
  });

  describe('setupMessageListener()', () => {
    test('should register message listener', () => {
      eventHandler = new EventHandler({
        formAutomation: mockFormAutomation
      });

      eventHandler.setupMessageListener();

      expect(chrome.runtime.onMessage.addListener).toHaveBeenCalled();
      expect(chrome.runtime.onMessage.addListener).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });
  });

  describe('Message Routing', () => {
    let messageListener;
    let sendResponse;

    beforeEach(() => {
      eventHandler = new EventHandler({
        formAutomation: mockFormAutomation,
        messageValidator: mockMessageValidator,
        errorHandler: mockErrorHandler
      });

      eventHandler.setupMessageListener();
      messageListener = chrome.runtime.onMessage.addListener.mock.calls[0][0];
      sendResponse = jest.fn();
    });

    test('should route fillForm action', async () => {
      const request = { action: 'fillForm' };
      const sender = { id: 'test-extension-id' };

      const keepAlive = messageListener(request, sender, sendResponse);

      expect(keepAlive).toBe(true); // Should return true to keep channel open

      // Wait for async handler
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockMessageValidator.validate).toHaveBeenCalledWith(request, sender);
      expect(mockFormAutomation.detectAndFillForm).toHaveBeenCalled();
      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        message: 'Form filled',
        filledFields: 5
      });
    });

    test('should route getFormStats action', async () => {
      const request = { action: 'getFormStats' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFormAutomation.getFormStats).toHaveBeenCalled();
      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        stats: { totalFields: 10, filledFields: 5 }
      });
    });

    test('should route autoSelectDropdowns action', async () => {
      const request = { action: 'autoSelectDropdowns' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFormAutomation.autoSelectAllDropdowns).toHaveBeenCalled();
      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        selectedCount: 3
      });
    });

    test('should route autoCheckBoxes action', async () => {
      const request = { action: 'autoCheckBoxes' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFormAutomation.autoCheckAllBoxes).toHaveBeenCalled();
    });

    test('should route autoClickRadios action', async () => {
      const request = { action: 'autoClickRadios' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFormAutomation.autoClickRadioButtons).toHaveBeenCalled();
    });

    test('should route clearForm action', async () => {
      const request = { action: 'clearForm' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFormAutomation.clearAllFields).toHaveBeenCalled();
    });

    test('should route focusFirstField action', async () => {
      const request = { action: 'focusFirstField' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFormAutomation.focusFirstField).toHaveBeenCalled();
    });

    test('should route clickSubmit action', async () => {
      const request = { action: 'clickSubmit' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFormAutomation.clickSubmitButton).toHaveBeenCalled();
    });

    test('should handle updateConfig action', async () => {
      const request = { action: 'updateConfig' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(sendResponse).toHaveBeenCalledWith({
        success: true,
        message: 'Using universal field mappings'
      });
    });

    test('should reject unknown action', async () => {
      const request = { action: 'unknownAction' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(sendResponse).toHaveBeenCalledWith({
        success: false,
        message: 'Unknown action: unknownAction'
      });
    });
  });

  describe('Message Validation', () => {
    let messageListener;
    let sendResponse;

    beforeEach(() => {
      eventHandler = new EventHandler({
        formAutomation: mockFormAutomation,
        messageValidator: mockMessageValidator,
        errorHandler: mockErrorHandler
      });

      eventHandler.setupMessageListener();
      messageListener = chrome.runtime.onMessage.addListener.mock.calls[0][0];
      sendResponse = jest.fn();
    });

    test('should reject messages from invalid sender', async () => {
      const request = { action: 'fillForm' };
      const sender = { id: 'malicious-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(sendResponse).toHaveBeenCalledWith({
        success: false,
        message: 'Invalid sender',
        code: 'INVALID_SENDER'
      });
      expect(mockFormAutomation.detectAndFillForm).not.toHaveBeenCalled();
    });

    test('should reject messages that fail validator check', async () => {
      mockMessageValidator.validate.mockResolvedValue({
        valid: false,
        error: 'Rate limit exceeded',
        code: 'RATE_LIMIT'
      });

      const request = { action: 'fillForm' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(sendResponse).toHaveBeenCalledWith({
        success: false,
        message: 'Rate limit exceeded',
        code: 'RATE_LIMIT'
      });
      expect(mockFormAutomation.detectAndFillForm).not.toHaveBeenCalled();
    });

    test('should work without message validator', async () => {
      eventHandler = new EventHandler({
        formAutomation: mockFormAutomation,
        messageValidator: null // No validator
      });

      eventHandler.setupMessageListener();
      messageListener = chrome.runtime.onMessage.addListener.mock.calls[0][0];

      const request = { action: 'fillForm' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      // Should still validate sender.id
      expect(mockFormAutomation.detectAndFillForm).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    let messageListener;
    let sendResponse;

    beforeEach(() => {
      eventHandler = new EventHandler({
        formAutomation: mockFormAutomation,
        messageValidator: mockMessageValidator,
        errorHandler: mockErrorHandler
      });

      eventHandler.setupMessageListener();
      messageListener = chrome.runtime.onMessage.addListener.mock.calls[0][0];
      sendResponse = jest.fn();
    });

    test('should handle errors in fillForm', async () => {
      mockFormAutomation.detectAndFillForm.mockRejectedValue(
        new Error('Fill error')
      );

      const request = { action: 'fillForm' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockErrorHandler.handle).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          operation: 'fillForm',
          severity: 'high'
        })
      );
      expect(sendResponse).toHaveBeenCalledWith({
        success: false,
        message: 'Fill error'
      });
    });

    test('should handle errors in getFormStats', async () => {
      mockFormAutomation.getFormStats.mockRejectedValue(
        new Error('Stats error')
      );

      const request = { action: 'getFormStats' };
      const sender = { id: 'test-extension-id' };

      messageListener(request, sender, sendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockErrorHandler.handle).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          operation: 'getFormStats',
          severity: 'low'
        })
      );
    });

    test('should respond when formAutomation not initialized', async () => {
      // Create fresh validator for this test
      const freshValidator = {
        validate: jest.fn().mockResolvedValue({ valid: true })
      };

      eventHandler = new EventHandler({
        formAutomation: null, // Explicitly null
        messageValidator: freshValidator
      });

      eventHandler.setupMessageListener();
      messageListener = chrome.runtime.onMessage.addListener.mock.calls[chrome.runtime.onMessage.addListener.mock.calls.length - 1][0];

      const request = { action: 'fillForm' };
      const sender = { id: 'test-extension-id' };
      const freshSendResponse = jest.fn(); // Fresh sendResponse

      messageListener(request, sender, freshSendResponse);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(freshSendResponse).toHaveBeenCalledWith({
        success: false,
        message: 'Form automation not initialized'
      });
    });
  });
});
