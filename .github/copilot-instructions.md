# Universal Form Auto-Filler – Copilot Guide# Universal Form Auto-Filler – Copilot Guide



## Architecture Overview## Architecture Overview

- Manifest v3 app (`manifest.json`) wires a single background worker, popup, options UI, and a stack of content scripts injected on every page.- Manifest v3 app (`manifest.json`) wires a single background worker, popup, options UI, and a stack of content scripts injected on every page.

- Content script order matters: `field-mappings.js` → `input-types-config.js` → `storage-controller.js` → `content.js` (FormAutomation consumes globals from the preceding files).- Content script order matters: `field-mappings.js` → `input-types-config.js` → `storage-controller.js` → `content.js` (FormAutomation consumes globals from the preceding files).

- `content.js` hosts the `FormAutomation` class; it coordinates data loading, field detection, and runtime messaging from the popup.- `content.js` hosts the `FormAutomation` class; it coordinates data loading, field detection, and runtime messaging from the popup.

- `storage-controller.js` creates a global `storageController` that abstracts Chrome storage reads/writes and provides 30+ helpers for both field mappings and input type configs.- `storage-controller.js` creates a global `storageController` that abstracts Chrome storage reads/writes and provides 30+ helpers for both field mappings and input type configs.



## Data & Config Flow## Data & Config Flow

- Default data lives in `field-mappings.js` (200+ selectors) and `input-types-config.js` (34 input categories); never mutate these files directly for user data—use `storageController` APIs so changes persist in `chrome.storage.local`.- Default data lives in `field-mappings.js` (200+ selectors) and `input-types-config.js` (34 input categories); never mutate these files directly for user data—use `storageController` APIs so changes persist in `chrome.storage.local`.

- Big payloads are stored under `fieldMappingsData` and `inputTypesConfig` keys in **local** storage (sync limits were exceeded previously); keep using the controller instead of direct `chrome.storage.*` calls unless you are touching the legacy `formConfig` options flow.- Big payloads are stored under `fieldMappingsData` and `inputTypesConfig` keys in **local** storage (sync limits were exceeded previously); keep using the controller instead of direct `chrome.storage.*` calls unless you are touching the legacy `formConfig` options flow.



## UI Surfaces & Messaging## UI Surfaces & Messaging

- `popup.js` sends `fillForm` and `getFormStats` messages to active tabs; if you add new actions, extend both the popup dispatcher and the `chrome.runtime.onMessage` handler in `content.js`.- `popup.js` sends `fillForm` and `getFormStats` messages to active tabs; if you add new actions, extend both the popup dispatcher and the `chrome.runtime.onMessage` handler in `content.js`.

- `options.html`/`options.js` maintain the legacy `formConfig` object in `chrome.storage.sync`; treat it as a separate concern from the universal mappings system.- `options.html`/`options.js` maintain the legacy `formConfig` object in `chrome.storage.sync`; treat it as a separate concern from the universal mappings system.

- `storage-manager.html` + `storage-manager.js` expose an admin console for mappings/input types (search, edit, import/export, stats); rely on modal flows and expect `storageController` methods to resolve promises.- `storage-manager.html` + `storage-manager.js` expose an admin console for mappings/input types (search, edit, import/export, stats); rely on modal flows and expect `storageController` methods to resolve promises.

- `unified-options.js` mirrors many form fields to mapping keys by DOM id (for example, an element with `id="firstName"` maps to `mappings.firstName.data`); keep IDs in sync when introducing new fields.- `unified-options.js` mirrors many form fields to mapping keys by DOM id (for example, an element with `id="firstName"` maps to `mappings.firstName.data`); keep IDs in sync when introducing new fields.



## Automation Patterns## Automation Patterns

