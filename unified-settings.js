// Unified Settings JavaScript
// Combines functionality from options.js, storage-manager.js, and unified-options.js

// Global state
let currentEditingField = null;
let allFieldMappings = {};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', async function() {
  console.log('🚀 Initializing Unified Settings...');
  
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
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;
      
      // Remove active class from all tabs and contents
      tabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(content => content.classList.remove('active'));
      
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
    const mappings = await storageController.getFieldMappings();
    
    // Populate form fields
    const fieldIds = [
      'firstName', 'lastName', 'fullName', 'username',
      'company', 'position', 'email', 'phone', 'mobile',
      'website', 'facebook', 'twitter', 'instagram',
      'linkedin', 'youtube', 'description', 'message', 'comments'
    ];
    
    fieldIds.forEach(fieldId => {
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
      'firstName', 'lastName', 'fullName', 'username',
      'company', 'position', 'email', 'phone', 'mobile',
      'website', 'facebook', 'twitter', 'instagram',
      'linkedin', 'youtube', 'description', 'message', 'comments'
    ];
    
    // Save each field
    for (const fieldId of fieldIds) {
      const element = document.getElementById(fieldId);
      if (element && element.value) {
        await storageController.updateFieldData(fieldId, element.value);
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
        await storageController.updateFieldData(fieldId, element.value);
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
        await storageController.updateFieldData(fieldId, element.value);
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
        await storageController.updateFieldData(fieldId, element.value);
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
        await storageController.updateFieldData(fieldId, element.value);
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

// ===== STORAGE STATISTICS =====
async function updateStorageStats() {
  try {
    const mappings = await storageController.getFieldMappings();
    const inputTypes = await storageController.getInputTypesConfig();
    
    // Count field mappings
    const totalFields = Object.keys(mappings).length;
    document.getElementById('totalFieldsCount').textContent = totalFields;
    
    // Count input types
    const inputTypesCount = Object.keys(inputTypes).length;
    document.getElementById('inputTypesCount').textContent = inputTypesCount;
    
    // Calculate storage size
    chrome.storage.local.getBytesInUse(null, (bytes) => {
      const kb = (bytes / 1024).toFixed(2);
      document.getElementById('storageSize').textContent = kb + ' KB';
    });
    
  } catch (error) {
    console.error('Error updating storage stats:', error);
  }
}

// ===== FIELD LIST MANAGEMENT =====
async function loadFieldsList() {
  try {
    console.log('📋 Loading fields list...');
    const mappings = await storageController.getFieldMappings();
    allFieldMappings = mappings;
    
    const fieldsList = document.getElementById('fieldsList');
    fieldsList.innerHTML = '';
    
    // Get search query
    const searchQuery = document.getElementById('searchFields')?.value.toLowerCase() || '';
    
    // Filter and display fields
    Object.entries(mappings).forEach(([key, value]) => {
      // Apply search filter
      if (searchQuery && !key.toLowerCase().includes(searchQuery) && 
          !(value.data || '').toLowerCase().includes(searchQuery)) {
        return;
      }
      
      const fieldItem = document.createElement('div');
      fieldItem.className = 'field-item';
      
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
      editBtn.innerHTML = '✏️ Edit';
      editBtn.onclick = () => openEditFieldModal(key, value);
      
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-danger btn-small';
      deleteBtn.innerHTML = '🗑️ Delete';
      deleteBtn.onclick = () => deleteField(key);
      
      fieldActions.appendChild(editBtn);
      fieldActions.appendChild(deleteBtn);
      
      fieldItem.appendChild(fieldInfo);
      fieldItem.appendChild(fieldActions);
      
      fieldsList.appendChild(fieldItem);
    });
    
    console.log(`✅ Loaded ${Object.keys(mappings).length} field mappings`);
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
    
    const selectors = selectorsText.split(',').map(s => s.trim()).filter(s => s);
    
    // Update field
    await storageController.updateFieldData(fieldName, fieldData);
    if (selectors.length > 0) {
      await storageController.updateFieldSelectors(fieldName, selectors);
    }
    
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
async function exportData() {
  try {
    console.log('📥 Exporting data...');
    const mappings = await storageController.getFieldMappings();
    const inputTypes = await storageController.getInputTypesConfig();
    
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
    await storageController.setFieldMappings(data.fieldMappings);
    
    // Import input types if present
    if (data.inputTypes) {
      await storageController.setInputTypesConfig(data.inputTypes);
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
    await storageController.resetFieldMappings();
    await storageController.resetInputTypesConfig();
    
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
    await storageController.setFieldMappings({});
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
  if (!btn) return;
  
  if (loading) {
    btn.disabled = true;
    btn.innerHTML = btn.innerHTML.replace(/^[^ ]+ /, '<span class="spinner"></span> ');
  } else {
    btn.disabled = false;
    btn.innerHTML = btn.innerHTML.replace('<span class="spinner"></span> ', btn.innerHTML.split(' ')[1] + ' ');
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
  document.getElementById('exportDataBtn')?.addEventListener('click', exportData);
  document.getElementById('importDataBtn')?.addEventListener('click', openImportModal);
  document.getElementById('resetAllBtn')?.addEventListener('click', resetToDefaults);
  
  // Storage manager actions
  document.getElementById('addFieldBtn')?.addEventListener('click', () => openEditFieldModal('', {}));
  document.getElementById('refreshFieldsBtn')?.addEventListener('click', loadFieldsList);
  document.getElementById('exportFieldsBtn')?.addEventListener('click', exportData);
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
}

console.log('📄 Unified Settings script loaded');
