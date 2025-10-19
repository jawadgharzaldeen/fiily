# 🚀 Universal Form Auto-Filler - Chrome Extension# 🤖 Form Auto-Filler Pro - Chrome Extension



> Automatically fill any form field with smart detection and pre-configured data. Save time on repetitive form filling!Automatically fill form fields with pre-configured data. Save time on repetitive form filling tasks!



---## ✨ Features



## 📁 Quick Links- **🎯 Smart Form Detection** - Automatically detects supported forms on any page

- **⚡ One-Click Filling** - Fill entire forms with a single click

### 🎯 **Get Started**- **🎨 Human-Like Typing** - Optional typing animation to mimic human behavior

- **[START HERE](docs/START-HERE.md)** - Complete getting started guide- **⚙️ Fully Configurable** - Customize all form data through settings page

- **[Quick Start](docs/QUICKSTART.md)** - 5-minute setup- **💾 Export/Import** - Save and share configurations

- **[Setup Instructions](docs/SETUP.md)** - Detailed installation- **🔍 Form Scanner** - See which forms are detected on current page

- **🎯 Multi-Form Support** - Supports multiple form types

### 📚 **Documentation**

- **[Documentation Index](docs/INDEX.md)** - All documentation organized by topic## 📦 Project Structure

- **[Visual Guide](docs/VISUAL-GUIDE.md)** - Screenshots and visual walkthrough

- **[Universal System Guide](docs/UNIVERSAL-SYSTEM-GUIDE.md)** - How the system works```

- **[Rules & Architecture](docs/RULES.md)** - Extension architecture and design├── manifest.json       # Extension configuration (Manifest V3)

├── popup.html         # Extension popup UI

### 🔧 **Configuration**├── popup.css          # Popup styles

- **[Input Types Reference](docs/INPUT-TYPES-REFERENCE.md)** - All 34 configurable input types├── popup.js           # Popup script

- **[Input Types System](docs/INPUT-TYPES-SYSTEM-SUMMARY.md)** - How to configure inputs├── background.js      # Background service worker

- **[Storage Controller Integration](docs/STORAGE-CONTROLLER-INTEGRATION.md)** - Centralized data management├── content.js         # Form automation logic

- **[How Storage Controller Works](docs/HOW-STORAGE-CONTROLLER-WORKS.md)** - Technical deep dive├── config.js          # Default configuration

├── options.html       # Settings page

### 🐛 **Troubleshooting & Testing**├── options.js         # Settings page script

- **[Testing Guide](docs/TESTING.md)** - How to test the extension├── ex.html           # Sample forms for testing

- **[Troubleshooting](docs/TROUBLESHOOTING.md)** - Common issues and solutions├── icons/            # Extension icons

├── README.md         # This file

### 📝 **Release Notes**├── RULES.md          # Best practices guide

- **[Project Complete](docs/PROJECT-COMPLETE.md)** - Final project status└── QUICKSTART.md     # Quick start guide

- **[Animation Removal Summary](docs/ANIMATION-REMOVAL-SUMMARY.md)** - Instant filling implementation```

- **[First Form Fix](docs/FIRST-FORM-FIX.md)** - Initial form field fixes

- **[Fix Summary](docs/FIX-SUMMARY.md)** - All fixes and improvements## 🚀 Quick Start



---### 1. Load Extension in Chrome



## ⚡ Features1. Open Chrome and go to `chrome://extensions/`

2. Enable "Developer mode" (toggle in top right)

✅ **Universal Field Detection** - Automatically detects 200+ field variations  3. Click "Load unpacked"

✅ **34 Input Types** - Supports text, checkboxes, dropdowns, dates, colors, ranges, and more  4. Select this folder (`c:\Users\jawad\Desktop\1`)

✅ **Instant Filling** - No animations or delays, fills forms in < 1 second  5. Extension loaded! ✅

✅ **Smart Selectors** - Matches fields using name, id, class, placeholder, and more  

✅ **Visual Configuration** - Easy-to-use UI for managing field data  ### 2. Configure Your Data

✅ **Storage Controller** - Centralized data management with 30+ methods  

✅ **Chrome Sync** - Settings sync across devices automatically  1. Click extension icon in toolbar

✅ **Export/Import** - Backup and restore your configurations  2. Click "⚙️ Settings"

3. Fill in your default data

---4. Click "💾 Save Settings"



## 🎯 Quick Start### 3. Test It Out



### 1. Load Extension1. Open `ex.html` in Chrome (included in this folder)

1. Open Chrome and go to `chrome://extensions/`2. Click extension icon

2. Enable "Developer mode" (top right)3. Click "✨ Fill Form Automatically"

