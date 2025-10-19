// Popup script for Form Automation - ISSUE #6 FIX: On-demand injection
document.addEventListener('DOMContentLoaded', function() {
  const fillFormBtn = document.getElementById('fillFormBtn');
  const scanBtn = document.getElementById('scanBtn');
  const configBtn = document.getElementById('configBtn');
  const autoSelectBtn = document.getElementById('autoSelectBtn');
  const autoCheckBtn = document.getElementById('autoCheckBtn');
  const autoRadioBtn = document.getElementById('autoRadioBtn');
  const clearFormBtn = document.getElementById('clearFormBtn');
  const focusFirstBtn = document.getElementById('focusFirstBtn');
  const clickSubmitBtn = document.getElementById('clickSubmitBtn');
  const statusDiv = document.getElementById('status');
  const formsDetected = document.getElementById('fieldsDetected');

  // ISSUE #6 FIX: Track if scripts are injected
  let scriptsInjected = false;

  // Show status message
  function showStatus(message, type = 'info') {
    statusDiv.textContent = message;
    statusDiv.className = type;
    statusDiv.style.display = 'block';
  }

  // Disable button during operation
  function setButtonLoading(button, loading) {
    if (loading) {
      button.disabled = true;
      button.dataset.originalText = button.innerHTML;
      button.innerHTML = '<span class="loading"></span> Processing...';
    } else {
      button.disabled = false;
      button.innerHTML = button.dataset.originalText;
    }
  }

  /**
   * ISSUE #6 FIX: Ensure scripts are injected before sending messages
   * Uses activeTab permission to inject on-demand
   */
  async function ensureScriptsInjected() {
    if (scriptsInjected) {
      return true; // Already injected
    }

    try {
      showStatus('Initializing extension...', 'info');
      
      // Request script injection from background worker
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: 'injectScripts' }, resolve);
      });

      if (response && response.success) {
        scriptsInjected = true;
        console.log('✅ Scripts injected into tab:', response.tabId);
        
        // Give scripts time to initialize
        await new Promise(resolve => setTimeout(resolve, 500));
        
        return true;
      } else {
        console.error('❌ Script injection failed:', response?.error);
        showStatus('Cannot activate extension: ' + (response?.error || 'Unknown error'), 'error');
        return false;
      }
    } catch (error) {
      console.error('❌ Injection error:', error);
      showStatus('Extension activation failed', 'error');
      return false;
    }
  }

  // Send message to content script
  async function sendMessageToTab(action, callback, data = {}) {
    // ISSUE #6 FIX: Ensure scripts injected before sending message
    const injected = await ensureScriptsInjected();
    if (!injected) {
      callback({ success: false, message: 'Scripts not injected' });
      return;
    }

    chrome.tabs.query({active: true, currentWindow: true}, async function(tabs) {
      if (tabs[0]) {
        // ISSUE #8 FIX: Add HMAC signature for sensitive operations
        let message = { action: action, ...data };
        
        // Check if this is a sensitive operation that requires HMAC
        if (typeof messageValidator !== 'undefined' && 
            messageValidator.sensitiveOperations.includes(action)) {
          const timestamp = Date.now();
          const signature = await messageValidator.generateHMAC(action, data, timestamp);
          message.timestamp = timestamp;
          message.signature = signature;
          message.data = data;
          console.log('🔐 Added HMAC signature for', action);
        }
        
        chrome.tabs.sendMessage(tabs[0].id, message, function(response) {
          if (chrome.runtime.lastError) {
            callback({ success: false, message: chrome.runtime.lastError.message });
          } else {
            callback(response);
          }
        });
      } else {
        callback({ success: false, message: 'No active tab found' });
      }
    });
  }

  // Scan page for fields
  function scanPage() {
    setButtonLoading(scanBtn, true);
    showStatus('Scanning page for fields...', 'info');

    sendMessageToTab('getFormStats', function(response) {
      setButtonLoading(scanBtn, false);
      
      if (response && response.success) {
        const stats = response.stats;
        const totalForms = stats.totalFields;
        
        formsDetected.textContent = totalForms;
        
        if (totalForms > 0) {
          showStatus(`✓ Found ${totalForms} fillable field(s) on page!`, 'success');
        } else {
          showStatus('No fillable fields found on this page', 'error');
        }
      } else {
        showStatus('Error scanning page: ' + (response?.message || 'Unknown error'), 'error');
      }
    });
  }

  // Fill form automatically
  function fillForm() {
    setButtonLoading(fillFormBtn, true);
    showStatus('Filling form fields...', 'info');

    sendMessageToTab('fillForm', function(response) {
      setButtonLoading(fillFormBtn, false);
      
      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
        // Rescan to update stats
        scanPage();
      } else {
        showStatus('✗ ' + (response?.message || 'Failed to fill form'), 'error');
      }
    });
  }

  // Open settings
  function openSettings() {
    chrome.tabs.create({ url: 'chrome-extension://' + chrome.runtime.id + '/settings.html' });
  }

  // Auto-select all dropdowns
  function autoSelectDropdowns() {
    setButtonLoading(autoSelectBtn, true);
    showStatus('Auto-selecting dropdowns...', 'info');

    sendMessageToTab('autoSelectDropdowns', function(response) {
      setButtonLoading(autoSelectBtn, false);
      
      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
      } else {
        showStatus('✗ ' + (response?.message || 'Failed to auto-select'), 'error');
      }
    });
  }

  // Auto-check all checkboxes
  function autoCheckBoxes() {
    setButtonLoading(autoCheckBtn, true);
    showStatus('Auto-checking checkboxes...', 'info');

    sendMessageToTab('autoCheckBoxes', function(response) {
      setButtonLoading(autoCheckBtn, false);
      
      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
      } else {
        showStatus('✗ ' + (response?.message || 'Failed to auto-check'), 'error');
      }
    });
  }

  // Auto-click radio buttons
  function autoClickRadios() {
    setButtonLoading(autoRadioBtn, true);
    showStatus('Auto-clicking radio buttons...', 'info');

    sendMessageToTab('autoClickRadios', function(response) {
      setButtonLoading(autoRadioBtn, false);
      
      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
      } else {
        showStatus('✗ ' + (response?.message || 'Failed to auto-click radios'), 'error');
      }
    });
  }

  // Clear form
  function clearForm() {
    setButtonLoading(clearFormBtn, true);
    showStatus('Clearing form...', 'info');

    sendMessageToTab('clearForm', function(response) {
      setButtonLoading(clearFormBtn, false);
      
      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
        scanPage(); // Rescan after clearing
      } else {
        showStatus('✗ ' + (response?.message || 'Failed to clear form'), 'error');
      }
    });
  }

  // Focus on first input field
  function focusFirstField() {
    setButtonLoading(focusFirstBtn, true);
    showStatus('Focusing first field...', 'info');

    sendMessageToTab('focusFirstField', function(response) {
      setButtonLoading(focusFirstBtn, false);
      
      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
      } else {
        showStatus('✗ ' + (response?.message || 'No field found'), 'error');
      }
    });
  }

  // Click submit button
  function clickSubmit() {
    setButtonLoading(clickSubmitBtn, true);
    showStatus('Looking for submit button...', 'info');

    sendMessageToTab('clickSubmit', function(response) {
      setButtonLoading(clickSubmitBtn, false);
      
      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
      } else {
        showStatus('✗ ' + (response?.message || 'Submit button not found'), 'error');
      }
    });
  }

  // Event listeners
  fillFormBtn.addEventListener('click', fillForm);
  scanBtn.addEventListener('click', scanPage);
  configBtn.addEventListener('click', openSettings);
  autoSelectBtn.addEventListener('click', autoSelectDropdowns);
  autoCheckBtn.addEventListener('click', autoCheckBoxes);
  autoRadioBtn.addEventListener('click', autoClickRadios);
  clearFormBtn.addEventListener('click', clearForm);
  focusFirstBtn.addEventListener('click', focusFirstField);
  clickSubmitBtn.addEventListener('click', clickSubmit);

  // Auto-scan on popup open
  scanPage();

  // Load and apply saved config
  chrome.storage.sync.get(['formConfig'], function(result) {
    if (result.formConfig) {
      console.log('Config loaded:', result.formConfig);
    } else {
      // Save default config
      if (typeof FORM_CONFIG !== 'undefined') {
        chrome.storage.sync.set({ formConfig: FORM_CONFIG });
        console.log('Default config saved');
      }
    }
  });
});
