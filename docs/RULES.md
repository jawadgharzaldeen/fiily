# Chrome Extension Development Rules & Best Practices (2025)

## 🎯 Core Principles

### 1. **Always Use Manifest V3**
- Manifest V2 is deprecated and will be phased out
- Service workers replace background pages
- Use `chrome.scripting` API instead of `executeScript`
- Host permissions are separate from regular permissions

### 2. **Security First**
- ✅ **DO**: Use Content Security Policy (CSP)
- ✅ **DO**: Sanitize all user inputs
- ✅ **DO**: Use HTTPS for all external requests
- ❌ **DON'T**: Use `eval()` or inline scripts
- ❌ **DON'T**: Load external JavaScript libraries
- ❌ **DON'T**: Use `innerHTML` without sanitization

### 3. **Permission Management**
- Request **minimum required permissions**
- Use optional permissions when possible
- Explain why you need each permission
- Use `activeTab` instead of `<all_urls>` when possible

---

## 📋 Manifest.json Best Practices

### Required Fields
```json
{
  "manifest_version": 3,
  "name": "Your Extension Name",
  "version": "1.0.0",
  "description": "Clear, concise description (max 132 chars)"
}
```

### Icons (REQUIRED for Chrome Web Store)
```json
"icons": {
  "16": "icons/icon16.png",
  "48": "icons/icon48.png",
  "128": "icons/icon128.png"
}
```

### Service Worker (Background Script)
```json
"background": {
  "service_worker": "background.js",
  "type": "module"  // Use ES6 modules
}
```

### Content Scripts Best Practices
```json
"content_scripts": [{
  "matches": ["https://specific-site.com/*"],  // Be specific!
  "js": ["content.js"],
  "run_at": "document_idle",  // Better performance
  "world": "ISOLATED"  // Default, keeps your code safe
}]
```

### Host Permissions (Manifest V3)
```json
"host_permissions": [
  "https://api.example.com/*"
]
```

### Permissions Guidelines
```json
"permissions": [
  "storage",        // Almost always needed
  "activeTab",      // Better than "tabs"
  "scripting"       // For dynamic content scripts
]
```

**Avoid These Unless Necessary:**
- `"tabs"` - Exposes browsing history
- `"<all_urls>"` - Too broad, use specific patterns
- `"webRequest"` - Heavy, use `declarativeNetRequest` instead
- `"cookies"` - Privacy concerns
- `"history"` - Sensitive data

---

## 🔧 Code Best Practices

### Service Worker (background.js)

#### ✅ DO: Use Event-Driven Patterns
```javascript
// Service workers should be event-driven and stateless
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension installed');
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Handle message
  sendResponse({status: 'success'});
  return true; // Keep channel open for async
});
```

#### ✅ DO: Use chrome.storage for Persistence
```javascript
// Service workers can be terminated anytime
chrome.storage.local.set({key: 'value'});
chrome.storage.local.get(['key'], (result) => {
  console.log(result.key);
});
```

#### ❌ DON'T: Use Global Variables
```javascript
// BAD: Will be lost when service worker terminates
let counter = 0;

// GOOD: Use storage
chrome.storage.local.get(['counter'], (result) => {
  let counter = result.counter || 0;
  counter++;
  chrome.storage.local.set({counter});
});
```

### Content Scripts

#### ✅ DO: Check if Element Exists
```javascript
const element = document.querySelector('#my-element');
if (element) {
  element.textContent = 'Updated';
}
```

#### ✅ DO: Use MutationObserver for Dynamic Content
```javascript
const observer = new MutationObserver((mutations) => {
  // Handle changes
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});
```

#### ✅ DO: Clean Up Listeners
```javascript
function handleMessage(request, sender, sendResponse) {
  // Handle message
}

chrome.runtime.onMessage.addListener(handleMessage);

// Clean up when needed
window.addEventListener('unload', () => {
  chrome.runtime.onMessage.removeListener(handleMessage);
});
```

#### ❌ DON'T: Modify Page JavaScript Directly
```javascript
// BAD: Can break websites
window.someGlobalVar = 'new value';

// GOOD: Use isolated world, communicate via DOM events
document.dispatchEvent(new CustomEvent('myExtensionEvent', {
  detail: {data: 'value'}
}));
```

### Message Passing

#### ✅ DO: Use Proper Error Handling
```javascript
chrome.runtime.sendMessage({action: 'getData'}, (response) => {
  if (chrome.runtime.lastError) {
    console.error(chrome.runtime.lastError.message);
    return;
  }
  console.log(response);
});
```

