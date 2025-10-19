# Quick Reference: Dynamic City Loading

## 🚀 Quick Start

### Enable Dynamic Cities for a State
```javascript
stateName: {
  enabled: true,           // Enable the state
  useDynamicCities: true,  // Use JSON data
  cityIndex: 0,            // Which city (0 = first)
  cascade: [...]
}
```

---

## 📋 Common Commands

### Find Cities
```javascript
// Get all cities
const cities = usaCitiesLoader.getCleanCityNames('California');

// Count cities
const count = usaCitiesLoader.getCityCount('California');

// Search cities
const results = usaCitiesLoader.searchCities('California', 'los');

// Get first 10 cities
const major = usaCitiesLoader.getMajorCities('California', 10);

// Random city
const random = usaCitiesLoader.getRandomCity('California');
```

### Find Index
```javascript
const cities = usaCitiesLoader.getCleanCityNames('Texas');
const index = cities.indexOf('Houston');  // Find Houston's position
```

---

## 📊 Top 10 States by City Count

| State | Cities |
|-------|--------|
| Pennsylvania | 1,888 |
| Texas | 1,860 |
| California | 1,611 |
| Illinois | 1,466 |
| New York | 1,293 |
| Ohio | 1,265 |
| Missouri | 1,082 |
| Iowa | 1,028 |
| Florida | 955 |
| Minnesota | 913 |

---

## 🔧 Configuration Properties

| Property | Type | Description | Example |
|----------|------|-------------|---------|
| `enabled` | boolean | Enable/disable state | `true` |
| `useDynamicCities` | boolean | Use JSON data | `true` |
| `cityIndex` | number | Which city (0-based) | `0`, `5`, `99` |
| `cascade` | array | Dropdown levels | See config |

---

## 💡 Common Use Cases

### Use First City (Default)
```javascript
cityIndex: 0
```

### Use 10th City
```javascript
cityIndex: 9  // Remember: 0-based indexing
```

### Use Last City
```javascript
const cities = usaCitiesLoader.getCleanCityNames('California');
cityIndex: cities.length - 1
```

### Use Specific City
```javascript
// 1. Find the city
const cities = usaCitiesLoader.getCleanCityNames('Texas');
const houston = cities.indexOf('Houston');

// 2. Set cityIndex
cityIndex: houston
```

---

## 🐛 Troubleshooting Quick Fixes

| Problem | Solution |
|---------|----------|
| Cities not loading | Check `usa_states_cities.json` exists |
| Wrong city | Verify `cityIndex` (starts at 0) |
| State not working | Check `enabled: true` and `useDynamicCities: true` |
| No cities found | Use full state name (not abbreviation) |

---

## 📁 File Locations

```
extension/
├── usa_states_cities.json     ← City data (JSON)
├── usa-cities-loader.js       ← Loader class
├── input-types-config.js      ← State configs
├── content.js                 ← Form automation
└── docs/
    └── DYNAMIC-CITY-LOADING.md ← Full documentation
```

---

## ⚡ Quick Test

1. Enable California (already enabled)
2. Load any form with City dropdown
3. Click extension icon
4. Watch it auto-fill with first city!

---

## 📚 More Help

- Full docs: [DYNAMIC-CITY-LOADING.md](DYNAMIC-CITY-LOADING.md)
- All states: [ALL-STATES-CITIES.md](ALL-STATES-CITIES.md)
- Cascading dropdowns: [CASCADING-DROPDOWNS.md](CASCADING-DROPDOWNS.md)

---

*Quick reference card - Print or save for easy access!*
