// Unified Settings JavaScript
// Combines functionality from options.js, storage-manager.js, and unified-options.js

// Global state (used by modal functions)
// eslint-disable-next-line no-unused-vars
let currentEditingField = null; // Tracks which field is being edited in modal

// Initialize SafeDOM for XSS-safe DOM manipulation
let safeDOM = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', async function () {
  console.log('🚀 Initializing Unified Settings...');

  // Initialize SafeDOM
  try {
    // eslint-disable-next-line no-undef
    safeDOM = new SafeDOM();
    console.log('✅ SafeDOM initialized');
  } catch (error) {
    console.error('❌ Failed to initialize SafeDOM:', error);
    alert('Security module failed to load. Please reload the page.');
    return;
  }

  // Setup tab navigation
  setupTabs();

  // Load all settings
  await loadAllSettings();

  // Setup event listeners
  setupEventListeners();

  // Load storage statistics
  await updateStorageStats();

  // Load field list
  await loadFieldsList();

  console.log('✅ Unified Settings initialized');
});

// ===== TAB NAVIGATION =====
function setupTabs() {
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;

      // Remove active class from all tabs and contents
      tabs.forEach((t) => t.classList.remove('active'));
      tabContents.forEach((content) => content.classList.remove('active'));

      // Add active class to clicked tab and its content
      tab.classList.add('active');
      document.getElementById(targetTab).classList.add('active');

      // Refresh field list when switching to storage tab
      if (targetTab === 'storage') {
        loadFieldsList();
      }
    });
  });
}

// ===== LOAD SETTINGS =====
async function loadAllSettings() {
  try {
    console.log('📥 Loading all settings...');

    // Load field mappings
    const mappings = await storageController.getAllMappings();

    // Populate form fields
    const fieldIds = [
      'firstName',
      'lastName',
      'fullName',
      'username',
      'company',
      'position',
      'email',
      'phone',
      'mobile',
      'website',
      'facebook',
      'twitter',
      'instagram',
      'linkedin',
      'youtube',
      'description',
      'message',
      'comments'
    ];

    fieldIds.forEach((fieldId) => {
      const element = document.getElementById(fieldId);
      if (element && mappings[fieldId]) {
        element.value = mappings[fieldId].data || '';
      }
    });

    console.log('✅ Settings loaded successfully');
  } catch (error) {
    console.error('❌ Error loading settings:', error);
    showAlert('Error loading settings. Please refresh the page.', 'error');
  }
}

// ===== SAVE SETTINGS =====
async function saveAllSettings() {
  try {
    console.log('💾 Saving all settings...');
    showButtonLoading('saveAllBtn', true);

    const fieldIds = [
      'firstName',
      'lastName',
      'fullName',
      'username',
      'company',
      'position',
      'email',
      'phone',
      'mobile',
      'website',
      'facebook',
      'twitter',
      'instagram',
      'linkedin',
      'youtube',
      'description',
      'message',
      'comments'
    ];

    // Save each field
    for (const fieldId of fieldIds) {
      const element = document.getElementById(fieldId);
      if (element && element.value) {
        await storageController.updateFieldValue(fieldId, element.value);
      }
    }

    showAlert('✅ All settings saved successfully!', 'success');
    console.log('✅ All settings saved');
  } catch (error) {
    console.error('❌ Error saving settings:', error);
    showAlert('❌ Error saving settings. Please try again.', 'error');
  } finally {
    showButtonLoading('saveAllBtn', false);
  }
}

async function savePersonalInfo() {
  try {
    showButtonLoading('savePersonalBtn', true);

    const fields = ['firstName', 'lastName', 'fullName', 'username', 'company', 'position'];
    for (const fieldId of fields) {
      const element = document.getElementById(fieldId);
      if (element && element.value) {
        await storageController.updateFieldValue(fieldId, element.value);
      }
    }

    showAlert('✅ Personal information saved!', 'success');
  } catch (error) {
    console.error('Error saving personal info:', error);
    showAlert('❌ Error saving personal information.', 'error');
  } finally {
    showButtonLoading('savePersonalBtn', false);
  }
}