#### ✅ DO: Use Promises with Modern APIs
```javascript
// Wrap in promise for cleaner async/await
async function sendMessageAsync(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(response);
      }
    });
  });
}

// Usage
try {
  const response = await sendMessageAsync({action: 'getData'});
  console.log(response);
} catch (error) {
  console.error(error);
}
```

### Dynamic Script Injection (Manifest V3)

#### ✅ DO: Use chrome.scripting API
```javascript
chrome.scripting.executeScript({
  target: {tabId: tab.id},
  func: () => {
    document.body.style.backgroundColor = 'red';
  }
});

// Or inject a file
chrome.scripting.executeScript({
  target: {tabId: tab.id},
  files: ['inject.js']
});
```

---

## 🎨 UI/UX Best Practices

### Popup
- Keep popup lightweight (< 800px width)
- Load quickly (< 1 second)
- Don't use popup for long-running tasks
- Provide clear feedback for user actions

### Options Page
- Use `options_ui` instead of `options_page` for embedded style
```json
"options_ui": {
  "page": "options.html",
  "open_in_tab": false
}
```

### Notifications
```javascript
chrome.notifications.create({
  type: 'basic',
  iconUrl: 'icons/icon128.png',
  title: 'Extension Name',
  message: 'Clear, actionable message'
});
```

---

## 🚀 Performance Best Practices

### 1. **Lazy Load Resources**
```javascript
// Don't load everything at once
import('./heavy-module.js').then(module => {
  module.doSomething();
});
```

### 2. **Debounce Expensive Operations**
```javascript
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

const expensiveOperation = debounce(() => {
  // Do something expensive
}, 300);
```

### 3. **Use Efficient Selectors**
```javascript
// Fast
document.getElementById('myId');
document.querySelector('.specific > .selector');

// Slow
document.querySelectorAll('*'); // Avoid
```

### 4. **Limit Content Script Injection**
```json
// Only inject where needed
"content_scripts": [{
  "matches": ["https://specific-site.com/*"],
  "run_at": "document_idle"
}]
```

### 5. **Use declarativeNetRequest**
```javascript
// Instead of webRequest (blocking)
// Use declarativeNetRequest (non-blocking)
chrome.declarativeNetRequest.updateDynamicRules({
  removeRuleIds: [1],
  addRules: [{
    id: 1,
    priority: 1,
    action: {type: 'block'},
    condition: {urlFilter: 'example.com'}
  }]
});
```

---

## 🔒 Privacy & Data Handling

### 1. **Be Transparent**
- Create a privacy policy
- Explain data collection clearly
- Get user consent when necessary

### 2. **Minimize Data Collection**
- Only collect what you need
- Don't store sensitive data
- Clear data when no longer needed

### 3. **Use Storage Wisely**
```javascript
// chrome.storage.sync: ~100KB, synced across devices
// chrome.storage.local: ~5MB, local only
// chrome.storage.session: Lost when browser closes

// Use appropriate storage
chrome.storage.local.set({largeData: bigObject});
chrome.storage.sync.set({userPreference: 'dark'});
```

### 4. **Secure External Requests**
```javascript
// Always use HTTPS
fetch('https://api.example.com/data')
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error('Error:', error));
```

---

## 🧪 Testing Best Practices

### 1. **Test on Multiple Sites**
- Test on various websites
- Check for conflicts with other extensions
- Test in incognito mode

### 2. **Test Different Scenarios**
- Fresh install
- Update from previous version
- With/without network
- Different Chrome versions

### 3. **Use Console Effectively**
```javascript
// Different log levels
console.log('Info');
console.warn('Warning');
console.error('Error');

// Group related logs
console.group('Operation');
console.log('Step 1');
console.log('Step 2');
console.groupEnd();
```

### 4. **Error Monitoring**
```javascript
// Global error handler
self.addEventListener('error', (event) => {
  console.error('Uncaught error:', event.error);
  // Log to analytics service
});

// Unhandled promise rejections
self.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});
```

---

## 📦 Distribution & Updates

### 1. **Version Numbers**
- Follow semantic versioning: `MAJOR.MINOR.PATCH`
- `1.0.0` → `1.0.1` (bug fix)
- `1.0.0` → `1.1.0` (new feature)
- `1.0.0` → `2.0.0` (breaking change)

### 2. **Update Strategy**
```javascript
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // First install
  } else if (details.reason === 'update') {
    const previousVersion = details.previousVersion;
    // Handle migration
  }
});
```

### 3. **Chrome Web Store Requirements**
- Provide clear screenshots
- Write detailed description
- Include privacy policy link
- Respond to user reviews
- Keep extension updated

