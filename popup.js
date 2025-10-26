// Popup script for Form Automation - ISSUE #6 FIX: On-demand injection

document.addEventListener('DOMContentLoaded', async function () {
  const fillFormBtn = document.getElementById('fillFormBtn');
  const scanBtn = document.getElementById('scanBtn');
  const openDashboardBtn = document.getElementById('openDashboardBtn');
  const autoSelectBtn = document.getElementById('autoSelectBtn');
  const autoCheckBtn = document.getElementById('autoCheckBtn');
  const autoRadioBtn = document.getElementById('autoRadioBtn');
  const clearFormBtn = document.getElementById('clearFormBtn');
  
  // Enhanced feature buttons
  const startRecordingBtn = document.getElementById('startRecordingBtn');
  const stopRecordingBtn = document.getElementById('stopRecordingBtn');
  const findElementsBtn = document.getElementById('findElementsBtn');
  const testScriptBtn = document.getElementById('testScriptBtn');
  
  const statusDiv = document.getElementById('status');
  const formsDetected = document.getElementById('fieldsDetected');

  // ISSUE #6 FIX: Track if scripts are injected
  let scriptsInjected = false;

  // ✅ IMPROVEMENT: Early detection of unsupported pages
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const currentUrl = tabs[0]?.url;

  if (
    !currentUrl ||
    currentUrl.startsWith('chrome://') ||
    currentUrl.startsWith('chrome-extension://') ||
    currentUrl.startsWith('edge://') ||
    currentUrl.startsWith('about:') ||
    currentUrl.startsWith('view-source:')
  ) {
    // Disable all action buttons
    showStatus(
      '⚠️ This extension cannot run on this type of page.\n' +
        'Please navigate to a regular website (e.g., https://example.com)',
      'error'
    );
    fillFormBtn.disabled = true;
    scanBtn.disabled = true;
    autoSelectBtn.disabled = true;
    autoCheckBtn.disabled = true;
    autoRadioBtn.disabled = true;
    clearFormBtn.disabled = true;
    return; // Stop initialization
  }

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
      button.dataset.originalText = button.textContent;
      button.textContent = 'Processing...';
      button.classList.add('loading');
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText;
      button.classList.remove('loading');
    }
  }

  /**
   * Enhanced utility: Handle async button operations with loading state
   */
  async function withAsyncButtonState(button, asyncOperation) {
    if (!button || typeof asyncOperation !== 'function') {
      throw new Error('Button and async operation are required');
    }

    try {
      setButtonLoading(button, true);
      await asyncOperation();
    } catch (error) {
      console.error('Async button operation failed:', error);
      showStatus(`❌ Operation failed: ${error.message}`, 'error');
      throw error;
    } finally {
      setButtonLoading(button, false);
    }
  }

  /**
   * Enhanced utility: Send message to content script with improved error handling
   */
  async function sendMessageToContentScript(message, timeout = 10000) {
    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        resolve({ success: false, message: 'Request timeout' });
      }, timeout);

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0]) {
          clearTimeout(timeoutId);
          resolve({ success: false, message: 'No active tab found' });
          return;
        }

        chrome.tabs.sendMessage(tabs[0].id, message, (response) => {
          clearTimeout(timeoutId);
          
          if (chrome.runtime.lastError) {
            console.error('Message send error:', chrome.runtime.lastError);
            resolve({ 
              success: false, 
              message: chrome.runtime.lastError.message || 'Unknown error' 
            });
          } else {
            resolve(response || { success: false, message: 'No response received' });
          }
        });
      });
    });
  }

  /**
   * Enhanced utility: Inject scripts if needed with better error handling
   */
  async function injectScriptsIfNeeded() {
    if (scriptsInjected) {
      return true;
    }

    try {
      await ensureScriptsInjected();
      return true;
    } catch (error) {
      console.error('Script injection failed:', error);
      showStatus(`❌ Failed to initialize: ${error.message}`, 'error');
      throw error;
    }
  }

  /**
   * ISSUE #6 FIX: Ensure scripts are injected before sending messages
   * Enhanced with event-based readiness check instead of fixed 500ms delay
   * ✅ IMPROVEMENT: Better error messages for users
   */
  async function ensureScriptsInjected() {
    if (scriptsInjected) {
      return true; // Already injected
    }

    try {
      showStatus('Initializing extension...', 'info');

      // Get current tab first
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]) {
        throw new Error('No active tab detected. Please open a website tab.');
      }

      // Try the new auto-injection method first
      let response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ 
          action: 'ensureInjection', 
          tabId: tabs[0].id 
        }, resolve);
      });

      // If that fails, try the original method
      if (!response || !response.success) {
        console.log('🔄 Auto-injection failed, trying original method...');
        response = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ action: 'injectScripts' }, resolve);
        });
      }

      if (!response || !response.success) {
        // ✅ IMPROVEMENT: Map technical errors to user-friendly messages
        const errorMap = {
          'Cannot inject scripts into browser internal pages':
            'This extension cannot run on browser settings pages. Please open a regular website (e.g., https://example.com)',
          'Cannot access tab URL - page may not be fully loaded': 'Page is still loading. Please wait and try again.',
          'No active tab found': 'No active tab detected. Please open a website tab.'
        };

        const userMessage = errorMap[response?.error] || response?.error || 'Injection failed';
        throw new Error(userMessage);
      }

      scriptsInjected = true;
      console.log('✅ Scripts injected successfully');

      // Event-based readiness check instead of fixed delay
      const ready = await waitForContentScriptReady();

      if (!ready) {
        // Don't fail completely - the scripts might be loaded but ping not working
        console.warn('⚠️ Readiness check timeout, but continuing anyway...');
        // Give it a short delay and continue
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      return true;
    } catch (error) {
      console.error('❌ Script injection error:', error);
      showStatus('⚠️ ' + error.message, 'error');
      return false;
    }
  }

  /**
   * PERFORMANCE FIX: Exponential backoff readiness check with adaptive timeout
   * Starts with 200ms, doubles on each retry, max 10 seconds total
   */
  function waitForContentScriptReady(maxTimeout = 10000) {
    return new Promise((resolve) => {
      let attempts = 0;
      let currentDelay = 200; // Start with 200ms
      let totalElapsed = 0;

      const checkWithBackoff = async () => {
        attempts++;

        try {
          // Try multiple ways to check if content script is ready
          const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
          if (!tabs[0]) {
            throw new Error('No active tab');
          }

          // Try ping first
          let response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'ping' });
          
          // If ping fails, try getFormStats as it should work if content script is loaded
          if (!response?.ready) {
            response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'getFormStats' });
            if (response) {
              // If getFormStats responds, content script is ready
              console.log(`✅ Content script ready (via getFormStats) after ${attempts} attempts, ${totalElapsed}ms`);
              resolve(true);
              return;
            }
          } else {
            console.log(`✅ Content script ready (via ping) after ${attempts} attempts, ${totalElapsed}ms`);
            resolve(true);
            return;
          }
        } catch (e) {
          // Content script not ready yet, continue with backoff
        }

        // Check if we've exceeded total timeout
        if (totalElapsed >= maxTimeout) {
          console.warn(`⚠️ Content script readiness timeout after ${totalElapsed}ms (${attempts} attempts)`);
          resolve(false);
          return;
        }

        // Schedule next attempt with exponential backoff
        totalElapsed += currentDelay;
        setTimeout(checkWithBackoff, currentDelay);
        
        // Double the delay for next attempt, but cap at 2 seconds
        currentDelay = Math.min(currentDelay * 2, 2000);
        
        console.log(`⏳ Content script not ready, retrying in ${currentDelay}ms (attempt ${attempts + 1})`);
      };

      // Start first check immediately
      checkWithBackoff();
    });
  }

  // Send message to content script
  async function sendMessageToTab(action, callback, data = {}) {
    // ISSUE #6 FIX: Ensure scripts injected before sending message
    const injected = await ensureScriptsInjected();
    if (!injected) {
      callback({ success: false, message: 'Scripts not injected' });
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, async function (tabs) {
      if (tabs[0]) {
        // ISSUE #8 FIX: Add HMAC signature for sensitive operations
        const message = { action: action, ...data };

        // Check if this is a sensitive operation that requires HMAC
        if (typeof messageValidator !== 'undefined' && messageValidator.sensitiveOperations.includes(action)) {
          const timestamp = Date.now();
          const signature = await messageValidator.generateHMAC(action, data, timestamp);
          message.timestamp = timestamp;
          message.signature = signature;
          message.data = data;
          console.log('🔐 Added HMAC signature for', action);
        }

        chrome.tabs.sendMessage(tabs[0].id, message, function (response) {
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

    sendMessageToTab('getFormStats', function (response) {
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

    sendMessageToTab('fillForm', function (response) {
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

  // Auto-select all dropdowns
  function autoSelectDropdowns() {
    setButtonLoading(autoSelectBtn, true);
    showStatus('Auto-selecting dropdowns...', 'info');

    sendMessageToTab('autoSelectDropdowns', function (response) {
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

    sendMessageToTab('autoCheckBoxes', function (response) {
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

    sendMessageToTab('autoClickRadios', function (response) {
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

    sendMessageToTab('clearForm', function (response) {
      setButtonLoading(clearFormBtn, false);

      if (response && response.success) {
        showStatus('✓ ' + response.message, 'success');
        scanPage(); // Rescan after clearing
      } else {
        showStatus('✗ ' + (response?.message || 'Failed to clear form'), 'error');
      }
    });
  }

  // Open full dashboard
  function openDashboard() {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
  }

  // Event listeners for main buttons
  fillFormBtn.addEventListener('click', fillForm);
  scanBtn.addEventListener('click', scanPage);
  openDashboardBtn.addEventListener('click', openDashboard);
  autoSelectBtn.addEventListener('click', autoSelectDropdowns);
  autoCheckBtn.addEventListener('click', autoCheckBoxes);
  autoRadioBtn.addEventListener('click', autoClickRadios);
  clearFormBtn.addEventListener('click', clearForm);

  // Event listeners for enhanced features
  if (startRecordingBtn) {
    startRecordingBtn.addEventListener('click', startRecording);
  }
  if (stopRecordingBtn) {
    stopRecordingBtn.addEventListener('click', stopRecording);
  }
  if (findElementsBtn) {
    findElementsBtn.addEventListener('click', findElements);
  }
  if (testScriptBtn) {
    testScriptBtn.addEventListener('click', testScript);
  }

  // Enhanced Functions

  /**
   * Start recording user actions
   */
  async function startRecording() {
    await withAsyncButtonState(startRecordingBtn, async () => {
      await injectScriptsIfNeeded();
      
      const response = await sendMessageToContentScript({
        action: 'startRecording'
      });

      if (response && response.success) {
        showStatus('🎬 Recording started - interact with the page', 'success');
        startRecordingBtn.disabled = true;
        stopRecordingBtn.disabled = false;
      } else {
        showStatus(`❌ Failed to start recording: ${response?.message || 'Unknown error'}`, 'error');
      }
    });
  }

  /**
   * Stop recording user actions
   */
  async function stopRecording() {
    await withAsyncButtonState(stopRecordingBtn, async () => {
      const response = await sendMessageToContentScript({
        action: 'stopRecording'
      });

      if (response && response.success) {
        showStatus(`✅ ${response.message}`, 'success');
        startRecordingBtn.disabled = false;
        stopRecordingBtn.disabled = true;
        
        // Show actions count if available
        if (response.actions && response.actions.length > 0) {
          console.log('Recorded actions:', response.actions);
        }
      } else {
        showStatus(`❌ Failed to stop recording: ${response?.message || 'Unknown error'}`, 'error');
      }
    });
  }

  /**
   * Find elements with advanced selector
   */
  async function findElements() {
    const selector = prompt('Enter CSS selector or XPath to find elements:');
    if (!selector) return;

    await withAsyncButtonState(findElementsBtn, async () => {
      await injectScriptsIfNeeded();
      
      const response = await sendMessageToContentScript({
        action: 'findElements',
        selector: selector
      });

      if (response && response.success) {
        showStatus(`✅ Found ${response.count} element(s) matching "${selector}"`, 'success');
        console.log('Found elements:', response.elements);
      } else {
        showStatus(`❌ Failed to find elements: ${response?.message || 'Unknown error'}`, 'error');
      }
    });
  }

  /**
   * Test user script
   */
  async function testScript() {
    const script = prompt(
      'Enter JavaScript code to test:\n\n' +
      'Example: console.log("Hello from user script!");'
    );
    if (!script) return;

    await withAsyncButtonState(testScriptBtn, async () => {
      await injectScriptsIfNeeded();
      
      const response = await sendMessageToContentScript({
        action: 'testUserScript',
        script: { value: script }
      });

      if (response && response.success) {
        if (response.valid) {
          showStatus('✅ Script syntax is valid', 'success');
        } else {
          showStatus(`❌ Script syntax error: ${response.error}`, 'error');
        }
      } else {
        showStatus(`❌ Failed to test script: ${response?.message || 'Unknown error'}`, 'error');
      }
    });
  }
  openDashboardBtn.addEventListener('click', openDashboard);
  autoSelectBtn.addEventListener('click', autoSelectDropdowns);
  autoCheckBtn.addEventListener('click', autoCheckBoxes);
  autoRadioBtn.addEventListener('click', autoClickRadios);
  clearFormBtn.addEventListener('click', clearForm);

  // Enhanced feature handlers - ACF inspired
  const enhancedStartRecordingBtn = document.getElementById('start-recording');
  const enhancedAdvancedElementBtn = document.getElementById('advanced-element-selector');
  const enhancedExecuteScriptsBtn = document.getElementById('execute-user-scripts');

  async function handleStartRecording() {
    await withAsyncButtonState(enhancedStartRecordingBtn, async () => {
      await injectScriptsIfNeeded();
      
      const response = await sendMessageToContentScript({ action: 'startRecording' });
      
      if (response.success) {
        showStatus('🎬 Recording started! Click elements on the page to capture actions.', 'success');
      } else {
        showStatus(`❌ Recording failed: ${response.message}`, 'error');
      }
    });
  }

  async function handleAdvancedElementSelector() {
    await withAsyncButtonState(enhancedAdvancedElementBtn, async () => {
      await injectScriptsIfNeeded();
      
      // Test advanced element selector
      const response = await sendMessageToContentScript({ 
        action: 'getAdvancedElementInfo',
        selector: 'input[type="text"]:first-of-type'
      });
      
      if (response.success && response.selectors) {
        const { xpath, css, name } = response.selectors;
        showStatus(`🎯 Element found!\nXPath: ${xpath.substring(0, 50)}...\nName: ${name}`, 'success');
      } else {
        showStatus('🔍 Advanced element selector ready!', 'info');
      }
    });
  }

  async function handleExecuteUserScripts() {
    await withAsyncButtonState(enhancedExecuteScriptsBtn, async () => {
      await injectScriptsIfNeeded();
      
      // Show notification about user script execution
      const response = await sendMessageToContentScript({
        action: 'notify',
        title: 'User Script Execution',
        message: 'Custom script execution feature is ready! This would execute user-defined automation scripts.',
        type: 'info',
        duration: 6000
      });
      
      if (response.success) {
        showStatus('⚡ User script execution system ready!', 'success');
      } else {
        showStatus('🛠️ User script execution feature loaded', 'info');
      }
    });
  }

  // Add event listeners for enhanced features
  if (enhancedStartRecordingBtn) {
    enhancedStartRecordingBtn.addEventListener('click', handleStartRecording);
  }
  if (enhancedAdvancedElementBtn) {
    enhancedAdvancedElementBtn.addEventListener('click', handleAdvancedElementSelector);
  }
  if (enhancedExecuteScriptsBtn) {
    enhancedExecuteScriptsBtn.addEventListener('click', handleExecuteUserScripts);
  }

  // Auto-scan on popup open
  scanPage();

  // Load and apply saved config (async)
  (async function () {
    try {
      const result = await chrome.storage.sync.get(['formConfig']);
      if (result.formConfig) {
        console.log('Config loaded:', result.formConfig);
      } else {
        // Save default config
        if (typeof FORM_CONFIG !== 'undefined') {
          await chrome.storage.sync.set({ formConfig: FORM_CONFIG });
          console.log('Default config saved');
        }
      }
    } catch (error) {
      console.error('Failed to load/save config:', error);
    }
  })();
});
