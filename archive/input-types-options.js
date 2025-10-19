// Input Types Options Page Script
document.addEventListener('DOMContentLoaded', async function() {
  const statusDiv = document.getElementById('status');
  const saveBtn = document.getElementById('saveBtn');
  const resetBtn = document.getElementById('resetBtn');
  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const importFileInput = document.getElementById('importFileInput');

  let currentConfig = {};
  
  // Initialize storage controller
  const storage = new StorageController();
  await storage.init();

  // Initialize
  loadConfiguration();

  // Tab switching
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active class from all tabs and contents
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      // Add active class to clicked tab and corresponding content
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
    });
  });

  // Show status message
  function showStatus(message, type = 'success') {
    statusDiv.textContent = message;
    statusDiv.className = type;
    statusDiv.style.display = 'block';
  }

  // Load configuration from storage controller
  async function loadConfiguration() {
    try {
      currentConfig = await storage.getAllInputTypes();
      
      renderAllFields();
      updateStats();
    } catch (error) {
      console.error('Error loading configuration:', error);
      showStatus('Error loading configuration', 'error');
    }
  }

  // Update statistics
  function updateStats() {
    document.getElementById('totalCheckboxes').textContent = 
      Object.keys(currentConfig.checkboxes || {}).length;
    document.getElementById('totalRadios').textContent = 
      Object.keys(currentConfig.radioButtons || {}).length;
    document.getElementById('totalSelects').textContent = 
      Object.keys(currentConfig.selectDropdowns || {}).length;
    document.getElementById('totalDates').textContent = 
      Object.keys(currentConfig.dateTimeInputs || {}).length;
    
    const others = 
      Object.keys(currentConfig.colorInputs || {}).length +
      Object.keys(currentConfig.rangeInputs || {}).length +
      Object.keys(currentConfig.numberInputs || {}).length +
      Object.keys(currentConfig.monthInputs || {}).length +
      Object.keys(currentConfig.weekInputs || {}).length;
    document.getElementById('totalOthers').textContent = others;
  }

  // Render all fields
  function renderAllFields() {
    renderCheckboxFields();
    renderRadioFields();
    renderSelectFields();
    renderDateTimeFields();
    renderColorFields();
    renderRangeFields();
    renderNumberFields();
    renderFileFields();
  }

  // Render checkbox fields
  function renderCheckboxFields() {
    const container = document.getElementById('checkboxFields');
    container.innerHTML = '';
    
    const checkboxes = currentConfig.checkboxes || {};
    Object.entries(checkboxes).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">CHECKBOX</span>
        </div>
        <div class="form-group">
          <div class="checkbox-group">
            <input type="checkbox" id="cb_${key}" ${field.data ? 'checked' : ''}>
            <label for="cb_${key}" style="margin: 0;">
              Default: ${field.data ? 'Checked ✓' : 'Unchecked ✗'}
            </label>
          </div>
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
    });
  }

  // Render radio button fields
  function renderRadioFields() {
    const container = document.getElementById('radioFields');
    container.innerHTML = '';
    
    const radios = currentConfig.radioButtons || {};
    Object.entries(radios).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">RADIO</span>
        </div>
        <div class="form-group">
          <label>Default Value:</label>
          <select id="radio_${key}" class="form-control">
            ${field.options.map(opt => 
              `<option value="${opt}" ${opt === field.data ? 'selected' : ''}>${opt}</option>`
            ).join('')}
          </select>
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
    });
  }

  // Render select dropdown fields
  function renderSelectFields() {
    const container = document.getElementById('selectFields');
    container.innerHTML = '';
    
    const selects = currentConfig.selectDropdowns || {};
    Object.entries(selects).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">SELECT</span>
        </div>
        <div class="form-group">
          <label>Default Value:</label>
          <select id="select_${key}" class="form-control">
            ${field.options.map(opt => 
              `<option value="${opt}" ${opt === field.data ? 'selected' : ''}>${opt}</option>`
            ).join('')}
          </select>
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
    });
  }

  // Render date/time fields
  function renderDateTimeFields() {
    const container = document.getElementById('datetimeFields');
    container.innerHTML = '';
    
    const dates = currentConfig.dateTimeInputs || {};
    Object.entries(dates).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">${field.type.toUpperCase()}</span>
        </div>
        <div class="form-group">
          <label>Default Value:</label>
          <input type="${field.type}" id="dt_${key}" value="${field.data}">
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
    });
  }

  // Render color fields
  function renderColorFields() {
    const container = document.getElementById('colorFields');
    container.innerHTML = '';
    
    const colors = currentConfig.colorInputs || {};
    Object.entries(colors).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">COLOR</span>
        </div>
        <div class="form-group">
          <label>Default Color:</label>
          <div style="display: flex; gap: 10px; align-items: center;">
            <input type="color" id="color_${key}" value="${field.data}" style="width: 80px; height: 40px; cursor: pointer;">
            <input type="text" id="color_${key}_text" value="${field.data}" style="flex: 1;">
          </div>
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
      
      // Sync color picker and text input
      const colorPicker = document.getElementById(`color_${key}`);
      const colorText = document.getElementById(`color_${key}_text`);
      colorPicker.addEventListener('change', () => colorText.value = colorPicker.value);
      colorText.addEventListener('input', () => {
        if (/^#[0-9A-F]{6}$/i.test(colorText.value)) {
          colorPicker.value = colorText.value;
        }
      });
    });
  }

  // Render range fields
  function renderRangeFields() {
    const container = document.getElementById('rangeFields');
    container.innerHTML = '';
    
    const ranges = currentConfig.rangeInputs || {};
    Object.entries(ranges).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">RANGE</span>
        </div>
        <div class="form-group">
          <label>Default Value: <span class="range-value" id="range_${key}_value">${field.data}</span></label>
          <div class="range-preview">
            <span>${field.min}</span>
            <input type="range" id="range_${key}" min="${field.min}" max="${field.max}" value="${field.data}">
            <span>${field.max}</span>
          </div>
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
      
      // Update range value display
      const rangeInput = document.getElementById(`range_${key}`);
      const rangeValue = document.getElementById(`range_${key}_value`);
      rangeInput.addEventListener('input', () => {
        rangeValue.textContent = rangeInput.value;
      });
    });
  }

  // Render number fields
  function renderNumberFields() {
    const container = document.getElementById('numberFields');
    container.innerHTML = '';
    
    const numbers = currentConfig.numberInputs || {};
    Object.entries(numbers).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">NUMBER</span>
        </div>
        <div class="form-group">
          <label>Default Value:</label>
          <input type="number" id="num_${key}" value="${field.data}" min="${field.min}" max="${field.max}">
          <div class="help-text">Range: ${field.min} - ${field.max}</div>
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
    });
  }

  // Render file fields
  function renderFileFields() {
    const container = document.getElementById('fileFields');
    container.innerHTML = '';
    
    const files = currentConfig.fileInputs || {};
    Object.entries(files).forEach(([key, field]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-header">
          <div class="field-name">${formatFieldName(key)}</div>
          <span class="field-type-badge">FILE</span>
        </div>
        <div class="form-group">
          <div class="help-text">Accepts: ${field.accept}</div>
          <div class="selectors-list">
            Matches: ${field.selectors.join(', ')}
          </div>
        </div>
      `;
      container.appendChild(fieldGroup);
    });
  }

  // Format field name
  function formatFieldName(name) {
    return name
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  // Save configuration using storage controller
  async function saveConfiguration() {
    try {
      const updates = {};

      // Collect checkbox values
      Object.keys(currentConfig.checkboxes || {}).forEach(key => {
        const checkbox = document.getElementById(`cb_${key}`);
        if (checkbox) {
          updates[`checkboxes.${key}`] = checkbox.checked;
        }
      });

      // Collect radio values
      Object.keys(currentConfig.radioButtons || {}).forEach(key => {
        const select = document.getElementById(`radio_${key}`);
        if (select) {
          updates[`radioButtons.${key}`] = select.value;
        }
      });

      // Collect select values
      Object.keys(currentConfig.selectDropdowns || {}).forEach(key => {
        const select = document.getElementById(`select_${key}`);
        if (select) {
          updates[`selectDropdowns.${key}`] = select.value;
        }
      });

      // Collect date/time values
      Object.keys(currentConfig.dateTimeInputs || {}).forEach(key => {
        const input = document.getElementById(`dt_${key}`);
        if (input) {
          updates[`dateTimeInputs.${key}`] = input.value;
        }
      });

      // Collect color values
      Object.keys(currentConfig.colorInputs || {}).forEach(key => {
        const input = document.getElementById(`color_${key}`);
        if (input) {
          updates[`colorInputs.${key}`] = input.value;
        }
      });

      // Collect range values
      Object.keys(currentConfig.rangeInputs || {}).forEach(key => {
        const input = document.getElementById(`range_${key}`);
        if (input) {
          updates[`rangeInputs.${key}`] = parseInt(input.value);
        }
      });

      // Collect number values
      Object.keys(currentConfig.numberInputs || {}).forEach(key => {
        const input = document.getElementById(`num_${key}`);
        if (input) {
          updates[`numberInputs.${key}`] = parseInt(input.value);
        }
      });

      // Use storage controller to update all fields
      await storage.updateMultipleInputFields(updates);
      
      // Reload configuration
      currentConfig = await storage.getAllInputTypes();
      
      showStatus('✓ Configuration saved successfully!', 'success');
    } catch (error) {
      console.error('Error saving configuration:', error);
      showStatus('✗ Error saving configuration', 'error');
    }
  }

  // Reset to defaults using storage controller
  async function resetToDefaults() {
    if (confirm('Reset all input type settings to defaults? This cannot be undone.')) {
      try {
        await storage.resetInputTypesToDefaults();
        currentConfig = await storage.getAllInputTypes();
        renderAllFields();
        updateStats();
        showStatus('✓ Reset to default configuration', 'success');
      } catch (error) {
        console.error('Error resetting:', error);
        showStatus('✗ Error resetting configuration', 'error');
      }
    }
  }

  // Export configuration using storage controller
  async function exportConfiguration() {
    try {
      const config = await storage.exportInputTypes();
      const dataStr = JSON.stringify(config, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'input-types-config.json';
      link.click();
      URL.revokeObjectURL(url);
      showStatus('✓ Configuration exported', 'success');
    } catch (error) {
      console.error('Error exporting:', error);
      showStatus('✗ Error exporting configuration', 'error');
    }
  }

  // Import configuration using storage controller
  function importConfiguration() {
    importFileInput.click();
  }

  importFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const config = JSON.parse(text);
      
      await storage.importInputTypes(config);
      currentConfig = await storage.getAllInputTypes();
      renderAllFields();
      updateStats();
      showStatus('✓ Configuration imported successfully', 'success');
    } catch (error) {
      console.error('Error importing:', error);
      showStatus('✗ Error importing configuration. Invalid file.', 'error');
    }
    
    importFileInput.value = '';
  });

  // Event listeners
  saveBtn.addEventListener('click', saveConfiguration);
  resetBtn.addEventListener('click', resetToDefaults);
  exportBtn.addEventListener('click', exportConfiguration);
  importBtn.addEventListener('click', importConfiguration);
});
