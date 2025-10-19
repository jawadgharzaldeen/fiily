/**
 * FormDetector Module Tests
 * 
 * Tests field detection, form statistics, and selector matching
 */

// Import FormDetector module
const { FormDetector } = require('../modules/FormDetector.js');

describe('FormDetector Module', () => {
  let detector;
  let mockErrorHandler;
  
  beforeEach(() => {
    // Create mock error handler
    mockErrorHandler = {
      handle: jest.fn()
    };
    
    // Create detector instance
    detector = new FormDetector({
      errorHandler: mockErrorHandler
    });
    
    // Clear document body
    document.body.innerHTML = '';
  });
  
  describe('Constructor', () => {
    test('should create instance with dependencies', () => {
      expect(detector).toBeDefined();
      expect(detector.errorHandler).toBe(mockErrorHandler);
    });
    
    test('should work without dependencies', () => {
      const minimal = new FormDetector();
      expect(minimal).toBeDefined();
      expect(minimal.errorHandler).toBeNull();
    });
  });
  
  describe('getFormStats', () => {
    test('should detect text inputs', async () => {
      document.body.innerHTML = `
        <input id="firstName" type="text" />
        <input id="email" type="email" />
        <input id="phone" type="tel" />
      `;
      
      const mappings = {
        firstName: { selectors: ['#firstName'] },
        email: { selectors: ['#email'] },
        phone: { selectors: ['#phone'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(3);
      expect(stats.fieldTypes.inputs).toBe(3);
      expect(stats.hasForm).toBe(true);
    });
    
    test('should detect textareas', async () => {
      document.body.innerHTML = `
        <textarea id="description"></textarea>
        <textarea id="comments"></textarea>
      `;
      
      const mappings = {
        description: { selectors: ['#description'] },
        comments: { selectors: ['#comments'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(2);
      expect(stats.fieldTypes.textareas).toBe(2);
      expect(stats.hasForm).toBe(true);
    });
    
    test('should detect select dropdowns', async () => {
      document.body.innerHTML = `
        <select id="country">
          <option value="us">USA</option>
          <option value="uk">UK</option>
        </select>
        <select id="state">
          <option value="ca">California</option>
        </select>
      `;
      
      const mappings = {
        country: { selectors: ['#country'] },
        state: { selectors: ['#state'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(2);
      expect(stats.fieldTypes.selects).toBe(2);
    });
    
    test('should detect checkboxes', async () => {
      document.body.innerHTML = `
        <input type="checkbox" id="terms" />
        <input type="checkbox" id="newsletter" />
        <input type="checkbox" id="updates" />
      `;
      
      const mappings = {
        terms: { selectors: ['#terms'] },
        newsletter: { selectors: ['#newsletter'] },
        updates: { selectors: ['#updates'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(3);
      expect(stats.fieldTypes.checkboxes).toBe(3);
    });
    
    test('should detect radio buttons', async () => {
      document.body.innerHTML = `
        <input type="radio" name="gender" id="male" />
        <input type="radio" name="gender" id="female" />
      `;
      
      const mappings = {
        gender: { selectors: ['[name="gender"]'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(2);
      expect(stats.fieldTypes.radios).toBe(2);
    });
    
    test('should detect date inputs', async () => {
      document.body.innerHTML = `
        <input type="date" id="birthDate" />
        <input type="datetime-local" id="appointment" />
      `;
      
      const mappings = {
        birthDate: { selectors: ['#birthDate'] },
        appointment: { selectors: ['#appointment'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(2);
      expect(stats.fieldTypes.dates).toBe(2);
    });
    
    test('should detect file inputs', async () => {
      document.body.innerHTML = `
        <input type="file" id="resume" />
        <input type="file" id="photo" />
      `;
      
      const mappings = {
        resume: { selectors: ['#resume'] },
        photo: { selectors: ['#photo'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(2);
      expect(stats.fieldTypes.files).toBe(2);
    });
    
    test('should try multiple selectors and use first match', async () => {
      document.body.innerHTML = `
        <input name="firstName" />
      `;
      
      const mappings = {
        firstName: { 
          selectors: [
            '#firstName',           // Won't match
            '[name="firstName"]',   // Will match (should use this)
            '.firstName'            // Won't be tried
          ] 
        }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(1);
    });
    
    test('should return empty stats when no fields found', async () => {
      document.body.innerHTML = '<div>No form here</div>';
      
      const mappings = {
        firstName: { selectors: ['#firstName'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(0);
      expect(stats.hasForm).toBe(false);
      expect(stats.fieldTypes.inputs).toBe(0);
    });
    
    test('should handle complex forms with mixed field types', async () => {
      document.body.innerHTML = `
        <form>
          <input id="name" type="text" />
          <input id="email" type="email" />
          <textarea id="message"></textarea>
          <select id="country"><option>USA</option></select>
          <input id="terms" type="checkbox" />
          <input name="gender" type="radio" value="m" />
          <input name="gender" type="radio" value="f" />
          <input id="birthDate" type="date" />
          <input id="avatar" type="file" />
        </form>
      `;
      
      const mappings = {
        name: { selectors: ['#name'] },
        email: { selectors: ['#email'] },
        message: { selectors: ['#message'] },
        country: { selectors: ['#country'] },
        terms: { selectors: ['#terms'] },
        gender: { selectors: ['[name="gender"]'] },
        birthDate: { selectors: ['#birthDate'] },
        avatar: { selectors: ['#avatar'] }
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBeGreaterThan(7);
      expect(stats.hasForm).toBe(true);
      expect(stats.fieldTypes.inputs).toBeGreaterThan(0);
      expect(stats.fieldTypes.textareas).toBe(1);
      expect(stats.fieldTypes.selects).toBe(1);
      expect(stats.fieldTypes.checkboxes).toBe(1);
      expect(stats.fieldTypes.radios).toBe(2);
      expect(stats.fieldTypes.dates).toBe(1);
      expect(stats.fieldTypes.files).toBe(1);
    });
    
    test('should skip mappings without selectors', async () => {
      document.body.innerHTML = '<input id="test" />';
      
      const mappings = {
        valid: { selectors: ['#test'] },
        invalid1: { selectors: null },
        invalid2: { selectors: [] },
        invalid3: {}
      };
      
      const stats = await detector.getFormStats(mappings);
      
      expect(stats.totalFields).toBe(1);
    });
    
    test('should handle errors gracefully', async () => {
      // Mock querySelector to throw error
      const originalQuery = document.querySelectorAll;
      document.querySelectorAll = jest.fn(() => {
        throw new Error('DOM error');
      });
      
      const mappings = {
        test: { selectors: ['#test'] }
      };
      
      await expect(detector.getFormStats(mappings)).rejects.toThrow('DOM error');
      expect(mockErrorHandler.handle).toHaveBeenCalled();
      
      // Restore
      document.querySelectorAll = originalQuery;
    });
  });
  
  describe('findAllDropdowns', () => {
    test('should find all select elements', () => {
      document.body.innerHTML = `
        <select id="country"></select>
        <select id="state"></select>
        <select id="city"></select>
      `;
      
      const dropdowns = detector.findAllDropdowns();
      
      expect(dropdowns).toHaveLength(3);
      expect(dropdowns[0].id).toBe('country');
      expect(dropdowns[1].id).toBe('state');
      expect(dropdowns[2].id).toBe('city');
    });
    
    test('should return empty array when no selects exist', () => {
      document.body.innerHTML = '<input type="text" />';
      
      const dropdowns = detector.findAllDropdowns();
      
      expect(dropdowns).toHaveLength(0);
    });
    
    test('should find selects nested in forms', () => {
      document.body.innerHTML = `
        <form>
          <div>
            <select id="nested1"></select>
          </div>
        </form>
        <div>
          <select id="nested2"></select>
        </div>
      `;
      
      const dropdowns = detector.findAllDropdowns();
      
      expect(dropdowns).toHaveLength(2);
    });
  });
});
