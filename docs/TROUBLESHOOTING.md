# 🐛 Extension Not Detecting Fields - Troubleshooting Guide

## Quick Diagnosis Steps

### Step 1: Open Debug Tool
1. Open `debug-extension.html` in Chrome
2. Wait 1-2 seconds for checks to complete
3. Look at "Extension Status" section

### Step 2: Check What Failed
The debug page will show which script didn't load:
- ❌ field-mappings.js NOT loaded
- ❌ storage-controller.js NOT loaded  
- ❌ content.js NOT loaded
- ❌ automation instance NOT created

---

## Common Issues & Fixes

### Issue 1: Extension Not Loaded at All ❌

**Symptoms:**
- All scripts show "NOT loaded"
- No console messages

**Fix:**
1. Go to `chrome://extensions/`
2. Find your extension
3. Click the **Reload** button (circular arrow icon)
4. Refresh the webpage
5. Check `debug-extension.html` again

---

### Issue 2: Scripts Load But No Fields Detected ⚠️

**Symptoms:**
- ✅ Scripts loaded
- ❌ "Found 0 fields"

**Fix:**
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for errors (red text)
4. Common errors:
   - `Cannot read property 'getAllMappings' of undefined` → Storage controller issue
   - `fieldMappings is not iterable` → Field mappings not loaded properly

---

### Issue 3: Chrome Storage Not Initialized 💾

**Symptoms:**
- Scripts load
- Error: "Cannot access chrome.storage"

**Fix:**
This happens if storage controller tries to access Chrome Storage before it's ready.

**Solution:** The storage controller needs async initialization.

Let me check and fix the content.js initialization...

---

### Issue 4: Content Script Not Injecting 🚫

**Symptoms:**
- Extension icon works
- Popup opens
- But content script doesn't load on page

**Fix:**
1. Check manifest.json permissions
2. Make sure `"matches": ["<all_urls>"]` is set
3. Try refreshing the page AFTER loading extension
4. Some pages (chrome://, file://) block content scripts

---

## Step-by-Step Debugging

### 1. Open debug-extension.html
This will show you exactly what's loaded

### 2. Click All Test Buttons
- Test Storage Controller
- Test Field Mappings  
- Scan This Page
- Try Fill Form

### 3. Check Console (F12)
Look for:
```
✅ Universal Form Automation Extension Loaded
✅ Loaded field mappings from storage controller
🔄 Scanning page for fillable fields...
```

If you see these, extension is working!

### 4. Test on Simple Page First
Use `test-simple.html` - it has only 5 fields

### 5. Then Test on ex.html
Complex pages with many fields

---

## What Should Happen

### When Page Loads:
```
Console Output:
✅ Universal Form Automation Extension Loaded
✅ Loaded field mappings from storage controller
```

### When You Click "Scan Page":
```
Console Output:
🔍 Scanning page for fields...
Found 25 fields
```

### When You Click "Fill Form":
```
Console Output:
🔄 Scanning page for fillable fields...
✅ Filled: input[name="first_name"] = "John"
✅ Filled: input[name="last_name"] = "Doe"
✅ Filled: input[name="email"] = "john.doe@example.com"
✅ Filled 25 field(s)!
```

---

## Quick Fix Commands

### Force Reload Extension:
1. `chrome://extensions/`
2. Turn OFF the extension
3. Turn it back ON
4. Refresh your webpage

### Clear Chrome Storage:
Open DevTools Console (F12) and run:
```javascript
chrome.storage.sync.clear(() => {
  console.log('Storage cleared!');
  location.reload();
});
```

### Manually Test Detection:
Open DevTools Console on any page and run:
```javascript
// Check if extension loaded
console.log(typeof automation);

// Try to get stats
if (typeof automation !== 'undefined') {
  automation.getFormStats().then(stats => {
    console.log('Stats:', stats);
  });
}

// Try to fill
if (typeof automation !== 'undefined') {
  automation.detectAndFillForm().then(result => {
    console.log('Fill result:', result);
  });
}
```

---

## Most Likely Issue

Based on your setup, the most likely issue is:

**Async initialization race condition**

The `automation` instance is created immediately, but `storageController.init()` hasn't finished yet when `detectAndFillForm()` is called.

Let me fix this now...
