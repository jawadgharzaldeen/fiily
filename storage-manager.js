// Enhanced Storage Manager - Manage Field Mappings and Input Types

// Initialize SafeDOM
let safeDOM = null;

document.addEventListener('DOMContentLoaded', async function () {
  // Initialize SafeDOM first
  try {
    // eslint-disable-next-line no-undef
    safeDOM = new SafeDOM();
    console.log('✅ SafeDOM initialized in Storage Manager');
  } catch (error) {
    console.error('❌ Failed to initialize SafeDOM:', error);
    alert('Security module failed to load. Please reload the page.');
    return;
  }

  const storage = storageController;
  await storage.init();

  // Utility: Show status message
  function showStatus(msg, type = 'success') {
    const el = document.getElementById('statusMessage');
    el.textContent = msg;
    el.className = `status-message ${type} show`;
    setTimeout(() => el.classList.remove('show'), 5000);
  }

  // Utility: Download JSON
  function downloadJSON(data, filename) {
    const jsonString = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Tab switching
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
      this.classList.add('active');
      document.getElementById(this.dataset.tab).classList.add('active');

      if (this.dataset.tab === 'fieldMappings') {
        loadFields();
      } else if (this.dataset.tab === 'inputTypes') {
        loadInputTypes();
      } else if (this.dataset.tab === 'statistics') {
        loadStats();
      }
    });
  });

  // FIELD MAPPINGS
  async function loadFields(filter = '', patternFilter = '') {
    const list = document.getElementById('fieldList');
    const mappings = await storage.getAllMappings();
    safeDOM.clear(list); // XSS-safe clear

    for (const [key, cfg] of Object.entries(mappings)) {
      const valueText = cfg.data || '(empty)';
      const hasOptions = cfg.availableOptions && cfg.availableOptions.count > 0;
      const pattern = hasOptions ? cfg.availableOptions.detectedPattern : null;

      // Apply filters
      if (
        filter &&
        !key.toLowerCase().includes(filter.toLowerCase()) &&
        !String(valueText).toLowerCase().includes(filter.toLowerCase())
      ) {
        continue;
      }

      if (patternFilter === 'has-options' && !hasOptions) {
        continue;
      }
      if (patternFilter && patternFilter !== 'has-options' && pattern !== patternFilter) {
        continue;
      }

      const item = document.createElement('div');
      item.className = 'field-item';
      item.dataset.fieldKey = key;

      const info = document.createElement('div');
      info.className = 'field-info';

      const name = document.createElement('div');
      name.className = 'field-name';
      name.textContent = key;

      // Add badges for options and patterns
      if (hasOptions) {
        const optionsBadge = document.createElement('span');
        optionsBadge.className = 'has-options-badge';
        optionsBadge.textContent = `${cfg.availableOptions.count} options`;
        name.appendChild(optionsBadge);

        if (pattern) {
          const patternBadge = document.createElement('span');
          patternBadge.className = `pattern-badge pattern-${pattern}`;
          patternBadge.innerHTML = `${getPatternIcon(pattern)} ${formatPattern(pattern)}`;
          name.appendChild(patternBadge);
        }

        // Add toggle button for options preview
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'toggle-options-btn';
        toggleBtn.textContent = 'Show Options';
        toggleBtn.onclick = function (e) {
          e.stopPropagation();
          const preview = item.querySelector('.options-preview');
          const isShown = preview.classList.contains('show');
          preview.classList.toggle('show');
          this.textContent = isShown ? 'Show Options' : 'Hide Options';
          item.classList.toggle('expanded');
        };
        name.appendChild(toggleBtn);
      }

      const value = document.createElement('div');
      value.className = 'field-value';
      value.textContent = valueText;

      info.appendChild(name);
      info.appendChild(value);

      // Add options preview (hidden by default)
      if (hasOptions) {
        const optionsPreview = document.createElement('div');
        optionsPreview.className = 'options-preview';

        const previewTitle = document.createElement('div');
        previewTitle.style.fontWeight = '600';
        previewTitle.style.marginBottom = '5px';
        previewTitle.textContent = `Available Options (${cfg.availableOptions.type.toUpperCase()}):`;
        optionsPreview.appendChild(previewTitle);

        // Show first 10 options as tags
        const optionsToShow = Math.min(10, cfg.availableOptions.values.length);
        for (let i = 0; i < optionsToShow; i++) {
          const tag = document.createElement('span');
          tag.className = 'option-tag';
          tag.textContent = cfg.availableOptions.labels[i] || cfg.availableOptions.values[i];
          optionsPreview.appendChild(tag);
        }

        if (cfg.availableOptions.values.length > 10) {
          const more = document.createElement('span');
          more.className = 'option-tag';
          more.style.background = '#f5f5f5';
          more.style.color = '#666';
          more.textContent = `+${cfg.availableOptions.values.length - 10} more`;
          optionsPreview.appendChild(more);
        }

        info.appendChild(optionsPreview);
      }

      const button = document.createElement('button');
      button.className = 'btn btn-primary btn-small edit-field-btn';
      button.dataset.fieldKey = key;
      button.textContent = '✏️ Edit';

      item.appendChild(info);
      item.appendChild(button);

      list.appendChild(item);
    }
    if (!list.children.length) {
      const emptyState = document.createElement('div');
      emptyState.style.cssText = 'padding:20px;text-align:center;color:#999';
      emptyState.textContent = 'No fields match the filter';
      list.appendChild(emptyState);
    }
  }

  // Helper functions for pattern display
  function getPatternIcon(pattern) {
    const icons = {
      'country-codes': '🌍',
      months: '📅',
      years: '🗓️',
      'card-types': '💳',
      titles: '👤',
      gender: '⚧',
      'account-type': '🏢',
      'contact-method': '📞',
      'yes-no': '✓',
      newsletter: '📧',
      terms: '📜',
      privacy: '🔒',
      'remember-me': '🔐'
    };
    return icons[pattern] || '🔖';
  }

  function formatPattern(pattern) {
    return pattern
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  // Add new field button
  document.getElementById('addNewFieldBtn').addEventListener('click', () => {
    document.getElementById('fieldModalHeader').textContent = '➕ Add New Field';
    document.getElementById('editFieldName').value = '';
    document.getElementById('editFieldName').removeAttribute('readonly');
    document.getElementById('editFieldValue').value = '';
    document.getElementById('editFieldSelectors').value = '';
    document.getElementById('editFieldSelectors').removeAttribute('readonly');
    document.getElementById('saveFieldBtn').textContent = '➕ Add Field';
    document.getElementById('editFieldModal').classList.add('show');
    window.currentFieldKey = null;
    window.isAddingNewField = true;
  });

  // Event delegation for edit field buttons
  document.getElementById('fieldList').addEventListener('click', async function (e) {
    if (e.target.closest('.edit-field-btn')) {
      const btn = e.target.closest('.edit-field-btn');
      const key = btn.dataset.fieldKey;
      const field = await storage.getField(key);
      document.getElementById('fieldModalHeader').textContent = '✏️ Edit Field';
      document.getElementById('editFieldName').value = key;
      document.getElementById('editFieldName').setAttribute('readonly', 'readonly');
      document.getElementById('editFieldValue').value = field.data;
      document.getElementById('editFieldSelectors').value = field.selectors.join(', ');
      document.getElementById('editFieldSelectors').setAttribute('readonly', 'readonly');
      document.getElementById('saveFieldBtn').textContent = '💾 Save Changes';
      document.getElementById('editFieldModal').classList.add('show');
      window.currentFieldKey = key;
      window.isAddingNewField = false;
    }
  });

  document.getElementById('editFieldForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const fieldName = document.getElementById('editFieldName').value.trim();
    const fieldValue = document.getElementById('editFieldValue').value;
    const selectors = document
      .getElementById('editFieldSelectors')
      .value.split(',')
      .map((s) => s.trim())
      .filter((s) => s);

    if (window.isAddingNewField) {
      // Add new field
      const mappings = await storage.getAllMappings();
      if (mappings[fieldName]) {
        showStatus(`Field "${fieldName}" already exists!`, 'error');
        return;
      }
      mappings[fieldName] = { data: fieldValue, selectors: selectors };
      await storage.updateAllMappings(mappings);
      showStatus(`Added new field: ${fieldName}!`);
    } else {
      // Update existing field
      await storage.updateFieldValue(window.currentFieldKey, fieldValue);
      showStatus(`Updated ${window.currentFieldKey}!`);
    }

    document.getElementById('editFieldModal').classList.remove('show');
    loadFields();
  });

  document.getElementById('cancelEditFieldBtn').addEventListener('click', () => {
    document.getElementById('editFieldModal').classList.remove('show');
  });

  document.getElementById('searchFieldsInput').addEventListener('input', (e) => {
    const patternFilter = document.getElementById('patternFilter').value;
    loadFields(e.target.value, patternFilter);
  });
  document.getElementById('patternFilter').addEventListener('change', (e) => {
    const searchFilter = document.getElementById('searchFieldsInput').value;
    loadFields(searchFilter, e.target.value);
  });
  document.getElementById('refreshFieldsBtn').addEventListener('click', () => {
    const searchFilter = document.getElementById('searchFieldsInput').value;
    const patternFilter = document.getElementById('patternFilter').value;
    loadFields(searchFilter, patternFilter);
    showStatus('Refreshed!');
  });
  document.getElementById('exportFieldsBtn').addEventListener('click', async () => {
    downloadJSON(await storage.exportMappings(), `fields-${Date.now()}.json`);
    showStatus('Exported!');
  });
  document
    .getElementById('importFieldsBtn')
    .addEventListener('click', () => document.getElementById('fieldsFileInput').click());
  document.getElementById('fieldsFileInput').addEventListener('change', async function (e) {
    if (!e.target.files[0]) {
      return;
    }
    const text = await e.target.files[0].text();
    if (await storage.importMappings(text)) {
      showStatus('Imported!');
      loadFields();
    } else {
      showStatus('Import failed', 'error');
    }
    this.value = '';
  });
  document.getElementById('resetFieldsBtn').addEventListener('click', async () => {
    if (confirm('Reset all fields?')) {
      await storage.resetToDefaults();
      showStatus('Reset complete!');
      loadFields();
    }
  });

  // INPUT TYPES
  async function loadInputTypes(filter = '') {
    const list = document.getElementById('inputTypesList');
    const types = await storage.getAllInputTypes();
    safeDOM.clear(list); // XSS-safe clear

    const names = {
      checkboxes: '✅ Checkboxes',
      radioButtons: '🔘 Radio',
      selectDropdowns: '📋 Select',
      dateTimeInputs: '📅 Date/Time',
      colorInputs: '🎨 Color',
      rangeInputs: '📊 Range',
      numberInputs: '🔢 Number',
      monthInputs: '📆 Month',
      weekInputs: '📅 Week',
      fileInputs: '📎 File'
    };

    for (const [cat, fields] of Object.entries(types)) {
      let added = false;
      for (const [key, cfg] of Object.entries(fields)) {
        if (
          filter &&
          !key.toLowerCase().includes(filter.toLowerCase()) &&
          !cat.toLowerCase().includes(filter.toLowerCase())
        ) {
          continue;
        }

        if (!added) {
          const hdr = document.createElement('div');
          hdr.style.cssText = 'background:#667eea;color:white;padding:10px;font-weight:600;margin-top:10px';
          hdr.textContent = names[cat] || cat;
          list.appendChild(hdr);
          added = true;
        }

        const item = document.createElement('div');
        item.className = 'field-item';

        const info = document.createElement('div');
        info.className = 'field-info';

        const nameEl = document.createElement('div');
        nameEl.className = 'field-name';
        nameEl.textContent = key;

        const valueEl = document.createElement('div');
        valueEl.className = 'field-value';
        const val = typeof cfg.data === 'boolean' ? (cfg.data ? '✅ Checked' : '❌ Unchecked') : cfg.data;
        valueEl.textContent = val;

        info.appendChild(nameEl);
        info.appendChild(valueEl);

        const button = document.createElement('button');
        button.className = 'btn btn-primary btn-small edit-input-type-btn';
        button.dataset.category = cat;
        button.dataset.inputKey = key;
        button.textContent = '✏️ Edit';

        item.appendChild(info);
        item.appendChild(button);

        list.appendChild(item);
      }
    }
    if (!list.children.length) {
      const emptyState = document.createElement('div');
      emptyState.style.cssText = 'padding:20px;text-align:center;color:#999';
      emptyState.textContent = 'No input types';
      list.appendChild(emptyState);
    }
  }

  // Add new input type button
  document.getElementById('addNewInputTypeBtn').addEventListener('click', () => {
    document.getElementById('inputTypeModalHeader').textContent = '➕ Add New Input Type';
    document.getElementById('editInputCategory').value = '';
    document.getElementById('editInputCategory').removeAttribute('disabled');
    document.getElementById('editInputKey').value = '';
    document.getElementById('editInputKey').removeAttribute('readonly');
    document.getElementById('editInputValue').value = '';
    document.getElementById('editInputSelectors').value = '';
    document.getElementById('editInputSelectors').removeAttribute('readonly');
    document.getElementById('editInputOptions').value = '';
    document.getElementById('optionsGroup').style.display = 'none';
    document.getElementById('saveInputTypeBtn').textContent = '➕ Add Input Type';
    document.getElementById('editInputTypeModal').classList.add('show');
    window.currentInputCat = null;
    window.currentInputKey = null;
    window.isAddingNewInputType = true;
  });

  // Show/hide options group when category changes
  document.getElementById('editInputCategory').addEventListener('change', function () {
    const cat = this.value;
    document.getElementById('optionsGroup').style.display =
      cat === 'selectDropdowns' || cat === 'radioButtons' ? 'block' : 'none';
  });

  // Event delegation for edit input type buttons
  document.getElementById('inputTypesList').addEventListener('click', async function (e) {
    if (e.target.closest('.edit-input-type-btn')) {
      const btn = e.target.closest('.edit-input-type-btn');
      const cat = btn.dataset.category;
      const key = btn.dataset.inputKey;
      const field = await storage.getInputField(cat, key);
      document.getElementById('inputTypeModalHeader').textContent = '✏️ Edit Input Type';
      document.getElementById('editInputCategory').value = cat;
      document.getElementById('editInputCategory').setAttribute('disabled', 'disabled');
      document.getElementById('editInputKey').value = key;
      document.getElementById('editInputKey').setAttribute('readonly', 'readonly');
      document.getElementById('editInputValue').value = field.data;
      document.getElementById('editInputSelectors').value = field.selectors ? field.selectors.join(', ') : '';
      document.getElementById('editInputSelectors').setAttribute('readonly', 'readonly');
      document.getElementById('optionsGroup').style.display =
        cat === 'selectDropdowns' || cat === 'radioButtons' ? 'block' : 'none';
      if (field.options) {
        document.getElementById('editInputOptions').value = field.options.join(', ');
      }
      document.getElementById('saveInputTypeBtn').textContent = '💾 Save Changes';
      document.getElementById('editInputTypeModal').classList.add('show');
      window.currentInputCat = cat;
      window.currentInputKey = key;
      window.isAddingNewInputType = false;
    }
  });

  document.getElementById('editInputTypeForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const category = document.getElementById('editInputCategory').value;
    const fieldKey = document.getElementById('editInputKey').value.trim();
    let fieldValue = document.getElementById('editInputValue').value;
    const selectors = document
      .getElementById('editInputSelectors')
      .value.split(',')
      .map((s) => s.trim())
      .filter((s) => s);
    const options = document
      .getElementById('editInputOptions')
      .value.split(',')
      .map((s) => s.trim())
      .filter((s) => s);

    if (category === 'checkboxes') {
      fieldValue = fieldValue === 'true' || fieldValue === '1' || fieldValue === true;
    }

    if (window.isAddingNewInputType) {
      // Add new input type
      const types = await storage.getAllInputTypes();
      if (!types[category]) {
        types[category] = {};
      }
      if (types[category][fieldKey]) {
        showStatus(`Input type "${fieldKey}" already exists in ${category}!`, 'error');
        return;
      }

      types[category][fieldKey] = {
        data: fieldValue,
        selectors: selectors
      };
      if (options.length > 0) {
        types[category][fieldKey].options = options;
      }

      await storage.updateAllInputTypes(types);
      showStatus(`Added new input type: ${fieldKey}!`);
    } else {
      // Update existing input type
      await storage.updateInputFieldValue(window.currentInputCat, window.currentInputKey, fieldValue);
      showStatus(`Updated ${window.currentInputKey}!`);
    }

    document.getElementById('editInputTypeModal').classList.remove('show');
    loadInputTypes();
  });

  document.getElementById('cancelEditInputTypeBtn').addEventListener('click', () => {
    document.getElementById('editInputTypeModal').classList.remove('show');
  });

  document.getElementById('searchInputTypesInput').addEventListener('input', (e) => loadInputTypes(e.target.value));
  document.getElementById('refreshInputTypesBtn').addEventListener('click', () => {
    loadInputTypes();
    showStatus('Refreshed!');
  });
  document.getElementById('exportInputTypesBtn').addEventListener('click', async () => {
    downloadJSON(await storage.exportInputTypes(), `input-types-${Date.now()}.json`);
    showStatus('Exported!');
  });
  document
    .getElementById('importInputTypesBtn')
    .addEventListener('click', () => document.getElementById('inputTypesFileInput').click());
  document.getElementById('inputTypesFileInput').addEventListener('change', async function (e) {
    if (!e.target.files[0]) {
      return;
    }
    try {
      const text = await e.target.files[0].text();
      const parsed = JSON.parse(text);
      if (await storage.importInputTypes(parsed)) {
        showStatus('Imported!');
        loadInputTypes();
      } else {
        showStatus('Import failed', 'error');
      }
    } catch (error) {
      showStatus(`Import failed: ${error.message}`, 'error');
    } finally {
      this.value = '';
    }
  });
  document.getElementById('resetInputTypesBtn').addEventListener('click', async () => {
    if (confirm('Reset all input types?')) {
      await storage.resetInputTypesToDefaults();
      showStatus('Reset complete!');
      loadInputTypes();
    }
  });

  // STATISTICS
  async function loadStats() {
    const fStats = await storage.getStats();
    const iStats = await storage.getInputTypesStats();
    const localBytes = await chrome.storage.local.getBytesInUse(null);
    let syncBytes = 0;
    try {
      syncBytes = await chrome.storage.sync.getBytesInUse(null);
    } catch (error) {
      console.warn('⚠️ Unable to read sync storage usage:', error);
    }

    // Calculate option statistics
    const mappings = await storage.getAllMappings();
    let fieldsWithOptions = 0;
    const patternCounts = {};

    for (const [, cfg] of Object.entries(mappings)) {
      if (cfg.availableOptions && cfg.availableOptions.count > 0) {
        fieldsWithOptions++;
        const pattern = cfg.availableOptions.detectedPattern;
        if (pattern) {
          patternCounts[pattern] = (patternCounts[pattern] || 0) + 1;
        }
      }
    }

    const totalPatterns = Object.keys(patternCounts).length;

    document.getElementById('totalFields').textContent = fStats.totalFields;
    document.getElementById('totalInputTypes').textContent = iStats.totalFields;
    document.getElementById('totalSelectors').textContent = fStats.totalSelectors + iStats.totalSelectors;
    document.getElementById('storageSize').textContent =
      `Local: ${localBytes.toLocaleString()} • Sync: ${syncBytes.toLocaleString()}`;
    document.getElementById('fieldsWithOptions').textContent = fieldsWithOptions;
    document.getElementById('patternsDetected').textContent = totalPatterns;

    // Display pattern distribution
    const distList = document.getElementById('patternDistribution');
    safeDOM.clear(distList);

    if (Object.keys(patternCounts).length === 0) {
      const emptyState = document.createElement('div');
      emptyState.style.cssText = 'padding:20px;text-align:center;color:#999';
      emptyState.textContent = 'No patterns detected yet';
      distList.appendChild(emptyState);
    } else {
      // Sort patterns by count
      const sortedPatterns = Object.entries(patternCounts).sort((a, b) => b[1] - a[1]);

      for (const [pattern, count] of sortedPatterns) {
        const item = document.createElement('div');
        item.className = 'field-item';

        const info = document.createElement('div');
        info.className = 'field-info';

        const name = document.createElement('div');
        name.className = 'field-name';

        const badge = document.createElement('span');
        badge.className = `pattern-badge pattern-${pattern}`;
        badge.innerHTML = `${getPatternIcon(pattern)} ${formatPattern(pattern)}`;

        const countSpan = document.createElement('span');
        countSpan.className = 'option-count';
        countSpan.textContent = ` × ${count}`;

        name.appendChild(badge);
        name.appendChild(countSpan);

        const value = document.createElement('div');
        value.className = 'field-value';
        value.textContent = `Used in ${count} field${count > 1 ? 's' : ''}`;

        info.appendChild(name);
        info.appendChild(value);

        item.appendChild(info);
        distList.appendChild(item);
      }
    }
  }

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
      this.classList.add('active');
      document.getElementById(this.dataset.tab).classList.add('active');

      if (this.dataset.tab === 'fieldMappings') {
        loadFields();
      } else if (this.dataset.tab === 'inputTypes') {
        loadInputTypes();
      } else if (this.dataset.tab === 'statistics') {
        loadStats();
      }
    });
  });

  // Initial load
  loadFields();
});