async function saveContactInfo() {
  try {
    showButtonLoading('saveContactBtn', true);

    const fields = ['email', 'phone', 'mobile', 'website'];
    for (const fieldId of fields) {
      const element = document.getElementById(fieldId);
      if (element && element.value) {
        await storageController.updateFieldValue(fieldId, element.value);
      }
    }

    showAlert('✅ Contact information saved!', 'success');
  } catch (error) {
    console.error('Error saving contact info:', error);
    showAlert('❌ Error saving contact information.', 'error');
  } finally {
    showButtonLoading('saveContactBtn', false);
  }
}

async function saveSocialMedia() {
  try {
    showButtonLoading('saveSocialBtn', true);

    const fields = ['facebook', 'twitter', 'instagram', 'linkedin', 'youtube'];
    for (const fieldId of fields) {
      const element = document.getElementById(fieldId);
      if (element && element.value) {
        await storageController.updateFieldValue(fieldId, element.value);
      }
    }

    showAlert('✅ Social media profiles saved!', 'success');
  } catch (error) {
    console.error('Error saving social media:', error);
    showAlert('❌ Error saving social media profiles.', 'error');
  } finally {
    showButtonLoading('saveSocialBtn', false);
  }
}

async function saveAdvancedSettings() {
  try {
    showButtonLoading('saveAdvancedBtn', true);

    const fields = ['description', 'message', 'comments'];
    for (const fieldId of fields) {
      const element = document.getElementById(fieldId);
      if (element && element.value) {
        await storageController.updateFieldValue(fieldId, element.value);
      }
    }

    showAlert('✅ Advanced settings saved!', 'success');
  } catch (error) {
    console.error('Error saving advanced settings:', error);
    showAlert('❌ Error saving advanced settings.', 'error');
  } finally {
    showButtonLoading('saveAdvancedBtn', false);
  }
}

// ===== UTILITY: FORMAT BYTES =====
/**
 * Formats byte size into human-readable string
 * @param {number} bytes - Size in bytes
 * @returns {string} Formatted string
 */
