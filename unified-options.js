// Unified Options Page - JavaScript
// Handles all settings management for the unified options page

// Tab switching function
function switchToTab(tabName) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
  const tab = document.querySelector(`[data-tab="${tabName}"]`);
  if (tab) {
    tab.classList.add('active');
  }
  const content = document.getElementById(tabName);
  if (content) {
    content.classList.add('active');
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async function () {
  // Set up tab switching
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => switchToTab(tab.dataset.tab));
  });

  // Set up quick links
  document.querySelectorAll('.quick-link').forEach((link) => {
    link.addEventListener('click', function () {
      const tabName = this.getAttribute('data-target');
      if (tabName) {
        switchToTab(tabName);
      }
    });
  });

  // Set up storage manager buttons
  document.querySelectorAll('.btn-storage, .storage-manager-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.location.href = 'storage-manager.html';
    });
  });

  // Initialize storage controller
  const storage = storageController;
  await storage.init();
  await loadAllSettings();

  // Save button
  document.getElementById('saveBtn').addEventListener('click', async () => {
    await saveAllSettings();
    showStatus('All settings saved successfully!', 'success');
  });

  // Reset button
  document.getElementById('resetBtn').addEventListener('click', async () => {
    if (confirm('Reset all settings to defaults? This will clear all your saved data.')) {
      await storage.resetToDefaults();
      await storage.resetInputTypesToDefaults();
      await loadAllSettings();
      showStatus('All settings reset to defaults!', 'success');
    }
  });

  // Export button
  document.getElementById('exportBtn').addEventListener('click', async () => {
    const data = {
      fieldMappings: await storage.getAllMappings(),
      inputTypes: await storage.getAllInputTypes(),
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `form-autofill-config-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus('Configuration exported successfully!', 'success');
  });

  // Import button
  document.getElementById('importBtn').addEventListener('click', () => {
    document.getElementById('importFile').click();
  });

  // Import file handler
  document.getElementById('importFile').addEventListener('change', async function (e) {
    if (!e.target.files[0]) {
      return;
    }
    try {
      const text = await e.target.files[0].text();
      const data = JSON.parse(text);

      if (data.fieldMappings) {
        const mappingsImported = await storage.importMappings(JSON.stringify(data.fieldMappings));
        if (!mappingsImported) {
          throw new Error('Invalid field mappings format');
        }
      }
      if (data.inputTypes) {
        const inputTypesImported = await storage.importInputTypes(data.inputTypes);
        if (!inputTypesImported) {
          throw new Error('Invalid input types format');
        }
      }

      await loadAllSettings();
      showStatus('Configuration imported successfully!', 'success');
    } catch (error) {
      showStatus('Import failed: ' + error.message, 'error');
    }
    this.value = '';
  });
});

// Load all settings from storage
async function loadAllSettings() {
  const storage = storageController;
  const mappings = await storage.getAllMappings();
  const inputTypes = await storage.getAllInputTypes();

  // Load basic fields
  for (const [key, config] of Object.entries(mappings)) {
    const el = document.getElementById(key);
    if (el && el.type !== 'checkbox') {
      el.value = config.data || '';
    }
  }

  // Load input types - checkboxes
  if (inputTypes.checkboxes) {
    for (const [key, config] of Object.entries(inputTypes.checkboxes)) {
      const el = document.getElementById(`checkbox_${key}`);
      if (el) {
        el.checked = config.data === true;
      }
    }
  }

  // Load input types - selects
  if (inputTypes.selectDropdowns) {
    for (const [key, config] of Object.entries(inputTypes.selectDropdowns)) {
      const el = document.getElementById(`select_${key}`);
      if (el) {
        el.value = config.data || '';
      }
    }
  }

  // Load input types - date/time
  if (inputTypes.dateTimeInputs) {
    for (const [key, config] of Object.entries(inputTypes.dateTimeInputs)) {
      const el = document.getElementById(`dateTime_${key}`);
      if (el) {
        el.value = config.data || '';
      }
    }
  }

  // Load input types - numbers
  if (inputTypes.numberInputs) {
    for (const [key, config] of Object.entries(inputTypes.numberInputs)) {
      const el = document.getElementById(`number_${key}`);
      if (el) {
        el.value = config.data || '';
      }
    }
  }

  // Load input types - ranges
  if (inputTypes.rangeInputs) {
    for (const [key, config] of Object.entries(inputTypes.rangeInputs)) {
      const el = document.getElementById(`range_${key}`);
      if (el) {
        el.value = config.data || '50';
      }
    }
  }

  // Load input types - colors
  if (inputTypes.colorInputs) {
    for (const [key, config] of Object.entries(inputTypes.colorInputs)) {
      const el = document.getElementById(`color_${key}`);
      if (el) {
        el.value = config.data || '#667eea';
      }
    }
  }

  // Load special fields (with mc_ prefix for member contact)
  const mcMapping = {
    mc_firstName: 'firstName',
    mc_lastName: 'lastName',
    mc_email: 'email',
    mc_phone: 'phoneNumber',
    mc_company: 'company',
    mc_position: 'position',
    mc_address: 'address1',
    mc_city: 'city',
    mc_zip: 'zipCode'
  };

  for (const [mcId, mappingKey] of Object.entries(mcMapping)) {
    const el = document.getElementById(mcId);
    if (el && mappings[mappingKey]) {
      el.value = mappings[mappingKey].data || '';
    }
  }

  console.log('✅ All settings loaded');
}

// Save all settings to storage
async function saveAllSettings() {
  const storage = storageController;
  const mappings = await storage.getAllMappings();
  const inputTypes = await storage.getAllInputTypes();

  const updatedMappings = JSON.parse(JSON.stringify(mappings));
  const updatedInputTypes = JSON.parse(JSON.stringify(inputTypes));

  for (const key of Object.keys(updatedMappings)) {
    const el = document.getElementById(key);
    if (el && el.type !== 'checkbox') {
      updatedMappings[key].data = el.value;
    }
  }

  const mcMapping = {
    mc_firstName: 'firstName',
    mc_lastName: 'lastName',
    mc_email: 'email',
    mc_phone: 'phoneNumber',
    mc_company: 'company',
    mc_position: 'position',
    mc_address: 'address1',
    mc_city: 'city',
    mc_zip: 'zipCode'
  };

  for (const [mcId, mappingKey] of Object.entries(mcMapping)) {
    const el = document.getElementById(mcId);
    if (el && updatedMappings[mappingKey]) {
      updatedMappings[mappingKey].data = el.value;
    }
  }

  if (updatedInputTypes.checkboxes) {
    for (const key of Object.keys(updatedInputTypes.checkboxes)) {
      const el = document.getElementById(`checkbox_${key}`);
      if (el) {
        updatedInputTypes.checkboxes[key].data = el.checked;
      }
    }
  }

  if (updatedInputTypes.selectDropdowns) {
    for (const key of Object.keys(updatedInputTypes.selectDropdowns)) {
      const el = document.getElementById(`select_${key}`);
      if (el) {
        updatedInputTypes.selectDropdowns[key].data = el.value;
      }
    }
  }

  if (updatedInputTypes.dateTimeInputs) {
    for (const key of Object.keys(updatedInputTypes.dateTimeInputs)) {
      const el = document.getElementById(`dateTime_${key}`);
      if (el) {
        updatedInputTypes.dateTimeInputs[key].data = el.value;
      }
    }
  }

  if (updatedInputTypes.numberInputs) {
    for (const key of Object.keys(updatedInputTypes.numberInputs)) {
      const el = document.getElementById(`number_${key}`);
      if (el) {
        updatedInputTypes.numberInputs[key].data = el.value;
      }
    }
  }

  if (updatedInputTypes.rangeInputs) {
    for (const key of Object.keys(updatedInputTypes.rangeInputs)) {
      const el = document.getElementById(`range_${key}`);
      if (el) {
        updatedInputTypes.rangeInputs[key].data = el.value;
      }
    }
  }

  if (updatedInputTypes.colorInputs) {
    for (const key of Object.keys(updatedInputTypes.colorInputs)) {
      const el = document.getElementById(`color_${key}`);
      if (el) {
        updatedInputTypes.colorInputs[key].data = el.value;
      }
    }
  }

  await storage.updateAllMappings(updatedMappings);
  await storage.updateAllInputTypes(updatedInputTypes);

  console.log('✅ All settings saved');
}

// Show status message
function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = type;
  status.style.display = 'block';
  setTimeout(() => {
    status.style.display = 'none';
  }, 5000);
}