- `FormAutomation.fillAllFieldsOnPage()` loops through each mapping, testing selector variants for inputs, textareas, and selects; respect the existing short-circuit logic so first successful selector exits the loop.- `FormAutomation.fillAllFieldsOnPage()` loops through each mapping, testing selector variants for inputs, textareas, and selects; respect the existing short-circuit logic so first successful selector exits the loop.

- Checkbox/radio/date/range/color/file handlers live on FormAutomation as dedicated helpers—extend these instead of inlining new type checks in the main loop.- Checkbox/radio/date/range/color/file handlers live on FormAutomation as dedicated helpers—extend these instead of inlining new type checks in the main loop.

- Logging is intentionally verbose (emoji-prefixed) for debugging in the page console—preserve this style for traceability.- Cascading fills use `FormAutomation.fillCascadingDropdowns()` and the `cascadingDropdownsController`; when adding new cascades provide selectors and optional `waitForLoad` delays, and consider dynamic city indices.

- Logging is intentionally verbose (emoji-prefixed) for debugging in the page console—preserve this style for traceability.

## Developer Workflow

- Install/update the extension via `chrome://extensions` → "Load unpacked" pointing at the repo root; hit the reload button after each code change.## Developer Workflow

- Use `docs/ex.html` as a deterministic test bed—open it in Chrome, then trigger the popup's scan/fill actions.- Install/update the extension via `chrome://extensions` → “Load unpacked” pointing at the repo root; hit the reload button after each code change.

- When adjusting data sets, prefer the Storage Manager or unified options UI; manual edits to the JSON defaults are not recommended.- Use `docs/ex.html` or `docs/usa.html` as deterministic test beds—open them in Chrome, then trigger the popup’s scan/fill actions.

- When adjusting data sets, prefer the Storage Manager or unified options UI; manual edits to the JSON defaults require a rebuild or `update_config.py` automation.

## Conventions & Gotchas- Python utilities (`process_usa_locations.py`, `census_states_cities.py`, `update_config.py`) regenerate location assets; run them from the repo root in PowerShell and commit both the script output and updated configs.

- All scripts assume they run in an isolated world—avoid touching page globals directly unless properly guarded.

- Keep asynchronous Chrome APIs wrapped in promises (as in `storage-controller.js`) to maintain the `async/await` flow across the codebase.## Conventions & Gotchas

- Don't downgrade storage back to `chrome.storage.sync`; payload size triggers errors and was the original reason for the controller refactor.- All scripts assume they run in an isolated world—avoid touching page globals directly unless guarded (see the `typeof usaCitiesLoader !== 'undefined'` checks).

- When adding new resources, remember to whitelist them under `web_accessible_resources` or the relevant manifest section so content scripts can fetch them.- Keep asynchronous Chrome APIs wrapped in promises (as in `storage-controller.js`) to maintain the `async/await` flow across the codebase.

- Don’t downgrade storage back to `chrome.storage.sync`; payload size triggers errors and was the original reason for the controller refactor.

## Reference Docs- When adding new resources, remember to whitelist them under `web_accessible_resources` or the relevant manifest section so content scripts can fetch them.

- `docs/START-HERE.md` covers onboarding, while `docs/RULES.md` lays out Manifest V3 and security expectations.

- `docs/STORAGE-CONTROLLER-INTEGRATION.md` describes every storage helper; consult it before extending the API.## Reference Docs

- `LOCATION-FEATURES-REMOVED.md` documents the removal of location/cascading dropdown features—review it if considering location functionality.- `docs/START-HERE.md` covers onboarding, while `docs/RULES.md` lays out Manifest V3 and security expectations.

- `docs/STORAGE-CONTROLLER-INTEGRATION.md` describes every storage helper; consult it before extending the API.
- `docs/DYNAMIC-CITY-LOADING.md` explains the city data workflow and how `cityIndex` is intended to operate.
- `USA-LOCATIONS-QUICK-START.md` and `LOCATION-FEATURES-REMOVED.md` document recent changes to the location stack—review them prior to reintroducing location features.
 