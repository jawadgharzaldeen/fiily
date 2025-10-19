# Modular Architecture - Quick Reference

**Last Updated:** October 19, 2025  
**Version:** 1.2.0 (Post Issue #9)

---

## 📦 Module Overview

### Core Modules (5 files)

| Module | Lines | Purpose | Key Responsibility |
|--------|-------|---------|-------------------|
| **FormDetector.js** | 233 | Field Detection | HOW to find fields |
| **FieldFiller.js** | 365 | Field Manipulation | HOW to fill fields |
| **StorageManager.js** | 145 | Configuration | HOW to load config |
| **FormAutomation.js** | 289 | Orchestration | WHAT to do |
| **EventHandler.js** | 266 | Message Routing | WHEN to act |

---

## 🔍 Quick Module Lookup

### Need to find fields?
→ **`modules/FormDetector.js`**
- `getFormStats()` - Count fillable fields
- `findAllDropdowns()` - Get all selects
- `findAllCheckboxes()` - Get all checkboxes
- `findAllRadioGroups()` - Get all radio groups
- `findFirstField()` - Get first input
- `findSubmitButton()` - Find submit button

### Need to fill fields?
→ **`modules/FieldFiller.js`**
- `fillInput()` - Fill text/email/number inputs
- `fillTextarea()` - Fill textarea elements
- `selectOption()` - Select dropdown options
- `fillCheckbox()` - Check/uncheck boxes
- `fillRadio()` - Select radio buttons
- `fillDate()` - Fill date inputs
- `fillRange()` - Set range inputs
- `fillColor()` - Set color inputs

### Need configuration data?
→ **`modules/StorageManager.js`**
- `initialize()` - Load all configs
- `getFieldMappings()` - Get field mappings
- `getInputTypesConfig()` - Get input types
- `getMapping(fieldName)` - Get single mapping
- `reload()` - Refresh configs

### Need to orchestrate actions?
→ **`modules/FormAutomation.js`**
- `detectAndFillForm()` - Main fill operation
- `getFormStats()` - Get form statistics
- `autoSelectAllDropdowns()` - Auto-select all
- `autoCheckAllBoxes()` - Auto-check all
- `autoClickRadioButtons()` - Auto-click all
- `clearAllFields()` - Clear form
- `focusFirstField()` - Focus first input
- `clickSubmitButton()` - Click submit

### Need to handle messages?
→ **`modules/EventHandler.js`**
- `setupMessageListener()` - Setup listener
- Action handlers for all 8 operations

---

## 🏗️ Module Dependencies

```
FormAutomation
    ├── FormDetector
    │   ├── fieldIndexer
    │   └── errorHandler
    ├── FieldFiller
    │   ├── inputSanitizer
    │   └── errorHandler
    └── StorageManager
        ├── storageController
        ├── configLoader
        └── errorHandler

EventHandler
    ├── formAutomation (FormAutomation instance)
    ├── messageValidator
    └── errorHandler
```

---

## 📂 File Structure

```
modules/
├── FormDetector.js      # Field detection strategies
├── FieldFiller.js       # Field filling strategies
├── StorageManager.js    # Storage abstraction
├── FormAutomation.js    # Main orchestrator
└── EventHandler.js      # Message router

content.js               # Entry point (77 lines)
background.js            # Script injector
manifest.json            # Extension config
```

---

## 🔌 How Modules Load

### 1. Dependencies First
```javascript
'dompurify.min.js'
'input-sanitizer.js'
'error-handler.js'
'message-validator.js'
```

### 2. Data Files
```javascript
'field-mappings.js'
'input-types-config.js'
```

### 3. Storage & Config
```javascript
'storage-controller.js'
'config-loader.js'
'field-indexer.js'
```

### 4. Modules
```javascript
'modules/FormDetector.js'
'modules/FieldFiller.js'
'modules/StorageManager.js'
'modules/FormAutomation.js'
'modules/EventHandler.js'
```

### 5. Entry Point
```javascript
'content.js'
```

---

## 💡 Common Tasks

### Adding a New Detection Strategy

**File:** `modules/FormDetector.js`

```javascript
class FormDetector {
  findNewFieldType() {
    try {
      const fields = document.querySelectorAll('[data-custom]');
      return Array.from(fields).filter(this.isVisible);
    } catch (error) {
      this.errorHandler.handle(error, 'FormDetector.findNewFieldType');
      return [];
    }
  }
}
```

### Adding a New Filling Strategy

**File:** `modules/FieldFiller.js`

```javascript
class FieldFiller {
  fillNewFieldType(selector, value) {
    try {
      const element = document.querySelector(selector);
      if (!element) return false;
      
      // Sanitize input
      const sanitized = this.inputSanitizer.sanitize(value);
      
      // Fill field
      element.value = sanitized;
      this.triggerEvents(element);
      
      return true;
    } catch (error) {
      this.errorHandler.handle(error, 'FieldFiller.fillNewFieldType');
      return false;
    }
  }
}
```

### Adding a New Action

**File:** `modules/EventHandler.js`

```javascript
class EventHandler {
  _routeMessage(request, sendResponse) {
    switch (request.action) {
      case 'newAction':
        return this._handleNewAction(request, sendResponse);
      // ... existing cases
    }
  }
  
  async _handleNewAction(request, sendResponse) {
    try {
      const result = await this.formAutomation.doNewThing();
      sendResponse({ success: true, data: result });
    } catch (error) {
      this.errorHandler.handle(error, 'EventHandler._handleNewAction');
      sendResponse({ success: false, error: error.message });
    }
  }
}
```

### Adding a New Orchestration Method

**File:** `modules/FormAutomation.js`

```javascript
class FormAutomation {
  async newFeature() {
    try {
      // Use detector to find fields
      const fields = this.detector.findNewFieldType();
      
      // Use filler to manipulate fields
      for (const field of fields) {
        this.filler.fillNewFieldType(field.selector, field.value);
      }
      
      console.log('✅ New feature complete');
      return { success: true, count: fields.length };
    } catch (error) {
      this.errorHandler.handle(error, 'FormAutomation.newFeature');
      throw error;
    }
  }
}
```

---

## 🐛 Debugging

### Access Modules in Console

```javascript
// Check if modules loaded
typeof FormAutomation // "function"
typeof EventHandler   // "function"

// Access instances
window.formAutomation  // FormAutomation instance
window.eventHandler    // EventHandler instance

// Access sub-modules
window.formAutomation.detector      // FormDetector
window.formAutomation.filler        // FieldFiller
window.formAutomation.storageManager // StorageManager

// Test methods
window.formAutomation.getFormStats()
window.formAutomation.detector.findAllDropdowns()
window.formAutomation.filler.fillInput('#email', 'test@example.com')
```

### Common Issues

**Module not found:**
- Check `background.js` CONTENT_SCRIPTS array
- Verify file path is correct
- Check console for load errors

**Dependencies undefined:**
- Ensure dependencies load before modules
- Check injection order in background.js
- Verify dependency names match

**Module methods fail:**
- Check if module initialized
- Verify dependencies are available
- Look for error handler logs

---

## 📚 Documentation Links

- **Full Architecture Guide:** `docs/ISSUE-9-MODULAR-ARCHITECTURE.md`
- **Testing Guide:** `docs/TESTING-ISSUE-9.md`
- **Implementation Summary:** `docs/ISSUE-9-COMPLETE.md`
- **Sprint Summary:** `docs/SPRINT-2-COMPLETE.md`

---

## 🎯 Design Principles

1. **Single Responsibility** - Each module has one job
2. **Dependency Injection** - Dependencies via constructor
3. **Composition** - FormAutomation composes modules
4. **Open/Closed** - Open for extension, closed for modification
5. **Interface Segregation** - Small, focused interfaces
6. **Dependency Inversion** - Depend on abstractions

---

## ✅ Best Practices

### ✅ DO
- Use dependency injection
- Handle errors in every method
- Return meaningful values
- Log important operations
- Keep methods focused
- Test modules in isolation

### ❌ DON'T
- Access globals directly (use DI)
- Mix concerns in one module
- Ignore error handling
- Create circular dependencies
- Modify dependencies
- Use ES6 import/export (Chrome limitation)

---

## 🚀 Performance Tips

1. **Lazy Initialize** - Only create modules when needed
2. **Cache Results** - Store frequently accessed data
3. **Batch Operations** - Process multiple items together
4. **Minimize DOM Access** - Query once, use many times
5. **Use Event Delegation** - Attach listeners to parents

---

## 🔄 Module Lifecycle

```
1. Injection
   └─> background.js injects scripts in order

2. Loading
   └─> Classes exposed to global scope

3. Initialization
   └─> content.js waits for modules
   └─> content.js gathers dependencies
   └─> content.js creates instances

4. Ready
   └─> Modules initialized
   └─> Event listener setup
   └─> Ready for messages

5. Operation
   └─> Receive message
   └─> Route to handler
   └─> Execute action
   └─> Return response

6. Cleanup
   └─> Remove listeners (on page unload)
```

---

**Quick Reference Complete** ✅  
**For detailed information, see full documentation in `docs/` folder**