function formatBytes(bytes) {
  if (bytes === 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ===== STORAGE STATS =====
async function updateStorageStats() {
  try {
    // ✅ FIX: Added validation for chrome.storage availability
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      console.warn('⚠️ Chrome storage API not available for stats');
      const sizeElement = document.getElementById('storageSize');
      if (sizeElement) {
        sizeElement.textContent = 'N/A';
      }
      return;
    }

    chrome.storage.local.getBytesInUse(null, (bytes) => {
      const sizeElement = document.getElementById('storageSize');
      if (sizeElement) {
        sizeElement.textContent = formatBytes(bytes);
      }
    });
  } catch (error) {
    console.error('Error updating storage stats:', error);
    const sizeElement = document.getElementById('storageSize');
    if (sizeElement) {
      sizeElement.textContent = 'Error';
    }
  }
}

// ===== FIELD LIST MANAGEMENT =====
async function loadFieldsList() {
  try {
    console.log('📋 Loading fields list...');
    const mappings = await storageController.getAllMappings();
    // ✅ FIX: Removed unused global variable assignment

    const fieldsList = document.getElementById('fieldsList');
    safeDOM.clear(fieldsList); // XSS-safe clear

    // Get search query
    const searchQuery = document.getElementById('searchFields')?.value.toLowerCase() || '';

    // Filter and display fields
    Object.entries(mappings).forEach(([key, value]) => {
      // Apply search filter
      if (
        searchQuery &&
        !key.toLowerCase().includes(searchQuery) &&
        !(value.data || '').toLowerCase().includes(searchQuery)
      ) {
        return;
      }

      const fieldItem = document.createElement('div');
      fieldItem.className = 'field-item';
      fieldItem.dataset.fieldKey = key; // Add data attribute for filtering

      const fieldInfo = document.createElement('div');
      fieldInfo.className = 'field-info';

      const fieldName = document.createElement('div');
      fieldName.className = 'field-name';
      fieldName.textContent = key;

      const fieldValue = document.createElement('div');
      fieldValue.className = 'field-value';
      fieldValue.textContent = value.data || '(empty)';

      const fieldSelectors = document.createElement('div');
      fieldSelectors.className = 'field-selectors';
      fieldSelectors.textContent = `Selectors: ${value.selectors?.join(', ') || 'none'}`;

      fieldInfo.appendChild(fieldName);
      fieldInfo.appendChild(fieldValue);
      fieldInfo.appendChild(fieldSelectors);

      const fieldActions = document.createElement('div');
      fieldActions.className = 'field-actions';

      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-info btn-small';
      safeDOM.setText(editBtn, '✏️ Edit'); // XSS-safe
      editBtn.onclick = () => openEditFieldModal(key, value);

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-danger btn-small';
      safeDOM.setText(deleteBtn, '🗑️ Delete'); // XSS-safe
      deleteBtn.onclick = () => deleteField(key);

      fieldActions.appendChild(editBtn);
      fieldActions.appendChild(deleteBtn);

      fieldItem.appendChild(fieldInfo);
      fieldItem.appendChild(fieldActions);

      fieldsList.appendChild(fieldItem);
    });

    console.log(`✅ Loaded ${Object.keys(mappings).length} field mappings`);

    // Update stats dashboard after loading fields
    await updateStatsDashboard();
  } catch (error) {
    console.error('Error loading fields list:', error);
    showAlert('Error loading fields list.', 'error');
  }
}

// ===== FIELD MODAL =====
function openEditFieldModal(key, value) {
  currentEditingField = key;

  document.getElementById('modalTitle').textContent = key ? 'Edit Field Mapping' : 'Add New Field';
  document.getElementById('editFieldName').value = key || '';
  document.getElementById('editFieldName').disabled = !!key; // Disable editing key for existing fields
  document.getElementById('editFieldData').value = value?.data || '';
  document.getElementById('editFieldSelectors').value = value?.selectors?.join(', ') || '';

  document.getElementById('editFieldModal').classList.add('show');
}

function closeEditFieldModal() {
  document.getElementById('editFieldModal').classList.remove('show');
  currentEditingField = null;
}

async function saveFieldFromModal() {
  try {
    const fieldName = document.getElementById('editFieldName').value.trim();
    const fieldData = document.getElementById('editFieldData').value.trim();
    const selectorsText = document.getElementById('editFieldSelectors').value.trim();

    if (!fieldName) {
      showAlert('Field name is required!', 'error');
      return;
    }

    const selectors = selectorsText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s);

    // Update field mapping (both data and selectors)
    await storageController.updateFieldMapping(fieldName, {
      data: fieldData,
      selectors: selectors.length > 0 ? selectors : []
    });

    closeEditFieldModal();
    await loadFieldsList();
    await updateStorageStats();
    showAlert('✅ Field updated successfully!', 'success');
  } catch (error) {
    console.error('Error saving field:', error);
    showAlert('❌ Error saving field.', 'error');
  }
}

async function deleteField(key) {
  if (!confirm(`Are you sure you want to delete the field "${key}"?`)) {
    return;
  }

  try {
    await storageController.deleteField(key);
    await loadFieldsList();
    await updateStorageStats();
    showAlert(`✅ Field "${key}" deleted successfully!`, 'success');
  } catch (error) {
    console.error('Error deleting field:', error);
    showAlert('❌ Error deleting field.', 'error');
  }
}

