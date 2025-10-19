/**
 * FieldFiller Module Tests
 * 
 * Tests field filling strategies for all input types
 */

// Import FieldFiller module
const { FieldFiller } = require('../modules/FieldFiller.js');

describe('FieldFiller Module', () => {
  let filler;
  let mockSanitizer;
  let mockErrorHandler;
  
  beforeEach(() => {
    // Create mock sanitizer
    mockSanitizer = {
      sanitizeText: jest.fn((text) => text),
      sanitizeHtml: jest.fn((html) => html),
      sanitizeUrl: jest.fn((url) => url)
    };
    
    // Create mock error handler
    mockErrorHandler = {
      handle: jest.fn()
    };
    
    // Create filler instance
    filler = new FieldFiller({
      inputSanitizer: mockSanitizer,
      errorHandler: mockErrorHandler
    });
    
    // Clear document body
    document.body.innerHTML = '';
  });
  
  describe('Constructor', () => {
    test('should create instance with dependencies', () => {
      expect(filler).toBeDefined();
      expect(filler.inputSanitizer).toBe(mockSanitizer);
      expect(filler.errorHandler).toBe(mockErrorHandler);
    });
    
    test('should work without dependencies', () => {
      const minimal = new FieldFiller();
      expect(minimal).toBeDefined();
      expect(minimal.inputSanitizer).toBeNull();
    });
  });
  
  describe('fillInput', () => {
    test('should fill text input successfully', async () => {
      document.body.innerHTML = '<input id="test" type="text" />';
      
      const result = await filler.fillInput('#test', 'Hello World');
      
      expect(result).toBe(true);
      expect(document.querySelector('#test').value).toBe('Hello World');
      expect(mockSanitizer.sanitizeText).toHaveBeenCalledWith('Hello World');
    });
    
    test('should fill email input', async () => {
      document.body.innerHTML = '<input id="email" type="email" />';
      
      const result = await filler.fillInput('#email', 'test@example.com');
      
      expect(result).toBe(true);
      expect(document.querySelector('#email').value).toBe('test@example.com');
    });
    
    test('should return false when input not found', async () => {
      const result = await filler.fillInput('#nonexistent', 'value');
      
      expect(result).toBe(false);
    });
    
    test('should sanitize input values', async () => {
      document.body.innerHTML = '<input id="test" />';
      
      await filler.fillInput('#test', '<script>alert("xss")</script>');
      
      expect(mockSanitizer.sanitizeText).toHaveBeenCalledWith('<script>alert("xss")</script>');
    });
    
    test('should work without sanitizer', async () => {
      const noSanitizer = new FieldFiller();
      document.body.innerHTML = '<input id="test" />';
      
      const result = await noSanitizer.fillInput('#test', 'value');
      
      expect(result).toBe(true);
      expect(document.querySelector('#test').value).toBe('value');
    });
    
    test('should simulate typing when requested', async () => {
      document.body.innerHTML = '<input id="test" />';
      
      const result = await filler.fillInput('#test', 'ABC', true);
      
      expect(result).toBe(true);
      expect(document.querySelector('#test').value).toBe('ABC');
    });
    
    test('should trigger change events', async () => {
      document.body.innerHTML = '<input id="test" />';
      const input = document.querySelector('#test');
      
      const changeHandler = jest.fn();
      input.addEventListener('change', changeHandler);
      
      await filler.fillInput('#test', 'value');
      
      expect(changeHandler).toHaveBeenCalled();
    });
    
    test('should handle errors gracefully', async () => {
      document.body.innerHTML = '<input id="test" />';
      
      // Make sanitizer throw error
      mockSanitizer.sanitizeText.mockImplementation(() => {
        throw new Error('Sanitization failed');
      });
      
      const result = await filler.fillInput('#test', 'value');
      
      expect(result).toBe(false);
      expect(mockErrorHandler.handle).toHaveBeenCalled();
    });
  });
  
  describe('fillTextarea', () => {
    test('should fill textarea successfully', async () => {
      document.body.innerHTML = '<textarea id="message"></textarea>';
      
      const result = await filler.fillTextarea('#message', 'Long message here');
      
      expect(result).toBe(true);
      expect(document.querySelector('#message').value).toBe('Long message here');
    });
    
    test('should sanitize textarea content', async () => {
      document.body.innerHTML = '<textarea id="bio"></textarea>';
      
      await filler.fillTextarea('#bio', 'My bio with <b>html</b>');
      
      expect(mockSanitizer.sanitizeText).toHaveBeenCalled();
    });
    
    test('should return false when textarea not found', async () => {
      const result = await filler.fillTextarea('#nonexistent', 'value');
      
      expect(result).toBe(false);
    });
    
    test('should trigger change events on textarea', async () => {
      document.body.innerHTML = '<textarea id="test"></textarea>';
      const textarea = document.querySelector('#test');
      
      const changeHandler = jest.fn();
      textarea.addEventListener('change', changeHandler);
      
      await filler.fillTextarea('#test', 'content');
      
      expect(changeHandler).toHaveBeenCalled();
    });
  });
  
  describe('selectOption', () => {
    test('should select option by exact value match', async () => {
      document.body.innerHTML = `
        <select id="country">
          <option value="">Select...</option>
          <option value="us">USA</option>
          <option value="uk">UK</option>
        </select>
      `;
      
      const result = await filler.selectOption('#country', 'us');
      
      expect(result).toBe(true);
      expect(document.querySelector('#country').value).toBe('us');
    });
    
    test('should select option by exact text match', async () => {
      document.body.innerHTML = `
        <select id="country">
          <option value="1">USA</option>
          <option value="2">UK</option>
        </select>
      `;
      
      const result = await filler.selectOption('#country', 'USA');
      
      expect(result).toBe(true);
      expect(document.querySelector('#country').value).toBe('1');
    });
    
    test('should select option by case-insensitive match', async () => {
      document.body.innerHTML = `
        <select id="country">
          <option value="us">USA</option>
        </select>
      `;
      
      const result = await filler.selectOption('#country', 'usa');
      
      expect(result).toBe(true);
      expect(document.querySelector('#country').value).toBe('us');
    });
    
    test('should select option by partial match', async () => {
      document.body.innerHTML = `
        <select id="country">
          <option value="us">United States of America</option>
        </select>
      `;
      
      const result = await filler.selectOption('#country', 'united');
      
      expect(result).toBe(true);
    });
    
    test('should return false when select not found', async () => {
      const result = await filler.selectOption('#nonexistent', 'value');
      
      expect(result).toBe(false);
    });
    
    test('should return false when option not found', async () => {
      document.body.innerHTML = `
        <select id="country">
          <option value="us">USA</option>
        </select>
      `;
      
      const result = await filler.selectOption('#country', 'nonexistent');
      
      expect(result).toBe(false);
    });
    
    test('should trigger change events on select', async () => {
      document.body.innerHTML = `
        <select id="test">
          <option value="a">A</option>
          <option value="b">B</option>
        </select>
      `;
      const select = document.querySelector('#test');
      
      const changeHandler = jest.fn();
      select.addEventListener('change', changeHandler);
      
      await filler.selectOption('#test', 'b');
      
      expect(changeHandler).toHaveBeenCalled();
    });
  });
  
  describe('fillDate', () => {
    test('should fill date input', async () => {
      document.body.innerHTML = '<input id="birthDate" type="date" />';
      
      const result = await filler.fillDate('#birthDate', '1990-01-15');
      
      expect(result).toBe(true);
      expect(document.querySelector('#birthDate').value).toBe('1990-01-15');
    });
    
    test('should handle datetime-local inputs', async () => {
      document.body.innerHTML = '<input id="appointment" type="datetime-local" />';
      
      const result = await filler.fillDate('#appointment', '2024-12-25T10:30');
      
      expect(result).toBe(true);
    });
    
    test('should return false when date input not found', async () => {
      const result = await filler.fillDate('#nonexistent', '2024-01-01');
      
      expect(result).toBe(false);
    });
  });
  
  describe('triggerEvents', () => {
    test('should trigger input event', () => {
      document.body.innerHTML = '<input id="test" />';
      const input = document.querySelector('#test');
      
      const inputHandler = jest.fn();
      input.addEventListener('input', inputHandler);
      
      filler.triggerEvents(input);
      
      expect(inputHandler).toHaveBeenCalled();
    });
    
    test('should trigger change event', () => {
      document.body.innerHTML = '<input id="test" />';
      const input = document.querySelector('#test');
      
      const changeHandler = jest.fn();
      input.addEventListener('change', changeHandler);
      
      filler.triggerEvents(input);
      
      expect(changeHandler).toHaveBeenCalled();
    });
    
    test('should trigger blur event', () => {
      document.body.innerHTML = '<input id="test" />';
      const input = document.querySelector('#test');
      
      const blurHandler = jest.fn();
      input.addEventListener('blur', blurHandler);
      
      filler.triggerEvents(input);
      
      expect(blurHandler).toHaveBeenCalled();
    });
  });
  
  describe('sleep', () => {
    test('should delay execution', async () => {
      const start = Date.now();
      await filler.sleep(50);
      const end = Date.now();
      
      expect(end - start).toBeGreaterThanOrEqual(45); // Allow small margin
    });
  });
});