---

## 🚫 Common Pitfalls to Avoid

### 1. **Don't Use Deprecated APIs**
```javascript
// ❌ OLD (Manifest V2)
chrome.browserAction.onClicked.addListener();
chrome.tabs.executeScript();

// ✅ NEW (Manifest V3)
chrome.action.onClicked.addListener();
chrome.scripting.executeScript();
```

### 2. **Don't Block the Main Thread**
```javascript
// ❌ BAD: Synchronous, blocking
for (let i = 0; i < 1000000; i++) {
  // Heavy computation
}

// ✅ GOOD: Async, non-blocking
async function processInChunks(data) {
  for (let i = 0; i < data.length; i += 100) {
    await new Promise(resolve => setTimeout(resolve, 0));
    // Process chunk
  }
}
```

### 3. **Don't Inject Too Much CSS**
```javascript
// ❌ BAD: Heavy CSS injection
chrome.scripting.insertCSS({
  target: {tabId},
  css: '/* 1000 lines of CSS */'
});

// ✅ GOOD: Inject only what's needed
chrome.scripting.insertCSS({
  target: {tabId},
  files: ['minimal.css']
});
```

### 4. **Don't Ignore Memory Leaks**
```javascript
// ❌ BAD: Creating listeners repeatedly
setInterval(() => {
  chrome.runtime.onMessage.addListener(handler); // Leak!
}, 1000);

// ✅ GOOD: Add listener once
chrome.runtime.onMessage.addListener(handler);
```

---

## 📚 Modern JavaScript Practices (2025)

### Use ES6+ Features
```javascript
// Destructuring
const {data, status} = response;

// Arrow functions
const double = x => x * 2;

// Async/await
async function fetchData() {
  try {
    const response = await fetch(url);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(error);
  }
}

// Optional chaining
const value = obj?.prop?.nestedProp;

// Nullish coalescing
const result = value ?? 'default';

// Template literals
const message = `Hello, ${name}!`;
```

### Use Modern Array Methods
```javascript
// map, filter, reduce
const doubled = numbers.map(n => n * 2);
const evens = numbers.filter(n => n % 2 === 0);
const sum = numbers.reduce((acc, n) => acc + n, 0);

// find, some, every
const found = items.find(item => item.id === 5);
const hasActive = items.some(item => item.active);
const allValid = items.every(item => item.valid);
```

---

## 🔍 Debugging Tools

### Chrome Extension DevTools
1. **Inspect Service Worker**: `chrome://extensions/` → "Inspect views: service worker"
2. **View Background Console**: Click service worker link
3. **Inspect Popup**: Right-click popup → Inspect
4. **Content Script Console**: F12 on the webpage

### Useful Chrome URLs
- `chrome://extensions/` - Manage extensions
- `chrome://inspect/#extensions` - Debug extensions
- `chrome://serviceworker-internals/` - Service worker info

---

## ✅ Pre-Release Checklist

- [ ] Test on multiple websites
- [ ] Test all permissions
- [ ] Check for console errors
- [ ] Test in incognito mode
- [ ] Verify all icons are present
- [ ] Update version number
- [ ] Write clear release notes
- [ ] Test update process
- [ ] Review privacy policy
- [ ] Check all external links
- [ ] Minify code (optional)
- [ ] Remove console.logs from production
- [ ] Test on different Chrome versions

---

## 📖 Essential Resources

### Official Documentation
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [API Reference](https://developer.chrome.com/docs/extensions/reference/)

### Community
- [Stack Overflow](https://stackoverflow.com/questions/tagged/google-chrome-extension)
- [Chrome Extension Google Group](https://groups.google.com/a/chromium.org/g/chromium-extensions)
- [Reddit r/chrome_extensions](https://reddit.com/r/chrome_extensions)

### Tools
- [Extension Reloader](https://chrome.google.com/webstore/detail/extensions-reloader/)
- [Chrome Extension Source Viewer](https://chrome.google.com/webstore/detail/chrome-extension-source-v/)

---

## 🎯 Summary: Top 10 Rules

1. **Always use Manifest V3**
2. **Request minimum permissions only**
3. **Never use eval() or inline scripts**
4. **Service workers must be stateless**
5. **Always handle chrome.runtime.lastError**
6. **Use activeTab instead of all_urls when possible**
7. **Sanitize all user inputs**
8. **Test on multiple websites**
9. **Use chrome.storage for persistence**
10. **Follow semantic versioning**

---

*Last Updated: October 2025*
*Keep this file updated as Chrome extension APIs evolve*
