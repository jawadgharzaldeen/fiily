# 📝 Supported Input Types - Complete Reference

## ✅ Currently Supported Input Methods

### 1. **Text-Based Inputs** ✍️
All these work the same way - just fill with text:

```html
<input type="text" name="username">
<input type="email" name="email">
<input type="tel" name="phone">
<input type="url" name="website">
<input type="password" name="password">
<input type="number" name="age">
<input type="search" name="query">
```

**How it fills:**
- Sets value instantly
- Triggers `input` and `change` events
- Yellow highlight for 300ms

---

### 2. **Textarea** 📄
Multi-line text fields:

```html
<textarea name="description">
<textarea name="message">
<textarea name="bio">
```

**How it fills:**
- Same as text inputs
- Works with any number of rows/cols

---

### 3. **Select Dropdown** 📋
Dropdown menus:

```html
<select name="category">
  <option value="1">Option 1</option>
  <option value="2">Option 2</option>
</select>
```

**How it fills:**
- Matches by option value or text
- Triggers `change` event
- Yellow highlight

---

### 4. **Checkboxes** ☑️
Single or multiple checkboxes:

```html
<input type="checkbox" name="agree">
<input type="checkbox" name="subscribe">
```

**How it fills:**
- Checks if value is: `true`, `"true"`, `"1"`, `"yes"`
- Unchecks if value is: `false`, `"false"`, `"0"`, `"no"`
- Triggers `change` and `click` events
- Highlights parent element

**Example in field-mappings.js:**
```javascript
agreeToTerms: {
  data: true,  // or 'true', '1', 'yes'
  selectors: ['agree', 'agree_terms', 'terms', 'accept']
}
```

---

### 5. **Radio Buttons** 🔘
Single selection from group:

```html
<input type="radio" name="gender" value="male">
<input type="radio" name="gender" value="female">
```

**How it fills:**
- Works same as checkboxes
- Selects the radio button
- Triggers events

---

### 6. **Date Picker** 📅
HTML5 date input:

```html
<input type="date" name="birthdate">
<input type="date" name="start_date">
```

**How it fills:**
- Requires format: `YYYY-MM-DD`
- Example: `"2024-10-15"`
- Triggers date picker events

**Example in field-mappings.js:**
```javascript
birthdate: {
  data: '1990-01-15',  // YYYY-MM-DD format
  selectors: ['birthdate', 'birth_date', 'dob', 'date_of_birth']
}
```

---

### 7. **Range Slider** 🎚️
Slider with min/max values:

```html
<input type="range" name="volume" min="0" max="100">
<input type="range" name="rating" min="1" max="5">
```

**How it fills:**
- Sets numeric value
- Moves slider to position
- Triggers `input` and `change` events

**Example:**
```javascript
volume: {
  data: '75',  // Value between min and max
  selectors: ['volume', 'sound_level', 'audio_volume']
}
```

---

### 8. **Color Picker** 🎨
HTML5 color input:

```html
<input type="color" name="theme_color">
<input type="color" name="background">
```

**How it fills:**
- Requires hex format: `#RRGGBB`
- Example: `"#667eea"`
- Opens color picker with selected color

**Example:**
```javascript
themeColor: {
  data: '#667eea',  // Hex color code
  selectors: ['theme_color', 'color', 'bg_color', 'background_color']
}
```

---

### 9. **File Upload** 📎
File input fields:

```html
<input type="file" name="avatar">
<input type="file" name="document" multiple>
```

**How it handles:**
- ⚠️ **Cannot auto-fill** (browser security restriction)
- Highlights field with yellow border
- Logs message in console
- User must manually select files

**Note:** Chrome extensions cannot programmatically set file inputs for security reasons.

---

## ❌ NOT Supported (Hidden Fields)

### Hidden Inputs 🚫
```html
<input type="hidden" name="token">
```

**Why skipped:**
- Usually contain system values
- Should not be modified
- Could break form functionality

---

## 🎯 Special Input Types (HTML5)

These also work as text inputs:

### Time Input ⏰
```html
<input type="time" name="appointment">
```
Format: `"14:30"` (HH:MM)

### DateTime Input 📆
```html
<input type="datetime-local" name="meeting">
```
Format: `"2024-10-15T14:30"`

