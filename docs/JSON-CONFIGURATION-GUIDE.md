# 📦 JSON Configuration System

## Overview

The Universal Form Auto-Filler now supports **flexible JSON-based configuration** for all user-editable data! This allows you to easily customize field mappings and input types without editing JavaScript code.

---

## 🎯 Benefits

✅ **Easy Editing** - Edit JSON files with any text editor  
✅ **Import/Export** - Share configurations between installations  
✅ **Version Control** - Track changes in Git  
✅ **No Code** - No JavaScript knowledge required  
✅ **Automatic Fallback** - Falls back to default configs if JSON fails  
✅ **Storage Priority** - Chrome storage overrides take precedence

---

## 📁 Configuration Files

### Location
```
config/
├── field-mappings.json       # Field selectors and data (33 fields)
└── input-types-config.json   # Input types for checkboxes, radios, etc. (11 categories)
```

### File Structure

#### field-mappings.json
```json
{
  "firstName": {
    "data": "John",
    "selectors": [
      "first_name", "firstname", "first-name", "fname",
      "given_name", "givenname", "given-name"
    ]
  },
  "email": {
    "data": "john.doe@example.com",
    "selectors": [
      "email", "e-mail", "e_mail", "emailaddress"
    ]
  }
}
```

#### input-types-config.json
```json
{
  "checkboxes": {
    "newsletter": {
      "data": true,
      "selectors": ["newsletter", "subscribe", "opt_in"]
    }
  },
  "selectDropdowns": {
    "country": {
      "data": "US",
      "selectors": ["country", "country_code"],
      "options": ["US", "CA", "GB", "AU"]
    }
  }
}
```

---

## 🔧 How It Works

### Loading Priority (Waterfall)

1. **JSON Files** - Loaded from `config/*.json` first
2. **Chrome Storage** - User overrides from Storage Manager
3. **JavaScript Constants** - Fallback to `FIELD_MAPPINGS` and `INPUT_TYPES_CONFIG`

### Configuration Loader

The `config-loader.js` module handles all JSON loading:

```javascript
// Automatically loads JSON configs
await configLoader.loadConfigs();

// Get loaded configurations
const fieldMappings = configLoader.getFieldMappings();
const inputTypes = configLoader.getInputTypesConfig();

// Export as JSON string
const jsonString = configLoader.exportConfigsAsJson();

// Import from JSON string
await configLoader.importConfigsFromJson(jsonString);

// Download as JSON files
configLoader.downloadConfigs();
```

---

## 📝 Editing Configurations

### Method 1: Edit JSON Files Directly

1. Navigate to `config/field-mappings.json`
2. Edit with any text editor (VS Code, Notepad++, etc.)
3. Save the file
4. Reload the extension in Chrome
5. Test on a form

### Method 2: Use Storage Manager UI

1. Open the extension
2. Go to "Storage Manager"
3. Edit fields in the UI
4. Click "Export" to download JSON
5. Share or backup the JSON file

### Method 3: Import/Export

**Export Current Config:**
```javascript
// In browser console on Storage Manager page
configLoader.downloadConfigs();
```

**Import Config:**
1. Open Storage Manager
2. Click "Import" button
3. Select your JSON file
4. Confirm import

---

## 🎨 Customization Examples

### Add a New Field

Edit `config/field-mappings.json`:

```json
{
  "nickname": {
    "data": "Johnny",
    "selectors": [
      "nickname", "nick_name", "nick",
      "alias", "username", "handle"
    ]
  }
}
```

### Modify Checkbox Behavior

Edit `config/input-types-config.json`:

```json
{
  "checkboxes": {
    "newsletter": {
      "data": false,  // Changed from true
      "selectors": ["newsletter", "subscribe"]
    }
  }
}
```

### Add Custom Dropdown Options

```json
{
  "selectDropdowns": {
    "favoriteColor": {
      "data": "blue",
      "selectors": ["color", "favorite_color"],
      "options": ["red", "blue", "green", "yellow"]
    }
  }
}
```

---

