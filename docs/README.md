# 🤖 Form Auto-Filler Pro - Chrome Extension

Automatically fill form fields with pre-configured data. Save time on repetitive form filling tasks!

## ✨ Features

- **🎯 Smart Form Detection** - Automatically detects supported forms on any page
- **⚡ One-Click Filling** - Fill entire forms with a single click
- **🎨 Human-Like Typing** - Optional typing animation to mimic human behavior
- **⚙️ Fully Configurable** - Customize all form data through settings page
- **💾 Export/Import** - Save and share configurations
- **🔍 Form Scanner** - See which forms are detected on current page
- **🎯 Multi-Form Support** - Supports multiple form types

## 📦 Project Structure

```
├── manifest.json       # Extension configuration (Manifest V3)
├── popup.html         # Extension popup UI
├── popup.css          # Popup styles
├── popup.js           # Popup script
├── background.js      # Background service worker
├── content.js         # Form automation logic
├── config.js          # Default configuration
├── options.html       # Settings page
├── options.js         # Settings page script
├── ex.html           # Sample forms for testing
├── icons/            # Extension icons
├── README.md         # This file
├── RULES.md          # Best practices guide
└── QUICKSTART.md     # Quick start guide
```

## 🚀 Quick Start

### 1. Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select this folder (`c:\Users\jawad\Desktop\1`)
5. Extension loaded! ✅

### 2. Configure Your Data

1. Click extension icon in toolbar
2. Click "⚙️ Settings"
3. Fill in your default data
4. Click "💾 Save Settings"

### 3. Test It Out

1. Open `ex.html` in Chrome (included in this folder)
2. Click extension icon
3. Click "✨ Fill Form Automatically"
4. Watch the magic happen! 🎉

For detailed instructions, see [QUICKSTART.md](QUICKSTART.md)

### Development Workflow

1. Make changes to your files
2. Go to `chrome://extensions/`
3. Click the refresh icon on your extension card
4. Test your changes

### Key Files

- **manifest.json**: Main configuration file (required)
- **popup.html/js/css**: UI that appears when clicking the extension icon
- **background.js**: Runs in the background, handles events
- **content.js**: Injected into web pages, can modify page content

### Common Tasks

#### Add more permissions
Edit `manifest.json` and add to the `permissions` array:
```json
"permissions": [
  "storage",
  "activeTab",
  "tabs",
  "cookies"
]
```

#### Add options page
1. Create `options.html` and `options.js`
2. Add to `manifest.json`:
```json
"options_page": "options.html"
```

#### Inject CSS
Add to `manifest.json` content_scripts:
```json
"css": ["styles.css"]
```

### Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Guide](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [API Reference](https://developer.chrome.com/docs/extensions/reference/)

### Notes

- You need icon files in the `icons/` folder (16x16, 48x48, 128x128 PNG)
- Use DevTools Console to debug (F12)
- Background script logs appear in extension's service worker console
- Content script logs appear in the page's console

### TODO

- [ ] Add actual icon images to `icons/` folder
- [ ] Customize extension name and description
- [ ] Add your custom functionality
- [ ] Test on different websites
- [ ] Prepare for Chrome Web Store (optional)