// ===== IMPORT/EXPORT =====
async function exportToJson() {
  try {
    const mappings = await storageController.getAllMappings();
    const inputTypes = await storageController.getAllInputTypes();

    const exportData = {
      version: '1.1.0',
      timestamp: new Date().toISOString(),
      fieldMappings: mappings,
      inputTypes: inputTypes
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `form-autofiller-backup-${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
    showAlert('✅ Data exported successfully!', 'success');
  } catch (error) {
    console.error('Error exporting data:', error);
    showAlert('❌ Error exporting data.', 'error');
  }
}

function openImportModal() {
  document.getElementById('importModal').classList.add('show');
}

function closeImportModal() {
  document.getElementById('importModal').classList.remove('show');
  document.getElementById('importFileInput').value = '';
}

async function importData() {
  const fileInput = document.getElementById('importFileInput');
  const file = fileInput.files[0];

  if (!file) {
    showAlert('Please select a file to import.', 'error');
    return;
  }

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (!data.fieldMappings) {
      showAlert('Invalid file format. Missing fieldMappings.', 'error');
      return;
    }

    // Import field mappings
    await storageController.updateAllMappings(data.fieldMappings);

    // Import input types if present
    if (data.inputTypes) {
      await storageController.updateAllInputTypes(data.inputTypes);
    }

    closeImportModal();
    await loadAllSettings();
    await loadFieldsList();
    await updateStorageStats();
    showAlert('✅ Data imported successfully!', 'success');
  } catch (error) {
    console.error('Error importing data:', error);
    showAlert('❌ Error importing data. Please check the file format.', 'error');
  }
}

// ===== RESET & CLEAR =====
async function resetToDefaults() {
  if (!confirm('Are you sure you want to reset all settings to defaults? This cannot be undone!')) {
    return;
  }

  try {
    console.log('🔄 Resetting to defaults...');
    await storageController.resetToDefaults();
    await storageController.resetInputTypesToDefaults();

    await loadAllSettings();
    await loadFieldsList();
    await updateStorageStats();
    showAlert('✅ Settings reset to defaults!', 'success');
  } catch (error) {
    console.error('Error resetting to defaults:', error);
    showAlert('❌ Error resetting settings.', 'error');
  }
}

async function clearAllStorage() {
  if (!confirm('⚠️ WARNING: This will delete ALL data including your custom settings. Are you absolutely sure?')) {
    return;
  }

  if (!confirm('This action cannot be undone. Type YES to confirm.')) {
    return;
  }

  try {
    await chrome.storage.local.clear();
    await chrome.storage.sync.clear();

    await updateStorageStats();
    showAlert('✅ All storage cleared!', 'success');

    // Reload after 2 seconds
    setTimeout(() => window.location.reload(), 2000);
  } catch (error) {
    console.error('Error clearing storage:', error);
    showAlert('❌ Error clearing storage.', 'error');
  }
}

async function deleteAllFields() {
  if (!confirm('Are you sure you want to delete all field mappings? This cannot be undone!')) {
    return;
  }

  try {
    await storageController.updateAllMappings({});
    await loadFieldsList();
    await updateStorageStats();
    showAlert('✅ All field mappings deleted!', 'success');
  } catch (error) {
    console.error('Error deleting fields:', error);
    showAlert('❌ Error deleting field mappings.', 'error');
  }
}

// ===== UI HELPERS =====
function showAlert(message, type = 'info') {
  const alert = document.getElementById('alertMessage');
  alert.className = `alert alert-${type} show`;
  alert.textContent = message;

  setTimeout(() => {
    alert.classList.remove('show');
  }, 5000);
}

function showButtonLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) {
    return;
  }

  if (loading) {
    btn.disabled = true;
    // Add spinner class instead of innerHTML manipulation
    btn.classList.add('loading');
    const originalText = btn.textContent;
    btn.dataset.originalText = originalText; // Store for restoration
    safeDOM.setText(btn, '⏳ ' + originalText.split(' ').slice(1).join(' '));
  } else {
    btn.disabled = false;
    btn.classList.remove('loading');
    // Restore original text if stored
    if (btn.dataset.originalText) {
      safeDOM.setText(btn, btn.dataset.originalText);
      delete btn.dataset.originalText;
    }
  }
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
  // Save buttons
  document.getElementById('saveAllBtn')?.addEventListener('click', saveAllSettings);
  document.getElementById('savePersonalBtn')?.addEventListener('click', savePersonalInfo);
  document.getElementById('saveContactBtn')?.addEventListener('click', saveContactInfo);
  document.getElementById('saveSocialBtn')?.addEventListener('click', saveSocialMedia);
  document.getElementById('saveAdvancedBtn')?.addEventListener('click', saveAdvancedSettings);

  // Dashboard actions
  document.getElementById('exportDataBtn')?.addEventListener('click', exportToJson);
  document.getElementById('importDataBtn')?.addEventListener('click', openImportModal);
  document.getElementById('resetAllBtn')?.addEventListener('click', resetToDefaults);

  // Storage manager actions
  document.getElementById('addFieldBtn')?.addEventListener('click', () => openEditFieldModal('', {}));
  document.getElementById('refreshFieldsBtn')?.addEventListener('click', loadFieldsList);
  document.getElementById('exportFieldsBtn')?.addEventListener('click', exportToJson);
  document.getElementById('importFieldsBtn')?.addEventListener('click', openImportModal);
  document.getElementById('clearStorageBtn')?.addEventListener('click', clearAllStorage);
  document.getElementById('deleteAllFieldsBtn')?.addEventListener('click', deleteAllFields);

  // Search fields
  document.getElementById('searchFields')?.addEventListener('input', loadFieldsList);

  // Modal controls
  document.getElementById('modalClose')?.addEventListener('click', closeEditFieldModal);
  document.getElementById('modalCancelBtn')?.addEventListener('click', closeEditFieldModal);
  document.getElementById('modalSaveBtn')?.addEventListener('click', saveFieldFromModal);
  document.getElementById('importConfirmBtn')?.addEventListener('click', importData);

  // Close modal when clicking outside
  document.getElementById('editFieldModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'editFieldModal') {
      closeEditFieldModal();
    }
  });

  document.getElementById('importModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'importModal') {
      closeImportModal();
    }
  });

  // Add New Field modal controls
  document.getElementById('addNewFieldBtn')?.addEventListener('click', openAddFieldModal);
  document.getElementById('addFieldModalClose')?.addEventListener('click', closeAddFieldModal);
  document.getElementById('addFieldCancelBtn')?.addEventListener('click', closeAddFieldModal);
  document.getElementById('addFieldSaveBtn')?.addEventListener('click', saveNewField);

  // Close Add Field modal when clicking outside
  document.getElementById('addFieldModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'addFieldModal') {
      closeAddFieldModal();
    }
  });

  // Initialize stats dashboard
  updateStatsDashboard();
}

// ========================================
// ADD NEW FIELD MODAL FUNCTIONS
// ========================================

/**
 * Opens the Add New Field modal
 */
function openAddFieldModal() {
  const modal = document.getElementById('addFieldModal');
  if (modal) {
    modal.style.display = 'flex';
    // Reset form
    document.getElementById('newFieldKey').value = '';
    document.getElementById('newFieldData').value = '';
    document.getElementById('newFieldSelectors').value = '';
  }
}

/**
 * Closes the Add New Field modal
 */
function closeAddFieldModal() {
  const modal = document.getElementById('addFieldModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

/**
 * Saves a new field to storage
 */
async function saveNewField() {
  const fieldKey = document.getElementById('newFieldKey').value.trim();
  const fieldData = document.getElementById('newFieldData').value.trim();
  const fieldSelectors = document.getElementById('newFieldSelectors').value.trim();

  // Validate inputs
  if (!fieldKey) {
    alert('⚠️ Field Key is required!');
    return;
  }
  if (!fieldData) {
    alert('⚠️ Field Data is required!');
    return;
  }
  if (!fieldSelectors) {
    alert('⚠️ At least one selector is required!');
    return;
  }

  // Validate field key format (alphanumeric + underscores)
  if (!/^[a-zA-Z0-9_]+$/.test(fieldKey)) {
    alert('⚠️ Field Key can only contain letters, numbers, and underscores!');
    return;
  }

  // Parse selectors (comma-separated)
  const selectorsArray = fieldSelectors
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (selectorsArray.length === 0) {
    alert('⚠️ Please provide at least one valid selector!');
    return;
  }

  try {
    // Check if field already exists
    const existingMappings = await storageController.getAllMappings();
    if (existingMappings[fieldKey]) {
      alert('⚠️ A field with this key already exists! Please use a different key.');
      return;
    }

    // Add field using storage controller
    // ✅ FIX: Pass data and selectors separately (not as object)
    await storageController.addField(fieldKey, fieldData, selectorsArray);
    console.log(`✅ Added new field: ${fieldKey}`);
    alert(`✅ Field "${fieldKey}" added successfully!`);

    // Close modal and refresh
    closeAddFieldModal();
    await loadFieldsList();
    await updateStatsDashboard();
  } catch (error) {
    console.error('❌ Error adding new field:', error);
    alert('❌ Error adding field: ' + error.message);
  }
}

// ========================================
// SEARCH/FILTER FUNCTIONS
// ========================================

/**
 * Filters the fields list based on search input
 * Called by inline event handler in settings.html
 */
// eslint-disable-next-line no-unused-vars
function filterFieldsList() {
  const searchInput = document.getElementById('searchFields');
  const resultCounter = document.getElementById('searchResultCount');
  const fieldsList = document.getElementById('fieldsList');

  if (!searchInput || !fieldsList) {
    return;
  }

  const searchTerm = searchInput.value.toLowerCase().trim();
  const fieldItems = fieldsList.querySelectorAll('.field-item');
  let visibleCount = 0;

  fieldItems.forEach((item) => {
    const fieldKey = item.dataset.fieldKey?.toLowerCase() || '';
    const fieldText = item.textContent.toLowerCase();

    if (searchTerm === '' || fieldKey.includes(searchTerm) || fieldText.includes(searchTerm)) {
      item.style.display = 'flex';
      visibleCount++;
    } else {
      item.style.display = 'none';
    }
  });

  // Update result counter
  if (resultCounter) {
    if (searchTerm === '') {
      resultCounter.textContent = '';
    } else {
      resultCounter.textContent = `${visibleCount} result${visibleCount !== 1 ? 's' : ''}`;
    }
  }
}

// ========================================
// STATS DASHBOARD FUNCTIONS
// ========================================

/**
 * Updates the stats dashboard with current data
 */
async function updateStatsDashboard() {
  try {
    // Get stats from storage controller
    const stats = await storageController.getStats();
    const inputTypesStats = await storageController.getInputTypesStats();

    // Update field mappings stats
    document.getElementById('totalFieldsCount').textContent = stats.totalFields || 0;
    document.getElementById('totalSelectorsCount').textContent = stats.totalSelectors || 0;

    // Update input types count
    document.getElementById('totalInputTypesCount').textContent = inputTypesStats.totalInputTypes || 0;

    // Update storage size
    const storageSize = await getStorageSize();
    document.getElementById('storageSizeDisplay').textContent = storageSize;

    console.log('📊 Stats dashboard updated:', { stats, inputTypesStats, storageSize });
  } catch (error) {
    console.error('❌ Error updating stats dashboard:', error);
  }
}

/**
 * Calculates and formats the storage size
 * ✅ FIX: Added comprehensive error handling for storage access
 */
async function getStorageSize() {
  try {
    // Check if chrome.storage is available
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      console.warn('⚠️ Chrome storage API not available');
      return 'N/A';
    }

    const storage = await chrome.storage.local.get(null);

    // Validate storage object
    if (!storage || typeof storage !== 'object') {
      console.warn('⚠️ Invalid storage data received');
      return 'N/A';
    }

    const sizeInBytes = JSON.stringify(storage).length;

    if (sizeInBytes < 1024) {
      return `${sizeInBytes} B`;
    } else if (sizeInBytes < 1024 * 1024) {
      return `${(sizeInBytes / 1024).toFixed(2)} KB`;
    } else {
      return `${(sizeInBytes / (1024 * 1024)).toFixed(2)} MB`;
    }
  } catch (error) {
    console.error('❌ Error calculating storage size:', error);
    return 'N/A';
  }
}

console.log('📄 Unified Settings script loaded');