## 🔄 Sync & Backup

### Backup Your Configuration

```bash
# Copy JSON files to backup location
cp config/field-mappings.json ~/backups/
cp config/input-types-config.json ~/backups/
```

### Share Configuration

1. Export using Storage Manager
2. Share JSON file with team
3. They import into their extension
4. Instant configuration sync!

### Version Control

```bash
# Track configuration changes in Git
git add config/*.json
git commit -m "Update email field selectors"
git push
```

---

## 🚀 Advanced Usage

### Programmatic Access

```javascript
// Load configurations
const configs = await configLoader.loadConfigs();

// Merge with custom data
const customMappings = {
  ...configs.fieldMappings,
  customField: {
    data: "Custom Value",
    selectors: ["custom", "custom_field"]
  }
};

// Save merged config
await configLoader.saveConfigs(customMappings, configs.inputTypesConfig);
```

### Conditional Loading

```javascript
// Load different configs based on environment
const env = 'production'; // or 'development'
const configPath = `config/field-mappings.${env}.json`;
const customConfig = await fetch(chrome.runtime.getURL(configPath));
```

---

## 🐛 Troubleshooting

### Configuration Not Loading

**Check Console:**
```
F12 → Console → Look for:
✅ [Config Loader] Loaded: config/field-mappings.json
✅ [Config Loader] Loaded: config/input-types-config.json
```

**Verify Files Exist:**
1. Open extension directory
2. Check `config/` folder exists
3. Verify both JSON files are present
4. Validate JSON syntax (use JSONLint.com)

### Invalid JSON Syntax

**Validation:**
```bash
# Use Python to validate JSON
python -m json.tool config/field-mappings.json

# Use Node.js to validate JSON
node -e "JSON.parse(require('fs').readFileSync('config/field-mappings.json', 'utf8'))"
```

**Common Errors:**
- Missing commas between properties
- Trailing commas in last property
- Unescaped quotes in strings
- Missing closing brackets

### Fallback Behavior

If JSON fails to load:
1. Extension falls back to JavaScript constants
2. Check browser console for error messages
3. Fix JSON syntax errors
4. Reload extension

---

## 📊 Configuration Stats

### Current Defaults

| Configuration | Fields/Categories | Total Selectors |
|---------------|-------------------|-----------------|
| Field Mappings | 33 fields | 200+ selectors |
| Input Types | 11 categories | 100+ selectors |

### File Sizes

- `field-mappings.json`: ~8 KB
- `input-types-config.json`: ~6 KB
- **Total**: ~14 KB (easily editable)

---

## 🎓 Best Practices

### 1. Always Backup Before Editing
```bash
cp config/field-mappings.json config/field-mappings.backup.json
```

### 2. Use Descriptive Field Names
```json
{
  "businessPhone": {  // Clear and specific
    "data": "555-0100",
    "selectors": ["business_phone", "work_phone"]
  }
}
```

### 3. Group Related Selectors
```json
{
  "selectors": [
    // Primary selectors
    "email", "e_mail",
    // Alternative formats
    "user_email", "contact_email",
    // Legacy selectors
    "emailaddress", "mail"
  ]
}
```

### 4. Test After Changes
1. Edit JSON file
2. Reload extension
3. Test on `docs/ex.html`
4. Verify fields auto-fill correctly

### 5. Document Custom Fields
```json
{
  "customField": {
    // Added for XYZ website support
    "data": "value",
    "selectors": ["custom_selector"]
  }
}
```

---

## 🔐 Security Notes

- JSON files are **read-only** at runtime
- User data stored in **Chrome local storage**
- No sensitive data in JSON files (use Storage Manager)
- JSON files are **local** to your installation
- Export/import happens through **browser download API**

---

## 🎉 Summary

The JSON configuration system provides:

✅ **Flexibility** - Edit configs without coding  
✅ **Portability** - Easy import/export  
✅ **Reliability** - Automatic fallbacks  
✅ **Simplicity** - Human-readable format  
✅ **Power** - Full customization capability

**Happy form filling! 🚀**