### Month Input 📅
```html
<input type="month" name="start_month">
```
Format: `"2024-10"`

### Week Input 📅
```html
<input type="week" name="start_week">
```
Format: `"2024-W42"`

---

## 📊 Input Type Summary

| Input Type | Supported | Auto-Fill | Notes |
|------------|-----------|-----------|-------|
| `text` | ✅ | ✅ | Standard text input |
| `email` | ✅ | ✅ | Email validation |
| `tel` | ✅ | ✅ | Phone number |
| `url` | ✅ | ✅ | Website URL |
| `password` | ✅ | ✅ | Hidden characters |
| `number` | ✅ | ✅ | Numeric only |
| `search` | ✅ | ✅ | Search box |
| `textarea` | ✅ | ✅ | Multi-line text |
| `select` | ✅ | ✅ | Dropdown menu |
| `checkbox` | ✅ | ✅ | Check/uncheck |
| `radio` | ✅ | ✅ | Single selection |
| `date` | ✅ | ✅ | Date picker |
| `time` | ✅ | ✅ | Time picker |
| `datetime-local` | ✅ | ✅ | Date & time |
| `month` | ✅ | ✅ | Month picker |
| `week` | ✅ | ✅ | Week picker |
| `range` | ✅ | ✅ | Slider |
| `color` | ✅ | ✅ | Color picker |
| `file` | ⚠️ | ❌ | Highlights only |
| `hidden` | ❌ | ❌ | Skipped |
| `submit` | ❌ | ❌ | Skipped |
| `button` | ❌ | ❌ | Skipped |

---

## 🔧 How to Add New Field with Special Type

### Example: Adding a Date of Birth field

```javascript
// In field-mappings.js
dateOfBirth: {
  data: '1990-05-15',  // YYYY-MM-DD format
  selectors: [
    'dob', 'date_of_birth', 'birthdate', 'birth_date',
    'dateofbirth', 'birthday', 'bday'
  ]
}
```

### Example: Adding a Checkbox field

```javascript
// In field-mappings.js
agreeToTerms: {
  data: true,  // Will check the checkbox
  selectors: [
    'agree', 'agree_terms', 'accept_terms', 'terms',
    'agree_to_terms', 'accept', 'consent'
  ]
}

newsletter: {
  data: false,  // Will uncheck the checkbox
  selectors: [
    'newsletter', 'subscribe', 'subscribe_newsletter',
    'email_subscribe', 'marketing'
  ]
}
```

### Example: Adding a Color field

```javascript
// In field-mappings.js
favoriteColor: {
  data: '#667eea',  // Purple color
  selectors: [
    'favorite_color', 'color', 'theme_color',
    'preferred_color', 'fav_color'
  ]
}
```

---

## 🎮 Testing Different Input Types

### Test HTML File:
```html
<!DOCTYPE html>
<html>
<body>
  <form>
    <!-- Text inputs -->
    <input type="text" name="username">
    <input type="email" name="email">
    <input type="tel" name="phone">
    
    <!-- Checkbox -->
    <input type="checkbox" name="agree">
    
    <!-- Date -->
    <input type="date" name="birthdate">
    
    <!-- Color -->
    <input type="color" name="theme_color">
    
    <!-- Range -->
    <input type="range" name="volume" min="0" max="100">
    
    <!-- Select -->
    <select name="country">
      <option value="US">United States</option>
      <option value="UK">United Kingdom</option>
    </select>
  </form>
</body>
</html>
```

---

## 💡 Pro Tips

1. **Checkbox Values**: Use `true`/`false` for checkboxes, not text strings
2. **Date Format**: Always use `YYYY-MM-DD` for dates
3. **Color Format**: Always use `#RRGGBB` hex format
4. **File Inputs**: Extension will highlight them but can't fill them
5. **Hidden Inputs**: Automatically skipped for safety

---

## 🚀 What's Next?

Want to add support for:
- **Custom date formats**? Let me know!
- **Multiple file uploads**? Browser limitations apply
- **Dynamic field detection**? Already working!
- **Form validation bypass**? Can be added!

---

**Your extension now supports 18+ input types!** 🎉