3. Click "Load unpacked"4. Watch the magic happen! 🎉

4. Select the extension folder: `c:\Users\jawad\Desktop\1`

For detailed instructions, see [QUICKSTART.md](QUICKSTART.md)

### 2. Configure Data

1. Click extension icon → "Settings"### Development Workflow

2. Edit field values (name, email, phone, etc.)

3. Click "Save All Settings"1. Make changes to your files

2. Go to `chrome://extensions/`

### 3. Fill Forms3. Click the refresh icon on your extension card

1. Navigate to any form page4. Test your changes

2. Click extension icon

3. Click "Auto-Fill Form" button### Key Files

4. ✅ Done! All fields filled instantly

- **manifest.json**: Main configuration file (required)

---- **popup.html/js/css**: UI that appears when clicking the extension icon

- **background.js**: Runs in the background, handles events

## 📂 Project Structure- **content.js**: Injected into web pages, can modify page content



```### Common Tasks

c:\Users\jawad\Desktop\1\

├── 📄 manifest.json              # Extension configuration#### Add more permissions

├── 📄 popup.html/js/css          # Extension popup UIEdit `manifest.json` and add to the `permissions` array:

├── 📄 options.html/js/css        # Settings page```json

├── 📄 background.js              # Background service worker"permissions": [

├── 📄 content.js                 # Form automation logic  "storage",

├── 📄 field-mappings.js          # Text field configurations (200+ selectors)  "activeTab",

├── 📄 input-types-config.js      # Input types configurations (34 types)  "tabs",

├── 📄 storage-controller.js      # Centralized data management (30+ methods)  "cookies"

├── 📄 input-types-options.html   # Advanced input types UI]

├── 📄 input-types-options.js     # Input types UI logic```

├── 📁 icons/                     # Extension icons

└── 📁 docs/                      # 📚 ALL DOCUMENTATION#### Add options page

    ├── START-HERE.md             # ⭐ Start here!1. Create `options.html` and `options.js`

    ├── INDEX.md                  # Documentation index2. Add to `manifest.json`:

    ├── QUICKSTART.md             # Quick setup guide```json

    ├── SETUP.md                  # Detailed setup"options_page": "options.html"

    ├── VISUAL-GUIDE.md           # Visual walkthrough```

    ├── UNIVERSAL-SYSTEM-GUIDE.md # System architecture

    ├── INPUT-TYPES-REFERENCE.md  # Input types reference#### Inject CSS

    ├── STORAGE-CONTROLLER-INTEGRATION.md # Storage guideAdd to `manifest.json` content_scripts:

    ├── HOW-STORAGE-CONTROLLER-WORKS.md   # Technical details```json

    ├── TESTING.md                # Testing instructions"css": ["styles.css"]

    ├── TROUBLESHOOTING.md        # Common issues```

    └── ... more docs

```### Resources



---- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)

- [Manifest V3 Guide](https://developer.chrome.com/docs/extensions/mv3/intro/)

## 🎨 Supported Field Types- [API Reference](https://developer.chrome.com/docs/extensions/reference/)



### Text Fields (25+ categories)### Notes

- Personal: First Name, Last Name, Full Name, Email, Phone, Mobile

- Professional: Company, Job Title, Department, Employee ID- You need icon files in the `icons/` folder (16x16, 48x48, 128x128 PNG)

- Location: Street Address, City, State, ZIP, Country- Use DevTools Console to debug (F12)

- Identity: Username, Password, SSN, DOB, Age, Gender- Background script logs appear in extension's service worker console

- Social: Website, LinkedIn, Twitter, Facebook, Instagram, GitHub- Content script logs appear in the page's console

- Content: Title, Description, Message, Comments, Notes, Bio

- And more...### TODO



### Input Types (34 types in 10 categories)- [ ] Add actual icon images to `icons/` folder

- ✅ **Checkboxes** (5) - Newsletter, Terms, Notifications, Marketing, Remember Me- [ ] Customize extension name and description

- 🔘 **Radio Buttons** (3) - Gender, Contact Preference, Subscription Plan- [ ] Add your custom functionality

- 📋 **Select Dropdowns** (5) - Country, Language, State, Title, Industry- [ ] Test on different websites

- 📅 **Date & Time** (5) - Birth Date, Start Date, Event Date, Event Time, Appointment- [ ] Prepare for Chrome Web Store (optional)

- 🎨 **Color Pickers** (2) - Favorite Color, Brand Color
- 📊 **Range Sliders** (4) - Age, Experience, Budget, Satisfaction
- 🔢 **Number Inputs** (3) - Quantity, Price, Discount
- 📆 **Month Pickers** (2) - Start Month, Expiry Month
- 📅 **Week Pickers** (1) - Preferred Week
- 📎 **File Uploads** (4) - Profile Picture, Resume, Documents, Attachments

---

## 🔧 Configuration

### Field Mappings
Configure text field values in **Settings** (`options.html`):
- Edit any field value
- Save to Chrome Storage Sync
- Instant updates across all tabs

### Input Types
Configure advanced inputs in **Advanced Settings** (`input-types-options.html`):
- 8 tabbed categories
- Visual previews for colors/ranges
- Save/Reset/Export/Import functionality
- Statistics dashboard

### Storage Controller
All data managed through centralized `StorageController`:
- 30+ methods for CRUD operations
- Automatic Chrome Storage Sync
- Error handling and validation
- Export/Import capabilities

---

## 🧪 Testing

### Quick Test
```javascript
// Open DevTools Console on any page
console.log(automation);
console.log(storageController);

