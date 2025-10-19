# Coding Conventions

This document outlines the coding standards and conventions for the Form Auto-Filler Chrome Extension project.

## Table of Contents

- [General Guidelines](#general-guidelines)
- [JavaScript Standards](#javascript-standards)
- [Naming Conventions](#naming-conventions)
- [Code Structure](#code-structure)
- [Chrome Extension Patterns](#chrome-extension-patterns)
- [Testing Conventions](#testing-conventions)
- [Documentation Requirements](#documentation-requirements)

## General Guidelines

### Code Quality Tools

- **ESLint**: Enforces code quality and style rules
- **Prettier**: Enforces consistent formatting
- **Pre-commit Hooks**: Automatically lint and format code before commits

### Running Linters

```bash
# Lint all files
npm run lint

# Auto-fix issues
npm run lint:fix

# Format all files
npm run format

# Check formatting without changes
npm run format:check
```

## JavaScript Standards

### ECMAScript Version

- Use **ES2021** (ECMAScript 2021) features
- Modern syntax is encouraged (arrow functions, async/await, destructuring)

### Variable Declarations

```javascript
// ✅ Use const for values that won't be reassigned
const config = { name: 'test' };

// ✅ Use let for values that will be reassigned
let counter = 0;
counter++;

// ❌ Never use var
var oldStyle = 'bad'; // Forbidden
```

### Semicolons

**Always use semicolons** to terminate statements:

```javascript
// ✅ Correct
const name = 'test';
console.log(name);

// ❌ Incorrect
const name = 'test'
console.log(name)
```

### Quotes

**Use single quotes** for strings, except to avoid escaping:

```javascript
// ✅ Correct
const message = 'Hello, world!';
const html = "<div class='container'></div>";

// ❌ Incorrect
const message = "Hello, world!";
```

### Indentation

- Use **2 spaces** for indentation (not tabs)
- Configure your editor to use spaces

### Line Length

- Maximum **120 characters** per line
- Break long lines logically
- URLs and long strings are exempt

### Equality Operators

**Always use strict equality** (`===` and `!==`):

```javascript
// ✅ Correct
if (value === 5) { }
if (item !== null) { }

// ❌ Incorrect
if (value == 5) { }  // Type coercion
if (item != null) { }  // Type coercion
```

### Curly Braces

**Always use braces** for control structures, even for single statements:

```javascript
// ✅ Correct
if (condition) {
  doSomething();
}

// ❌ Incorrect
if (condition) doSomething();
```

### Brace Style

Use **1TBS (One True Brace Style)**:

```javascript
// ✅ Correct
if (condition) {
  doSomething();
} else {
  doSomethingElse();
}

// ❌ Incorrect
if (condition)
{
  doSomething();
}
```

### Spacing

```javascript
// ✅ Object spacing
const obj = { key: 'value' };

// ✅ Array spacing
const arr = [1, 2, 3];

// ✅ Function spacing
function myFunc(param1, param2) { }

// ✅ Arrow function spacing
const arrow = (param) => { };

// ✅ Operator spacing
const sum = a + b;
const result = x === y;
```

### No Trailing Spaces

Remove trailing whitespace from all lines.

### Multiple Empty Lines

Maximum of **1 consecutive empty line**.

## Naming Conventions

### Variables and Functions

Use **camelCase** for variables and functions:

```javascript
// ✅ Correct
const userName = 'John';
const formData = {};
function calculateTotal() { }
async function fetchData() { }

// ❌ Incorrect
const user_name = 'John';  // snake_case
const FormData = {};  // PascalCase for variable
```

### Classes

Use **PascalCase** for class names:

```javascript
// ✅ Correct
class FormDetector { }
class StorageManager { }
class EventHandler { }

// ❌ Incorrect
class formDetector { }
class storage_manager { }
```

### Constants

Use **SCREAMING_SNAKE_CASE** for true constants (config values that never change):

```javascript
// ✅ Correct
const MAX_RETRY_COUNT = 3;
const API_ENDPOINT = 'https://api.example.com';
const FIELD_MAPPINGS = { };

// ❌ Use camelCase for regular variables even if const
const currentUser = { };  // Not a constant value
```

### Private Methods

Use **underscore prefix** for private/internal methods:

```javascript
class MyClass {
  // Public method
  publicMethod() { }
  
  // Private method
  _privateHelper() { }
}
```

### Boolean Variables

Prefix with **is, has, can, should**:

```javascript
// ✅ Correct
const isValid = true;
const hasPermission = false;
const canEdit = true;
const shouldUpdate = false;

// ❌ Incorrect
const valid = true;
const permission = false;
```

## Code Structure

### Module Organization

Each module should have clear sections:

```javascript
// 1. Class definition
class MyModule {
  // 2. Constructor
  constructor(dependencies) {
    this.dep = dependencies;
  }
  
  // 3. Public methods (alphabetically)
  publicMethodA() { }
  publicMethodB() { }
  
  // 4. Private methods (alphabetically)
  _privateHelperA() { }
  _privateHelperB() { }
}

// 5. Export (for testing)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MyModule };
}
```

### File Organization

- One primary class per file
- Filename matches class name (e.g., `FormDetector.js`)
- Helper classes can be in the same file if tightly coupled

### Imports and Dependencies

```javascript
// ✅ Clear dependency injection
class MyClass {
  constructor({ errorHandler, storageManager }) {
    this.errorHandler = errorHandler;
    this.storageManager = storageManager;
  }
}

// ❌ Global dependencies without injection
class MyClass {
  constructor() {
    // Directly using globals without documenting
  }
}
```

## Chrome Extension Patterns

### Message Passing

```javascript
// ✅ Always validate sender
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Validate sender ID
  if (sender.id !== chrome.runtime.id) {
    sendResponse({ success: false, error: 'Invalid sender' });
    return false;
  }
  
  // Handle message
  handleMessage(message).then(sendResponse);
  return true;  // Async response
});
```

### Storage Operations

```javascript
// ✅ Use async/await with chrome.storage
async function saveData(key, value) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({ [key]: value }, () => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve();
      }
    });
  });
}

// ✅ Or use the promise-based pattern
async function getData(key) {
  const result = await chrome.storage.local.get(key);
  return result[key];
}
```

### Error Handling

```javascript
// ✅ Always wrap critical operations in error boundaries
class MyClass {
  async criticalOperation() {
    if (this.errorHandler) {
      return this.errorHandler.boundary(async () => {
        // Operation logic
      }, 'MyClass.criticalOperation');
    }
    
    // Fallback error handling
    try {
      // Operation logic
    } catch (error) {
      console.error('Error:', error);
      throw error;
    }
  }
}
```

### Content Script Patterns

```javascript
// ✅ Check for existing initialization
if (typeof FormAutomation !== 'undefined') {
  console.warn('FormAutomation already initialized');
} else {
  // Initialize
  const formAutomation = new FormAutomation();
  await formAutomation.initialize();
}
```

## Testing Conventions

### Test File Naming

- Test files: `<module-name>.test.js`
- Location: `__tests__/` directory
- Example: `__tests__/form-detector.test.js`

### Test Structure

```javascript
describe('ModuleName', () => {
  // Setup
  beforeEach(() => {
    // Reset mocks, create fresh instances
  });
  
  describe('methodName', () => {
    test('should handle specific case', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = module.methodName(input);
      
      // Assert
      expect(result).toBe('expected');
    });
  });
});
```

### Test Naming

- Use **descriptive test names**: "should do X when Y"
- Group related tests in `describe` blocks
- Test both success and failure paths

### Mock Patterns

```javascript
// ✅ Create clean mocks
const mockStorage = {
  getFieldMappings: jest.fn().mockResolvedValue({}),
  getInputTypesConfig: jest.fn().mockResolvedValue({})
};

// ✅ Reset between tests
beforeEach(() => {
  jest.clearAllMocks();
});
```

## Documentation Requirements

### File Headers

Each major file should have a header comment:

```javascript
/**
 * FormDetector Module
 * 
 * Detects and analyzes form fields on web pages.
 * Provides field statistics and handles various input types.
 * 
 * @module FormDetector
 */
```

### Function Documentation

Document public methods:

```javascript
/**
 * Detects all form fields on the current page
 * 
 * @param {Object} options - Detection options
 * @param {boolean} options.includeHidden - Include hidden fields
 * @returns {Promise<Array>} Array of detected fields
 */
async detectFields(options = {}) {
  // Implementation
}
```

### Inline Comments

```javascript
// ✅ Explain WHY, not WHAT
// Retry 3 times because server may be temporarily unavailable
for (let i = 0; i < 3; i++) {
  await tryConnect();
}

// ❌ Obvious comments
// Loop 3 times
for (let i = 0; i < 3; i++) { }
```

## Global Variables

The following global variables are declared in the extension:

### Chrome APIs
- `chrome` - Chrome Extension APIs

### Security & Validation
- `DOMPurify` - HTML sanitization library
- `messageValidator` - Message validation utility

### Storage & Configuration
- `storageController` - Storage abstraction layer
- `configLoader` - Configuration loader
- `FIELD_MAPPINGS` - Field mapping definitions
- `INPUT_TYPES_CONFIG` - Input type configurations
- `FORM_CONFIG` - Form configuration

### Utilities
- `fieldIndexer` - Field indexing utility
- `inputSanitizer` - Input sanitization utility
- `errorHandler` - Error handling utility

### Module Classes
- `FormDetector` - Form field detection
- `FieldFiller` - Field filling logic
- `StorageManager` - Storage management
- `EventHandler` - Event handling
- `FormAutomation` - Form automation orchestration
- `ErrorHandler` - Error boundary system
- `MessageValidator` - Message validation
- `ErrorBoundary` - Error boundary wrapper

### Third-Party
- `jQuery` - jQuery library (if used)
- `importScripts` - Service worker import

## Pre-commit Hooks

The project uses Husky and lint-staged to automatically lint and format code before commits:

- **Automatic linting**: JavaScript files are linted with ESLint
- **Automatic formatting**: All files are formatted with Prettier
- **Commit will fail**: If linting errors cannot be auto-fixed

To bypass hooks (not recommended):

```bash
git commit --no-verify
```

## Editor Configuration

### VS Code Settings

Recommended `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "eslint.validate": ["javascript"]
}
```

### EditorConfig

The project includes `.editorconfig` for consistent editor settings across different editors.

## References

- [ESLint Configuration](./.eslintrc.json)
- [Prettier Configuration](./.prettierrc)
- [EditorConfig](./.editorconfig)
- [Testing Guide](./TESTING.md)
- [Chrome Extension Best Practices](https://developer.chrome.com/docs/extensions/mv3/devguide/)