// Fill all fields
await automation.detectAndFillForm();
```

See **[TESTING.md](docs/TESTING.md)** for comprehensive testing instructions.

---

## 🐛 Troubleshooting

### Common Issues

**Extension not loading?**
- Check `chrome://extensions/` for errors
- Reload extension after changes
- Check console for error messages

**Fields not filling?**
- Open DevTools Console
- Look for `✅ Filled: ...` messages
- Check if field selectors match your form

**Data not saving?**
- Verify Chrome Storage permissions
- Check console for storage errors
- Try export/import as backup

See **[TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)** for detailed solutions.

---

## 📖 Full Documentation

**All documentation is located in the [`docs/`](docs/) folder.**

Start with **[docs/START-HERE.md](docs/START-HERE.md)** or browse the **[docs/INDEX.md](docs/INDEX.md)**.

---

## 🎯 Architecture

### Content Scripts Loading Order
```
1. field-mappings.js       → FIELD_MAPPINGS (200+ selectors)
2. input-types-config.js   → INPUT_TYPES_CONFIG (34 types)
3. storage-controller.js   → StorageController + global instance
4. content.js              → FormAutomation (uses all above)
```

### Data Flow
```
Chrome Storage Sync
    ↓
StorageController (centralized)
    ├── Field Mappings (text fields)
    └── Input Types (checkboxes, dropdowns, etc.)
    ↓
content.js (form filling logic)
```

See **[docs/RULES.md](docs/RULES.md)** for complete architecture.

---

## 🚀 Key Features

### 1. Universal Detection
- Matches fields by `name`, `id`, `class`, `placeholder`, `aria-label`
- Supports 200+ selector variations per field
- Smart fallbacks for unknown fields

### 2. Instant Filling
- No animations or typing effects
- Fills all fields in < 1 second
- Triggers proper events for frameworks

### 3. Centralized Management
- `StorageController` class with 30+ methods
- Single source of truth for all data
- Automatic Chrome Storage Sync

### 4. Visual Configuration
- Tabbed UI for easy navigation
- Live previews for colors and ranges
- Statistics and validation
- Export/Import functionality

---

## 📝 Version History

- **v1.2.0** - Unified Settings Interface (Current)
  - Merged options and storage manager into single settings page
  - Added comprehensive dashboard with statistics
  - Improved UI/UX with modern gradient design
  - Enhanced import/export functionality
  - Added field search and filtering
  - Consolidated all settings management

- **v1.1.0** - Enhanced Popup Actions
  - Added 6 action buttons (Auto-Select, Auto-Check, Auto-Radio, Clear Form, Focus First, Click Submit)
  - Removed location features (address, city, state, country, zipCode)
  - Improved form automation capabilities

- **v1.0.0** - Initial release
  - Universal field detection (200+ selectors)
  - 34 configurable input types
  - Storage controller integration
  - Instant form filling
  - Visual configuration UI
  - Chrome Storage Sync
  - Export/Import functionality

---

## 📄 License

Chrome Extension for personal use.

---

## 🎉 Credits

Built with ❤️ using:
- Chrome Extension Manifest V3
- JavaScript ES6+ (Classes, Async/Await, Promises)
- Chrome Storage Sync API
- Universal field detection system
- StorageController architecture

---

## 📞 Support

For issues, questions, or feature requests, see:
- **[TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)** - Common issues
- **[TESTING.md](docs/TESTING.md)** - Testing guide
- **[HOW-STORAGE-CONTROLLER-WORKS.md](docs/HOW-STORAGE-CONTROLLER-WORKS.md)** - Technical details

---

**🎯 Ready to start? Open [docs/START-HERE.md](docs/START-HERE.md) now!**
