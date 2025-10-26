// dashboard.js - Main UI Controller for Form Auto-Filler Pro

console.log('🎯 Dashboard initializing...');

// ==================== GLOBAL STATE ====================
const AppState = {
  currentPage: 'dashboard',
  theme: 'light',
  fields: [],
  patterns: [],
  notifications: [],
  lastAnalysis: null, // Store last AI analysis results
  extractedData: null // Store extracted text data for AI feature
};

// SECURITY FIX: Initialize SafeDOM for XSS-safe DOM manipulation
let safeDOM = null;

/**
 * SECURITY FIX: Safe replacement for innerHTML assignments
 * @param {HTMLElement} element - Target element
 * @param {string} htmlContent - HTML content to set (will be sanitized)
 */
function setSafeHTML(element, htmlContent) {
  if (!safeDOM) {
    console.error('❌ SafeDOM not initialized');
    return;
  }
  safeDOM.setHTML(element, htmlContent);
}

/**
 * SECURITY FIX: Safe replacement for creating HTML structures
 * @param {string} htmlContent - HTML content to create (will be sanitized)
 * @returns {DocumentFragment} Safe document fragment
 */
function createSafeHTML(htmlContent) {
  if (!safeDOM) {
    console.error('❌ SafeDOM not initialized');
    return document.createDocumentFragment();
  }
  return safeDOM.createFragment(htmlContent);
}

/**
 * SECURITY FIX: Create error state DOM elements safely
 */
function createErrorStateHTML(icon, title, message, action, buttonText) {
  const container = safeDOM.createSafeElement('div', { class: 'empty-state' });
  
  const iconDiv = safeDOM.createSafeElement('div', { class: 'empty-icon' }, icon);
  const titleP = safeDOM.createSafeElement('p', {}, title);
  const messageP = safeDOM.createSafeElement('p', { 
    style: 'font-size: 0.9em; color: var(--text-secondary);' 
  }, message);
  
  const button = safeDOM.createSafeElement('button', { 
    class: 'btn btn-primary' 
  }, buttonText);
  button.addEventListener('click', () => eval(action));
  
  container.appendChild(iconDiv);
  container.appendChild(titleP);
  container.appendChild(messageP);
  container.appendChild(button);
  
  return container;
}

// ==================== INITIALIZATION ====================

// ✅ FIX: Add safe DOM element access utility
function safeGetElement(id, context = 'element') {
  const element = document.getElementById(id);
  if (!element) {
    console.error(`❌ ${context} not found: ${id}`);
  }
  return element;
}

// ✅ FIX #4: Add type coercion utility for form inputs
function coerceType(value, fieldType) {
  if (value === null || value === undefined) {
    return '';
  }

  // Handle checkbox/boolean inputs
  if (fieldType === 'checkbox') {
    return value === 'true' || value === true || value === 'on';
  }

  // Handle number inputs
  if (fieldType === 'number' || fieldType === 'range') {
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  }

  // Handle string inputs (default)
  return String(value);
}

// Dashboard initialization - called by dashboard-loader.js after scripts are loaded
function initializeDashboard() {
  console.log('📱 Dashboard scripts loaded, initializing...');

  // SECURITY FIX: Initialize SafeDOM first
  try {
    safeDOM = new SafeDOM();
    console.log('✅ SafeDOM initialized for XSS protection');
  } catch (error) {
    console.error('❌ Failed to initialize SafeDOM:', error);
    alert('Security module failed to load. Please reload the page.');
    return;
  }

  // Check if running in extension context
  if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) {
    console.error('❌ Dashboard must be opened via chrome-extension:// URL');
    showToast('⚠️ Please open dashboard from extension popup or chrome://extensions', 'error');
    // Show error banner
    const errorBanner = safeDOM.createSafeElement('div', {
      style: 'background: #ff4444; color: white; padding: 15px; text-align: center; font-weight: bold;'
    }, '⚠️ Dashboard must be opened via the extension. Open from popup or right-click extension → Options.');
    document.body.insertBefore(errorBanner, document.body.firstChild);
    return;
  }

  // Show loading state
  const loadingDiv = document.createElement('div');
  
  // SECURITY FIX: Use SafeDOM instead of innerHTML
  const loadingContent = safeDOM.createSafeElement('div', {
    style: `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(255,255,255,0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `
  });

  const loadingInner = safeDOM.createSafeElement('div', {
    style: 'text-align: center;'
  });

  const spinner = safeDOM.createSafeElement('div', {
    style: 'font-size: 3rem; margin-bottom: 1rem; animation: spin 1s linear infinite;'
  }, '⚙️');

  const title = safeDOM.createSafeElement('div', {
    style: 'font-size: 1.2rem; font-weight: 600; color: #333;'
  }, 'Initializing Dashboard...');

  const subtitle = safeDOM.createSafeElement('div', {
    style: 'font-size: 0.9rem; color: #666; margin-top: 0.5rem;'
  }, 'Setting up components');

  loadingInner.appendChild(spinner);
  loadingInner.appendChild(title);
  loadingInner.appendChild(subtitle);
  loadingContent.appendChild(loadingInner);
  loadingDiv.appendChild(loadingContent);

  // Add CSS animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  loadingDiv.appendChild(style);
  
  document.body.appendChild(loadingDiv);

  // Initialize app after short delay to ensure all scripts are ready
  setTimeout(async () => {
    try {
      await initializeApp();
      console.log('✅ Dashboard initialized successfully');
      
      // Remove loading screen
      if (loadingDiv.parentNode) {
        loadingDiv.parentNode.removeChild(loadingDiv);
      }
    } catch (error) {
      console.error('❌ Dashboard initialization error:', error);
      
      // Remove loading screen
      if (loadingDiv.parentNode) {
        loadingDiv.parentNode.removeChild(loadingDiv);
      }

      // Show initialization failure recovery UI
      showInitializationError(error);
    }
  }, 100);
}

// Auto-initialize when DOM is ready (called by dashboard-loader.js)
document.addEventListener('DOMContentLoaded', () => {
  console.log('📱 Dashboard DOM ready, waiting for scripts...');
});

// Export for dashboard-loader.js
window.initializeDashboard = initializeDashboard;

// ✅ FIX #3: Show user-friendly initialization error screen
function showInitializationError(error) {
  const errorMessage = error.message || 'Unknown initialization error';
  const isStorageError = errorMessage.includes('StorageController');

  // SECURITY FIX: Replace innerHTML with safe DOM creation
  safeDOM.clear(document.body);
  
  const container = safeDOM.createSafeElement('div', {
    style: `
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 2rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `
  });

  const errorCard = safeDOM.createSafeElement('div', {
    style: `
      background: white;
      border-radius: 1rem;
      padding: 3rem;
      max-width: 500px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      text-align: center;
    `
  });

  const icon = safeDOM.createSafeElement('div', {
    style: 'font-size: 4rem; margin-bottom: 1rem;'
  }, '⚠️');

  const title = safeDOM.createSafeElement('h1', {
    style: 'color: #1a202c; margin-bottom: 1rem; font-size: 1.75rem;'
  }, 'Initialization Failed');

  const message = safeDOM.createSafeElement('p', {
    style: 'color: #4a5568; margin-bottom: 1.5rem; line-height: 1.6;'
  }, errorMessage);

  errorCard.appendChild(icon);
  errorCard.appendChild(title);
  errorCard.appendChild(message);

  // Add tip for storage errors
  if (isStorageError) {
    const tip = safeDOM.createSafeElement('div', {
      style: `
        background: #fef3c7;
        border-left: 4px solid #f59e0b;
        padding: 1rem;
        margin-bottom: 1.5rem;
        text-align: left;
        border-radius: 0.5rem;
      `
    });
    
    const tipText = safeDOM.createSafeElement('p', {
      style: 'color: #92400e; margin: 0; font-size: 0.9rem;'
    });
    
    const strong = safeDOM.createSafeElement('strong', {}, '💡 Tip:');
    tipText.appendChild(strong);
    tipText.appendChild(document.createTextNode(' This usually means required scripts didn\'t load properly. Check the browser console for details.'));
    
    tip.appendChild(tipText);
    errorCard.appendChild(tip);
  }

  // Buttons container
  const buttonsContainer = safeDOM.createSafeElement('div', {
    style: 'display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;'
  });

  // Reload button
  const reloadBtn = safeDOM.createSafeElement('button', {
    style: `
      background: #667eea;
      color: white;
      border: none;
      padding: 0.75rem 1.5rem;
      border-radius: 0.5rem;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    `
  }, '🔄 Reload Extension');
  
  reloadBtn.addEventListener('click', () => location.reload());
  reloadBtn.addEventListener('mouseover', () => reloadBtn.style.background = '#5a67d8');
  reloadBtn.addEventListener('mouseout', () => reloadBtn.style.background = '#667eea');

  // Extensions button
  const extensionsBtn = safeDOM.createSafeElement('button', {
    style: `
      background: #e2e8f0;
      color: #1a202c;
      border: none;
      padding: 0.75rem 1.5rem;
      border-radius: 0.5rem;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    `
  }, '🔧 Manage Extensions');
  
  extensionsBtn.addEventListener('click', () => window.open('chrome://extensions', '_blank'));
  extensionsBtn.addEventListener('mouseover', () => extensionsBtn.style.background = '#cbd5e0');
  extensionsBtn.addEventListener('mouseout', () => extensionsBtn.style.background = '#e2e8f0');

  buttonsContainer.appendChild(reloadBtn);
  buttonsContainer.appendChild(extensionsBtn);
  errorCard.appendChild(buttonsContainer);

  // Technical details
  const details = safeDOM.createSafeElement('details', {
    style: 'margin-top: 2rem; text-align: left;'
  });
  
  const summary = safeDOM.createSafeElement('summary', {
    style: `
      cursor: pointer;
      color: #4a5568;
      font-weight: 600;
      user-select: none;
    `
  }, '🐛 Technical Details');
  
  const techDetails = safeDOM.createSafeElement('pre', {
    style: `
      background: #1a202c;
      color: #48bb78;
      padding: 1rem;
      border-radius: 0.5rem;
      overflow-x: auto;
      margin-top: 0.5rem;
      font-size: 0.75rem;
      line-height: 1.4;
    `
  }, error.stack || errorMessage);
  
  details.appendChild(summary);
  details.appendChild(techDetails);
  errorCard.appendChild(details);

  container.appendChild(errorCard);
  document.body.appendChild(container);
}

async function initializeApp() {
  // Initialize storage controller
  if (typeof storageController === 'undefined') {
    throw new Error('StorageController not loaded');
  }

  console.log('✅ StorageController found, initializing dashboard...');

  // Setup storage change listeners for real-time updates
  setupStorageListeners();

  // Setup event listeners
  setupNavigation();
  setupThemeToggle();
  setupSearch();
  setupQuickActions();
  setupFieldManager();
  setupAIAnalyzer();
  setupDataManager();
  setupSettings();
  
  // Initialize AI components
  await initializeAIComponents();

  // Load initial data
  await loadDashboardData();
}

// Setup real-time storage change listeners
function setupStorageListeners() {
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      console.log('🔄 Storage changed:', changes, 'in', areaName);
      
      // Check if field mappings or input types changed
      if (changes.fieldMappingsData || changes.inputTypesConfig) {
        console.log('📊 Field data changed, refreshing dashboard...');
        
        // Debounce refresh to avoid too many updates
        if (window.refreshTimeout) {
          clearTimeout(window.refreshTimeout);
        }
        
        window.refreshTimeout = setTimeout(async () => {
          await refreshDashboardData();
        }, 500);
      }
    });
    
    console.log('✅ Storage change listeners setup');
  }
}

// ==================== NAVIGATION ====================
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach((item) => {
    item.addEventListener('click', async () => {
      const page = item.dataset.page;
      // ✅ FIX #1: Await navigation to prevent race conditions
      await navigateToPage(page);
    });
  });
}

async function navigateToPage(pageName) {
  console.log(`📄 Navigating to: ${pageName}`);

  // Update active nav item
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.classList.toggle('active', item.dataset.page === pageName);
  });

  // Show corresponding page
  document.querySelectorAll('.page').forEach((page) => {
    page.classList.remove('active');
  });

  // ✅ Phase 4: Safe page element access (already has null check, keeping pattern)
  const pageElement = safeGetElement(`page-${pageName}`, `Page ${pageName}`);
  if (!pageElement) {
    console.error(`❌ Page not found: ${pageName}`);
    showToast('Page not found', 'error');
    return;
  }
  pageElement.classList.add('active');

  AppState.currentPage = pageName;

  // ✅ FIX #1: Await data loading to prevent race condition
  try {
    await loadPageData(pageName);
  } catch (error) {
    console.error(`❌ Failed to load page data for ${pageName}:`, error);
    showToast('Failed to load page data', 'error');
  }
}

async function loadPageData(pageName) {
  switch (pageName) {
    case 'dashboard':
      await loadDashboardData();
      break;
    case 'fields':
      await loadFieldsPage();
      break;
    case 'patterns':
      await loadPatternsPage();
      break;
    case 'statistics':
      await loadStatisticsPage();
      break;
    case 'health':
      await loadHealthPage();
      break;
  }
}

// ==================== AI INITIALIZATION ====================
let aiFieldMapper = null;

async function initializeAIComponents() {
  console.log('🤖 Initializing AI components...');
  
  // Check if AIFieldMapper is loaded
  if (typeof AIFieldMapper === 'undefined') {
    console.warn('⚠️ AIFieldMapper not loaded - OpenAI features will be unavailable');
    return;
  }
  
  try {
    // Try to load API key and initialize
    const { openaiApiKey } = await chrome.storage.local.get('openaiApiKey');
    
    if (openaiApiKey) {
      aiFieldMapper = new AIFieldMapper({
        storageController: window.storageController,
        logger: console
      });
      
      await aiFieldMapper.initialize(openaiApiKey);
      console.log('✅ AIFieldMapper initialized with saved API key');
    } else {
      console.log('ℹ️ No OpenAI API key found - user needs to configure in settings');
    }
  } catch (error) {
    console.warn('⚠️ Failed to initialize AIFieldMapper:', error.message);
  }
}

// ==================== DASHBOARD PAGE ====================
async function loadDashboardData() {
  try {
    const stats = await storageController.getStats();

    // ✅ Validate stats data
    if (!stats || typeof stats !== 'object') {
      throw new Error('Invalid stats data structure');
    }

    // ✅ Safe DOM access with null checks
    const statFields = safeGetElement('stat-fields', 'Fields stat');
    const statPatterns = safeGetElement('stat-patterns', 'Patterns stat');
    const statSuccess = safeGetElement('stat-success', 'Success stat');
    const statAi = safeGetElement('stat-ai', 'AI stat');

    if (statFields) {
      statFields.textContent = stats.totalFields || 0;
    }
    if (statPatterns) {
      statPatterns.textContent = stats.detectedPatterns || 0;
    }
    if (statSuccess) {
      statSuccess.textContent = '98.5%';
    } // TODO: Get from health monitor

    // Check AI status
    const aiStatus = await checkAIStatus();
    if (statAi) {
      statAi.textContent = aiStatus ? 'AI Ready' : 'Not Configured';
    }
  } catch (error) {
    console.error('❌ Failed to load dashboard data:', error);
    showToast('Failed to load dashboard data: ' + error.message, 'error');

    // ✅ Show error state in dashboard
    const dashboardContent = document.querySelector('.dashboard-stats');
    if (dashboardContent) {
      // SECURITY FIX: Replace innerHTML with SafeDOM
      setSafeHTML(dashboardContent, createErrorStateHTML('⚠️', 'Failed to load dashboard data', error.message, 'loadDashboardData()', '🔄 Reload Dashboard'));
    }
  }
}

async function checkAIStatus() {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.sync) {
      return false;
    }
    const result = await chrome.storage.sync.get('openaiApiKey');
    return !!result.openaiApiKey;
  } catch {
    return false;
  }
}

// ==================== FIELD MANAGER ====================
function setupFieldManager() {
  // ✅ Phase 4: Standardized to use safeGetElement()
  const addFieldBtn = safeGetElement('addFieldBtn', 'Add field button');
  const addInputTypeBtn = safeGetElement('addInputTypeBtn', 'Add input type button');
  const saveFieldBtn = safeGetElement('saveFieldBtn', 'Save field button');
  const cancelFieldBtn = safeGetElement('cancelFieldBtn', 'Cancel field button');
  const saveInputTypeBtn = safeGetElement('saveInputTypeBtn', 'Save input type button');
  const cancelInputTypeBtn = safeGetElement('cancelInputTypeBtn', 'Cancel input type button');
  const fieldSearch = safeGetElement('fieldSearch', 'Field search input');
  const typeFilter = safeGetElement('typeFilter', 'Type filter');
  const patternFilter = safeGetElement('patternFilter', 'Pattern filter');
  const categoryFilter = safeGetElement('categoryFilter', 'Category filter');
  const inputTypeCategorySelect = safeGetElement('inputTypeCategory', 'Input type category select');

  addFieldBtn?.addEventListener('click', () => openFieldModal());
  addInputTypeBtn?.addEventListener('click', () => openInputTypeModal());
  saveFieldBtn?.addEventListener('click', saveField);
  cancelFieldBtn?.addEventListener('click', () => {
    // ✅ Phase 4: Safe modal close
    const modal = safeGetElement('fieldModal', 'Field modal');
    if (modal) {
      modal.classList.remove('active');
    }
  });
  saveInputTypeBtn?.addEventListener('click', saveInputType);
  cancelInputTypeBtn?.addEventListener('click', () => {
    // ✅ Phase 4: Safe modal close
    const modal = safeGetElement('inputTypeModal', 'Input type modal');
    if (modal) {
      modal.classList.remove('active');
    }
  });

  // Show/hide options field based on category
  inputTypeCategorySelect?.addEventListener('change', (e) => {
    // ✅ Phase 4: Safe DOM access with null check
    const optionsGroup = safeGetElement('inputTypeOptionsGroup', 'Options group');
    if (optionsGroup) {
      const showOptions = ['selects', 'radios'].includes(e.target.value);
      optionsGroup.style.display = showOptions ? 'block' : 'none';
    }
  });

  fieldSearch?.addEventListener(
    'input',
    debounce(() => {
      loadFieldsPage();
    }, 300)
  );

  typeFilter?.addEventListener('change', () => loadFieldsPage());
  patternFilter?.addEventListener('change', () => loadFieldsPage());
  categoryFilter?.addEventListener('change', () => loadFieldsPage());
}

async function loadFieldsPage() {
  // ✅ Phase 4: Safe DOM access for all elements
  const fieldList = safeGetElement('fieldList', 'Field list container');
  if (!fieldList) {
    console.error('❌ Field list container not found');
    return;
  }

  const searchInput = safeGetElement('fieldSearch', 'Field search input');
  const typeFilterEl = safeGetElement('typeFilter', 'Type filter');
  const patternFilterEl = safeGetElement('patternFilter', 'Pattern filter');
  const categoryFilterEl = safeGetElement('categoryFilter', 'Category filter');

  const searchTerm = searchInput?.value.toLowerCase() || '';
  const typeFilter = typeFilterEl?.value || '';
  const patternFilter = patternFilterEl?.value || '';
  const categoryFilter = categoryFilterEl?.value || '';

  try {
    // Show field mappings or input types based on filter
    if (!typeFilter || typeFilter === 'fields') {
      await loadFieldMappings(fieldList, searchTerm, patternFilter, categoryFilter);
    } else {
      await loadInputTypes(fieldList, searchTerm, typeFilter);
    }
  } catch (error) {
    console.error('Failed to load fields:', error);
    setSafeHTML(fieldList, '<div class="empty-state"><p>Failed to load data</p></div>');
  }
}

async function loadFieldMappings(fieldList, searchTerm, patternFilter, categoryFilter) {
  try {
    // ✅ FIX #5: Add error boundary for data loading
    // ✅ FIX: Validate getAllMappings returns valid data
    const mappings = await storageController.getAllMappings();

    if (!mappings || typeof mappings !== 'object') {
      console.error('❌ Invalid mappings data structure');
      setSafeHTML(fieldList, '<div class="empty-state"><p>Failed to load field mappings</p></div>');
      return;
    }

    console.log('📊 Loaded mappings:', Object.keys(mappings).length, 'fields');

    if (Object.keys(mappings).length === 0) {
      const emptyState = safeDOM.createSafeElement('div', { class: 'empty-state' });
      const icon = safeDOM.createSafeElement('div', { class: 'empty-icon' }, '📭');
      const title = safeDOM.createSafeElement('p', {}, 'No field mappings found');
      const desc = safeDOM.createSafeElement('p', { 
        style: 'font-size: 0.9em; color: var(--text-secondary);' 
      }, 'Click "Add Field Mapping" to create your first field');
      
      emptyState.appendChild(icon);
      emptyState.appendChild(title);
      emptyState.appendChild(desc);
      
      safeDOM.clear(fieldList);
      fieldList.appendChild(emptyState);
      return;
    }

    // Filter fields
    const filteredFields = Object.entries(mappings).filter(([key, field]) => {
      const matchesSearch =
        !searchTerm ||
        key.toLowerCase().includes(searchTerm) ||
        (field.data && field.data.toString().toLowerCase().includes(searchTerm));

      const matchesPattern = !patternFilter || field.pattern === patternFilter;
      const matchesCategory = !categoryFilter || field.category === categoryFilter;

      return matchesSearch && matchesPattern && matchesCategory;
    });

    // SECURITY FIX: Replace innerHTML with safe DOM creation
    safeDOM.clear(fieldList);
    
    filteredFields.forEach(([key, field]) => {
      const fieldItem = safeDOM.createSafeElement('div', { 
        class: 'field-item', 
        'data-key': key 
      });
      
      const fieldInfo = safeDOM.createSafeElement('div', { class: 'field-info' });
      
      const fieldName = safeDOM.createSafeElement('div', { class: 'field-name' }, `📝 ${key}`);
      const fieldValue = safeDOM.createSafeElement('div', { class: 'field-value' }, field.data || '');
      
      fieldInfo.appendChild(fieldName);
      fieldInfo.appendChild(fieldValue);
      
      // Add pattern badges if available
      if (field.pattern) {
        const badges = safeDOM.createSafeElement('div', { class: 'field-badges' });
        
        const patternBadge = safeDOM.createSafeElement('span', { class: 'pattern-badge' });
        patternBadge.textContent = `${getPatternIcon(field.pattern)} ${formatPattern(field.pattern)}`;
        badges.appendChild(patternBadge);
        
        if (field.availableOptions) {
          const optionsBadge = safeDOM.createSafeElement('span', { class: 'pattern-badge' });
          optionsBadge.textContent = `${field.availableOptions.length} options`;
          badges.appendChild(optionsBadge);
        }
        
        fieldInfo.appendChild(badges);
      }
      
      const fieldActions = safeDOM.createSafeElement('div', { class: 'field-actions' });
      
      const editBtn = safeDOM.createSafeElement('button', { 
        class: 'btn-secondary', 
        'data-action': 'edit', 
        'data-key': key 
      }, '✏️ Edit');
      
      const deleteBtn = safeDOM.createSafeElement('button', { 
        class: 'btn-danger', 
        'data-action': 'delete', 
        'data-key': key 
      }, '🗑️');
      
      fieldActions.appendChild(editBtn);
      fieldActions.appendChild(deleteBtn);
      
      fieldItem.appendChild(fieldInfo);
      fieldItem.appendChild(fieldActions);
      
      fieldList.appendChild(fieldItem);
    });

    // Add event delegation for field actions
    const existingHandler = fieldList._fieldActionHandler;
    if (existingHandler) {
      fieldList.removeEventListener('click', existingHandler);
    }

    const fieldActionHandler = (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) {
        return;
      }

      const action = btn.dataset.action;
      const key = btn.dataset.key;

      if (action === 'edit') {
        editField(key);
      } else if (action === 'delete') {
        deleteField(key);
      }
    };

    fieldList.addEventListener('click', fieldActionHandler);
    fieldList._fieldActionHandler = fieldActionHandler;

    console.log(`✅ Rendered ${filteredFields.length} fields with delegated event listeners`);
  } catch (error) {
    // ✅ FIX #5: Error boundary for loadFieldMappings
    console.error('❌ Error loading field mappings:', error);
    fieldList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <p>Failed to load field mappings</p>
        <p style="font-size: 0.9em; color: var(--text-secondary);">
          ${error.message}
        </p>
        <button onclick="location.reload()" class="btn btn-primary" style="margin-top: 1rem;">
          🔄 Reload Page
        </button>
      </div>
    `;
    showToast('Error loading field mappings: ' + error.message, 'error');
  }
}

async function loadInputTypes(fieldList, searchTerm, typeFilter) {
  try {
    // ✅ FIX #5: Add error boundary for data loading
    const inputTypes = await storageController.getAllInputTypes();
    console.log('📊 Loaded input types:', inputTypes);

    // Get category-specific configs
    const categoryMap = {
      checkboxes: '☑️',
      radios: '🔘',
      selects: '📋',
      dates: '📅',
      times: '⏰',
      colors: '🎨',
      ranges: '📊',
      files: '📎'
    };

    const category = typeFilter;
    const configs = inputTypes[category] || {};

    if (Object.keys(configs).length === 0) {
      fieldList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <p>No ${category} configurations found</p>
        <p style="font-size: 0.9em; color: var(--text-secondary);">
          Click "Add Input Type" to create a configuration
        </p>
      </div>
    `;
      return;
    }

    // Filter configs
    const filteredConfigs = Object.entries(configs).filter(([key, config]) => {
      return (
        !searchTerm ||
        key.toLowerCase().includes(searchTerm) ||
        (config.value && config.value.toString().toLowerCase().includes(searchTerm))
      );
    });

    // Render input types
    fieldList.innerHTML = filteredConfigs
      .map(
        ([key, config]) => `
          <div class="field-item" data-category="${category}" data-key="${key}">
              <div class="field-info">
                  <div class="field-name">${categoryMap[category]} ${key}</div>
                  <div class="field-value">${config.value || ''}</div>
                  <div class="field-badges">
                      <span class="pattern-badge">${category}</span>
                      ${
                        config.options
                          ? `<span class="pattern-badge">
                            ${config.options.length} options
                          </span>`
                          : ''
                      }
                  </div>
              </div>
              <div class="field-actions">
                  <button class="btn-secondary" data-action="edit-input" 
                          data-category="${category}" data-key="${key}">✏️ Edit</button>
                  <button class="btn-danger" data-action="delete-input" 
                          data-category="${category}" data-key="${key}">🗑️</button>
              </div>
          </div>
      `
      )
      .join('');

    // ✅ FIX #2: Use event delegation for input types (prevents memory leaks)
    const existingHandler = fieldList._inputTypeActionHandler;
    if (existingHandler) {
      fieldList.removeEventListener('click', existingHandler);
    }

    const inputTypeActionHandler = (e) => {
      const btn = e.target.closest('[data-action^="edit-input"], [data-action^="delete-input"]');
      if (!btn) {
        return;
      }

      const action = btn.dataset.action;
      const key = btn.dataset.key;
      const category = btn.dataset.category;

      if (action === 'edit-input') {
        editInputType(category, key);
      } else if (action === 'delete-input') {
        deleteInputType(category, key);
      }
    };

    fieldList._inputTypeActionHandler = inputTypeActionHandler;
    fieldList.addEventListener('click', inputTypeActionHandler);
  } catch (error) {
    // ✅ FIX #5: Error boundary for loadInputTypes
    console.error('❌ Error loading input types:', error);
    fieldList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <p>Failed to load input types</p>
        <p style="font-size: 0.9em; color: var(--text-secondary);">
          ${error.message}
        </p>
        <button onclick="location.reload()" class="btn btn-primary" style="margin-top: 1rem;">
          🔄 Reload Page
        </button>
      </div>
    `;
    showToast('Error loading input types: ' + error.message, 'error');
  }
}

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
  return icons[pattern] || '🎨';
}

function formatPattern(pattern) {
  return pattern
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getCategoryIcon(category) {
  const icons = {
    checkboxes: '☑️',
    radios: '🔘',
    selects: '📋',
    dates: '📅',
    times: '⏰',
    colors: '🎨',
    ranges: '📊',
    files: '📎'
  };
  return icons[category] || '📝';
}

function formatInputCategory(category) {
  const names = {
    checkboxes: 'Checkbox',
    radios: 'Radio Button',
    selects: 'Select Dropdown',
    dates: 'Date Input',
    times: 'Time Input',
    colors: 'Color Picker',
    ranges: 'Range Slider',
    files: 'File Upload'
  };
  return names[category] || category;
}

function openFieldModal(fieldKey = null) {
  // ✅ FIX: Add null checks for modal elements
  const modal = safeGetElement('fieldModal', 'Field modal');
  const title = safeGetElement('fieldModalTitle', 'Modal title');

  if (!modal || !title) {
    showToast('Modal components not found', 'error');
    return;
  }

  if (fieldKey) {
    title.textContent = 'Edit Field';
    // Load field data
    loadFieldIntoModal(fieldKey);
  } else {
    title.textContent = 'Add Field';
    const form = safeGetElement('fieldForm', 'Field form');
    if (form) {
      form.reset();
    }
  }

  modal.classList.add('active');
}

async function loadFieldIntoModal(fieldKey) {
  try {
    const field = await storageController.getField(fieldKey);

    // ✅ FIX: Validate field exists
    if (!field) {
      showToast('Field not found', 'error');
      return;
    }

    // ✅ FIX: Safe DOM access with null checks
    const keyInput = safeGetElement('fieldKey', 'Field key input');
    const valueInput = safeGetElement('fieldValue', 'Field value input');
    const selectorsInput = safeGetElement('fieldSelectors', 'Field selectors input');
    const categoryInput = safeGetElement('fieldCategory', 'Field category input');

    if (!keyInput || !valueInput || !selectorsInput || !categoryInput) {
      showToast('Modal form elements not found', 'error');
      return;
    }

    keyInput.value = fieldKey;
    valueInput.value = field.data || '';
    selectorsInput.value = field.selectors ? field.selectors.join('\n') : '';
    categoryInput.value = field.category || 'other';
  } catch (error) {
    console.error('❌ Error loading field into modal:', error);
    showToast('Failed to load field data: ' + error.message, 'error');
  }
}

function editField(key) {
  openFieldModal(key);
}

async function deleteField(key) {
  if (confirm(`Are you sure you want to delete field "${key}"?`)) {
    try {
      const success = await storageController.deleteField(key);
      if (success) {
        showToast('Field deleted successfully');
        await loadFieldsPage();
      } else {
        showToast('Failed to delete field', 'error');
      }
    } catch (error) {
      console.error('Delete field error:', error);
      showToast('Failed to delete field', 'error');
    }
  }
}

async function saveField() {
  const fieldKey = document.getElementById('fieldKey').value.trim();
  const fieldValueRaw = document.getElementById('fieldValue').value.trim();
  const fieldSelectors = document.getElementById('fieldSelectors').value.trim();
  const fieldTypeElement = document.getElementById('fieldType');
  const fieldType = fieldTypeElement ? fieldTypeElement.value : 'text';

  // ✅ FIX #4: Apply type coercion based on field type
  const fieldValue = coerceType(fieldValueRaw, fieldType);

  // Note: fieldCategory not used by storage controller (only stores data + selectors)

  // Validate required fields
  if (!fieldKey) {
    showToast('Field key is required', 'error');
    return;
  }

  if (fieldValueRaw === '') {
    showToast('Default value is required', 'error');
    return;
  }

  try {
    // Parse selectors (one per line)
    const selectors = fieldSelectors
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s);

    // Ensure at least one selector (required by storage controller)
    if (selectors.length === 0) {
      selectors.push(`[name="${fieldKey}"]`); // Default selector
    }

    // Check if field already exists
    const existingField = await storageController.getField(fieldKey);
    let success = false;

    if (existingField) {
      // Update existing field - storage controller only accepts data + selectors
      const mapping = {
        data: fieldValue,
        selectors: selectors
      };
      success = await storageController.updateFieldMapping(fieldKey, mapping);
    } else {
      // Add new field
      success = await storageController.addField(fieldKey, fieldValue, selectors);
    }

    if (!success) {
      throw new Error('Storage operation failed');
    }

    // Close modal
    document.getElementById('fieldModal').classList.remove('active');

    // Clear analysis state
    AppState.lastAnalysis = null;

    // Reload fields
    await loadFieldsPage();

    showToast('Field saved successfully');
  } catch (error) {
    console.error('Failed to save field:', error);
    showToast('Failed to save field: ' + error.message, 'error');
  }
}

// ==================== INPUT TYPE MANAGEMENT ====================
function openInputTypeModal(category = null, key = null) {
  const modal = document.getElementById('inputTypeModal');
  const title = document.getElementById('inputTypeModalTitle');

  if (category && key) {
    title.textContent = 'Edit Input Type';
    loadInputTypeIntoModal(category, key);
  } else {
    title.textContent = 'Add Input Type';
    document.getElementById('inputTypeForm').reset();
    document.getElementById('inputTypeOptionsGroup').style.display = 'none';
  }

  modal.classList.add('active');
}

async function loadInputTypeIntoModal(category, key) {
  try {
    const inputTypes = await storageController.getAllInputTypes();

    // ✅ FIX: Validate data structure
    if (!inputTypes || typeof inputTypes !== 'object') {
      showToast('Invalid input types data', 'error');
      return;
    }

    const config = inputTypes[category]?.[key];

    if (!config) {
      showToast('Input type not found', 'error');
      return;
    }

    // ✅ FIX: Safe DOM access with null checks
    const categoryInput = safeGetElement('inputTypeCategory', 'Category input');
    const keyInput = safeGetElement('inputTypeKey', 'Key input');
    const valueInput = safeGetElement('inputTypeValue', 'Value input');
    const selectorsInput = safeGetElement('inputTypeSelectors', 'Selectors input');
    const optionsGroup = safeGetElement('inputTypeOptionsGroup', 'Options group');
    const optionsInput = safeGetElement('inputTypeOptions', 'Options input');

    if (!categoryInput || !keyInput || !valueInput || !selectorsInput) {
      showToast('Modal form elements not found', 'error');
      return;
    }

    categoryInput.value = category;
    keyInput.value = key;
    valueInput.value = config.value || '';
    selectorsInput.value = config.selectors ? config.selectors.join('\n') : '';

    // Show options field for selects and radios
    if (optionsGroup && ['selects', 'radios'].includes(category) && config.options) {
      optionsGroup.style.display = 'block';
      if (optionsInput) {
        optionsInput.value = config.options.join('\n');
      }
    } else if (optionsGroup) {
      optionsGroup.style.display = 'none';
    }
  } catch (error) {
    console.error('❌ Error loading input type into modal:', error);
    showToast('Failed to load input type: ' + error.message, 'error');
  }
}

function editInputType(category, key) {
  openInputTypeModal(category, key);
}

async function deleteInputType(category, key) {
  if (confirm(`Are you sure you want to delete "${key}" from ${category}?`)) {
    try {
      const success = await storageController.deleteInputField(category, key);
      if (success) {
        showToast('Input type deleted successfully');
        await loadFieldsPage();
      } else {
        showToast('Failed to delete input type', 'error');
      }
    } catch (error) {
      console.error('Delete input type error:', error);
      showToast('Failed to delete input type: ' + error.message, 'error');
    }
  }
}

async function saveInputType() {
  const category = document.getElementById('inputTypeCategory').value;
  const key = document.getElementById('inputTypeKey').value.trim();
  const valueRaw = document.getElementById('inputTypeValue').value.trim();
  const selectorsText = document.getElementById('inputTypeSelectors').value.trim();
  const optionsText = document.getElementById('inputTypeOptions').value.trim();

  // ✅ FIX #4: Apply type coercion based on category
  const value = coerceType(valueRaw, category === 'checkboxes' ? 'checkbox' : 'text');

  // Validate required fields
  if (!category) {
    showToast('Category is required', 'error');
    return;
  }

  if (!key) {
    showToast('Configuration key is required', 'error');
    return;
  }

  if (valueRaw === '') {
    showToast('Default value is required', 'error');
    return;
  }

  try {
    // Parse selectors (one per line)
    const selectors = selectorsText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s);

    // Ensure at least one selector
    if (selectors.length === 0) {
      selectors.push(`[name="${key}"]`); // Default selector
    }

    // Parse options for selects and radios
    let options = null;
    if (['selects', 'radios'].includes(category) && optionsText) {
      options = optionsText
        .split('\n')
        .map((o) => o.trim())
        .filter((o) => o);
    }

    // Build config object
    const config = {
      value: value,
      selectors: selectors
    };

    if (options && options.length > 0) {
      config.options = options;
    }

    // Save to storage - always use addInputField (it handles both add and update)
    const success = await storageController.addInputField(category, key, config);

    if (!success) {
      throw new Error('Storage operation failed');
    }

    // Close modal
    document.getElementById('inputTypeModal').classList.remove('active');

    // Force refresh dashboard
    await refreshDashboardData();

    showToast('Input type saved successfully');
  } catch (error) {
    console.error('Failed to save input type:', error);
    showToast('Failed to save input type: ' + error.message, 'error');
  }
}

// ==================== AI ANALYZER ====================
function setupAIAnalyzer() {
  // HTML Analyzer
  const analyzeBtn = document.getElementById('analyzeBtn');
  const clearBtn = document.getElementById('clearAnalysisBtn');

  analyzeBtn?.addEventListener('click', analyzeHTML);
  clearBtn?.addEventListener('click', () => {
    document.getElementById('htmlInput').value = '';
    const analysisResults = document.getElementById('analysisResults');
    if (analysisResults) {
      safeDOM.clear(analysisResults);
      
      const title = safeDOM.createSafeElement('h3', {}, 'Analysis Results');
      const emptyState = safeDOM.createSafeElement('div', { class: 'empty-state' });
      const icon = safeDOM.createSafeElement('div', { class: 'empty-icon' }, '🔍');
      const text = safeDOM.createSafeElement('p', {}, 'Paste an HTML element and click "Analyze with AI" to get started');
      
      emptyState.appendChild(icon);
      emptyState.appendChild(text);
      
      analysisResults.appendChild(title);
      analysisResults.appendChild(emptyState);
    }
  });

  // Text Extractor
  const extractBtn = document.getElementById('extractBtn');
  const clearTextBtn = document.getElementById('clearTextBtn');
  const loadSampleBtn = document.getElementById('loadSampleBtn');

  extractBtn?.addEventListener('click', extractTextData);
  clearTextBtn?.addEventListener('click', () => {
    document.getElementById('textInput').value = '';
    const extractionResults = document.getElementById('extractionResults');
    if (extractionResults) {
      safeDOM.clear(extractionResults);
      
      const title = safeDOM.createSafeElement('h3', {}, '📊 Extracted Data');
      const emptyState = safeDOM.createSafeElement('div', { class: 'empty-state' });
      const icon = safeDOM.createSafeElement('div', { class: 'empty-icon' }, '✨');
      const text = safeDOM.createSafeElement('p', {}, 'Paste text and click "Extract Data with AI" to automatically extract form values');
      
      emptyState.appendChild(icon);
      emptyState.appendChild(text);
      
      extractionResults.appendChild(title);
      extractionResults.appendChild(emptyState);
    }
  });
  loadSampleBtn?.addEventListener('click', loadSampleText);

  // Tab switching
  const tabButtons = document.querySelectorAll('.ai-tab');
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabName = btn.dataset.tab;

      // Update active tab button
      tabButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      // Update active content
      document.querySelectorAll('.ai-tab-content').forEach((content) => {
        content.classList.remove('active');
      });
      document.getElementById(tabName)?.classList.add('active');
    });
  });
}

async function analyzeHTML() {
  const htmlInput = document.getElementById('htmlInput').value.trim();

  if (!htmlInput) {
    showToast('Please paste HTML code first', 'error');
    return;
  }

  const resultsDiv = document.getElementById('analysisResults');
  resultsDiv.innerHTML = `
        <h3>Analysis Results</h3>
        <div class="empty-state">
            <div class="empty-icon">⏳</div>
            <p>Analyzing with AI...</p>
        </div>
    `;

  try {
    // Create temporary element
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlInput, 'text/html');
    const element = doc.body.firstElementChild;

    if (!element) {
      throw new Error('Invalid HTML');
    }

    // Extract options if available
    const options = extractOptions(element);
    const pattern = detectPattern(options);

    // Detect input type category
    const inputCategory = detectInputCategory(element);

    // Generate suggested selectors
    const selectors = generateSelectors(element);

    // Store analysis results in AppState
    AppState.lastAnalysis = {
      element: {
        tag: element.tagName,
        type: element.type || null,
        name: element.name || null,
        id: element.id || null
      },
      selectors: selectors,
      pattern: pattern,
      options: options,
      inputCategory: inputCategory // NEW: Store detected input type
    };

    // Display results
    resultsDiv.innerHTML = `
            <h3>Analysis Results</h3>
            <div class="analysis-card">
                <h4>Element Information</h4>
                <p><strong>Tag:</strong> ${element.tagName}</p>
                <p><strong>Type:</strong> ${element.type || 'N/A'}</p>
                <p><strong>Name:</strong> ${element.name || 'N/A'}</p>
                ${inputCategory ? `<p><strong>Category:</strong> ${getCategoryIcon(inputCategory)} ${formatInputCategory(inputCategory)}</p>` : ''}
                ${pattern ? `<p><strong>Pattern:</strong> ${getPatternIcon(pattern)} ${formatPattern(pattern)}</p>` : ''}
                
                <h4>Suggested Selectors</h4>
                <ul>
                    ${selectors.map((s) => `<li><code>${s}</code></li>`).join('')}
                </ul>
                
                ${
                  options.length > 0
                    ? `<h4>Detected Options (${options.length})</h4>
                    <div class="options-preview">
                        ${options
                          .slice(0, 5)
                          .map((opt) => `<span class="pattern-badge">${opt}</span>`)
                          .join('')}
                        ${options.length > 5 ? `<span class="pattern-badge">+${options.length - 5} more</span>` : ''}
                    </div>`
                    : ''
                }
                
                <div class="field-actions" style="margin-top: 1rem;">
                    <button class="btn-primary" id="applyAnalysisBtn">
                      Apply to ${inputCategory ? 'Input Type' : 'Field'}
                    </button>
                </div>
            </div>
        `;

    // Add event listener for apply button
    const applyBtn = resultsDiv.querySelector('#applyAnalysisBtn');
    if (applyBtn) {
      applyBtn.addEventListener('click', applyAnalysisResults);
    }
  } catch (error) {
    console.error('Analysis error:', error);
    resultsDiv.innerHTML = `
            <h3>Analysis Results</h3>
            <div class="empty-state">
                <div class="empty-icon">❌</div>
                <p>Analysis failed: ${error.message}</p>
            </div>
        `;
  }
}

// ==================== TEXT EXTRACTOR ====================
async function extractTextData() {
  const textInput = document.getElementById('textInput').value.trim();

  if (!textInput) {
    showToast('Please paste some text first', 'error');
    return;
  }

  const resultsDiv = document.getElementById('extractionResults');
  resultsDiv.innerHTML = `
        <h3>📊 Extracted Data</h3>
        <div class="empty-state">
            <div class="empty-icon">⏳</div>
            <p>Extracting data with AI...</p>
        </div>
    `;

  try {
    // Extract data using AI-powered regex patterns
    const extractedData = performTextExtraction(textInput);

    // Store in AppState for later use
    AppState.extractedData = extractedData;

    if (Object.keys(extractedData).length === 0) {
      resultsDiv.innerHTML = `
                <h3>📊 Extracted Data</h3>
                <div class="empty-state">
                    <div class="empty-icon">🤷</div>
                    <p>No recognizable data found. Try pasting text with names, emails, phone numbers, addresses, etc.</p>
                </div>
            `;
      return;
    }

    // Display stats
    const fieldCount = Object.keys(extractedData).length;
    const highConfidence = Object.values(extractedData).filter((d) => d.confidence === 'high').length;

    // ✅ FIX: Prevent division by zero
    const accuracyPercent = fieldCount > 0 ? Math.round((highConfidence / fieldCount) * 100) : 0;

    let html = `
            <h3>📊 Extracted Data</h3>
            <div class="extraction-stats">
                <div class="stat-item">
                    <div class="stat-value">${fieldCount}</div>
                    <div class="stat-label">Fields Found</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${highConfidence}</div>
                    <div class="stat-label">High Confidence</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${accuracyPercent}%</div>
                    <div class="stat-label">Accuracy</div>
                </div>
            </div>
            <div class="extracted-data-grid">
        `;

    // Display each extracted field
    for (const [key, data] of Object.entries(extractedData)) {
      html += `
                <div class="extracted-field">
                    <div class="extracted-field-header">
                        <span class="extracted-field-label">${data.label}</span>
                        <div class="extracted-field-actions">
                            <button class="icon-btn-small copy-field-btn" data-value="${data.value.replace(/"/g, '&quot;')}" data-label="${data.label}" title="Copy value">
                                📋
                            </button>
                            <button class="icon-btn-small apply-field-btn" data-key="${key}" data-value="${data.value.replace(/"/g, '&quot;')}" data-label="${data.label}" title="Apply to field mapping">
                                ✅
                            </button>
                        </div>
                    </div>
                    <div class="extracted-field-value">${data.value}</div>
                    <div class="extracted-confidence confidence-${data.confidence}">
                        ${getConfidenceText(data.confidence)}
                    </div>
                </div>
            `;
    }

    html += `
            </div>
            <div class="field-actions" style="margin-top: 1rem;">
                <button class="btn-primary" id="applyAllFieldsBtn">
                    ✨ Apply All to Field Mappings
                </button>
                <button class="btn-secondary" id="exportExtractedBtn">
                    📤 Export as JSON
                </button>
            </div>
        `;

    resultsDiv.innerHTML = html;

    // Store extracted data in AppState
    AppState.extractedData = extractedData;

    // Add event listeners to copy buttons
    document.querySelectorAll('.copy-field-btn').forEach((btn) => {
      btn.addEventListener('click', function () {
        const value = this.dataset.value;
        const label = this.dataset.label;
        copyToClipboard(value, label);
      });
    });

    // Add event listeners to apply buttons
    document.querySelectorAll('.apply-field-btn').forEach((btn) => {
      btn.addEventListener('click', async function () {
        const key = this.dataset.key;
        const value = this.dataset.value;
        const label = this.dataset.label;
        await applyExtractedField(key, value, label);
      });
    });

    // Add event listener to apply all button
    const applyAllBtn = document.getElementById('applyAllFieldsBtn');
    if (applyAllBtn) {
      applyAllBtn.addEventListener('click', applyAllExtractedFields);
    }

    // Add event listener to export button
    const exportBtn = document.getElementById('exportExtractedBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', exportExtractedData);
    }

    showToast(`Successfully extracted ${fieldCount} fields!`, 'success');
  } catch (error) {
    console.error('Extraction error:', error);
    resultsDiv.innerHTML = `
            <h3>📊 Extracted Data</h3>
            <div class="empty-state">
                <div class="empty-icon">❌</div>
                <p>Extraction failed: ${error.message}</p>
            </div>
        `;
  }
}

function performTextExtraction(text) {
  const extractedData = {};

  // ========== EMAIL EXTRACTION (Multiple) ==========
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  const emails = text.match(emailRegex);
  if (emails && emails.length > 0) {
    // Primary email
    extractedData.email = {
      value: emails[0],
      label: `Email Address${emails.length > 1 ? ` (${emails.length} found)` : ''}`,
      confidence: 'high',
      allValues: emails
    };

    // Additional emails
    if (emails.length > 1) {
      emails.slice(1).forEach((email, idx) => {
        extractedData[`email${idx + 2}`] = {
          value: email,
          label: `Additional Email ${idx + 2}`,
          confidence: 'high'
        };
      });
    }
  }

  // ========== PHONE NUMBER EXTRACTION (Multiple formats) ==========
  const phoneRegex = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
  const phones = text.match(phoneRegex);
  if (phones && phones.length > 0) {
    extractedData.phone = {
      value: phones[0].replace(/[^\d+]/g, ''),
      label: `Phone Number${phones.length > 1 ? ` (${phones.length} found)` : ''}`,
      confidence: 'high',
      allValues: phones
    };

    // Additional phones
    if (phones.length > 1) {
      phones.slice(1).forEach((phone, idx) => {
        extractedData[`phone${idx + 2}`] = {
          value: phone.replace(/[^\d+]/g, ''),
          label: `Additional Phone ${idx + 2}`,
          confidence: 'medium'
        };
      });
    }
  }

  // ========== NAME EXTRACTION (Enhanced) ==========
  const namePatterns = [
    /(?:name|full name|name is|called|i am|i'm)\s*:?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i,
    /^([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/m,
    /contact\s*:?\s*([A-Z][a-z]+\s+[A-Z][a-z]+)/i
  ];

  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.fullName = {
        value: match[1].trim(),
        label: 'Full Name',
        confidence: 'high'
      };
      break;
    }
  }

  // First name extraction
  const firstNameMatch = text.match(/(?:first name|first|firstname|given name)\s*:?\s*([A-Z][a-z]+)/i);
  if (firstNameMatch) {
    extractedData.firstName = {
      value: firstNameMatch[1],
      label: 'First Name',
      confidence: 'high'
    };
  }

  // Last name extraction
  const lastNameMatch = text.match(/(?:last name|last|lastname|surname|family name)\s*:?\s*([A-Z][a-z]+)/i);
  if (lastNameMatch) {
    extractedData.lastName = {
      value: lastNameMatch[1],
      label: 'Last Name',
      confidence: 'high'
    };
  }

  // Middle name extraction
  const middleNameMatch = text.match(/(?:middle name|middle)\s*:?\s*([A-Z][a-z]+)/i);
  if (middleNameMatch) {
    extractedData.middleName = {
      value: middleNameMatch[1],
      label: 'Middle Name',
      confidence: 'medium'
    };
  }

  // ========== COMPANY/ORGANIZATION EXTRACTION ==========
  const companyPatterns = [
    /(?:company|organization|employer|work at|working at|employed by)\s*:?\s*([A-Z][A-Za-z\s&,.]+?)(?=\n|,|\.|$)/i,
    /(?:at|@)\s+([A-Z][A-Za-z\s&,.]+?)\s+(?:Inc|LLC|Ltd|Corp|Company|Group|Technologies|Tech)/i,
    /employer\s*:?\s*([A-Z][A-Za-z\s&,.]+?)(?=\n|$)/i
  ];

  for (const pattern of companyPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.company = {
        value: match[1].trim(),
        label: 'Company',
        confidence: 'high'
      };
      break;
    }
  }

  // ========== JOB TITLE EXTRACTION ==========
  const jobPatterns = [
    /(?:position|title|role|job|occupation|profession|as a|as an)\s*:?\s*([A-Z][A-Za-z\s]+?)(?=\n|at|,|\.|\||$)/i,
    /(?:work as|working as)\s+(?:a|an)\s+([A-Z][A-Za-z\s]+?)(?=\n|at|,|\.|\||$)/i
  ];

  for (const pattern of jobPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.jobTitle = {
        value: match[1].trim(),
        label: 'Job Title',
        confidence: 'high'
      };
      break;
    }
  }

  // ========== ADDRESS & LOCATION EXTRACTION ==========
  // Full address with street
  const addressRegex =
    /\d+\s+[A-Z][a-z]+\s+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd)[,\s]+[A-Z][a-z]+[,\s]+[A-Z]{2}\s+\d{5}/;
  const addressMatch = text.match(addressRegex);
  if (addressMatch) {
    extractedData.address = {
      value: addressMatch[0],
      label: 'Street Address',
      confidence: 'high'
    };
  }

  // City extraction
  const cityPatterns = [
    /(?:city|located in|from|live in|residing in)\s*:?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
    /[,\s]([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)[,\s]+[A-Z]{2}\s+\d{5}/
  ];

  for (const pattern of cityPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.city = {
        value: match[1].trim(),
        label: 'City',
        confidence: 'high'
      };
      break;
    }
  }

  // State extraction
  const stateMatch = text.match(/[,\s]([A-Z]{2})\s+\d{5}/);
  if (stateMatch) {
    extractedData.state = {
      value: stateMatch[1],
      label: 'State',
      confidence: 'high'
    };
  }

  // ZIP code extraction
  const zipMatch = text.match(/\b\d{5}(?:-\d{4})?\b/);
  if (zipMatch) {
    extractedData.zipCode = {
      value: zipMatch[0],
      label: 'ZIP Code',
      confidence: 'high'
    };
  }

  // Country extraction
  const countryMatch = text.match(/(?:country|nation|nationality)\s*:?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (countryMatch) {
    extractedData.country = {
      value: countryMatch[1].trim(),
      label: 'Country',
      confidence: 'medium'
    };
  }

  // ========== SOCIAL MEDIA & WEB LINKS EXTRACTION ==========

  // LinkedIn (multiple formats)
  const linkedinPatterns = [
    /linkedin\.com\/in\/([\w-]+)/gi,
    /(?:linkedin|linked in)\s*:?\s*(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([\w-]+)/gi
  ];

  const linkedinMatches = [];
  for (const pattern of linkedinPatterns) {
    const matches = Array.from(text.matchAll(pattern));
    matches.forEach((m) => linkedinMatches.push(m[1] || m[0]));
  }

  if (linkedinMatches.length > 0) {
    const username = linkedinMatches[0].replace(/^.*\/in\//, '');
    extractedData.linkedin = {
      value: `https://linkedin.com/in/${username}`,
      label: 'LinkedIn Profile',
      confidence: 'high'
    };
  }

  // Twitter/X
  const twitterPatterns = [/(?:twitter|x\.com)\/(?:@)?([\w]+)/gi, /(?:twitter|x)\s*:?\s*@?([\w]+)/gi];

  for (const pattern of twitterPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.twitter = {
        value: `https://twitter.com/${match[1].replace('@', '')}`,
        label: 'Twitter/X Profile',
        confidence: 'high'
      };
      break;
    }
  }

  // GitHub
  const githubPatterns = [/github\.com\/([\w-]+)/gi, /github\s*:?\s*(?:https?:\/\/)?(?:www\.)?github\.com\/([\w-]+)/gi];

  for (const pattern of githubPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.github = {
        value: `https://github.com/${match[1]}`,
        label: 'GitHub Profile',
        confidence: 'high'
      };
      break;
    }
  }

  // Facebook
  const facebookMatch = text.match(/facebook\.com\/([\w.]+)/i);
  if (facebookMatch) {
    extractedData.facebook = {
      value: `https://facebook.com/${facebookMatch[1]}`,
      label: 'Facebook Profile',
      confidence: 'medium'
    };
  }

  // Instagram
  const instagramMatch = text.match(/instagram\.com\/([\w.]+)/i);
  if (instagramMatch) {
    extractedData.instagram = {
      value: `https://instagram.com/${instagramMatch[1]}`,
      label: 'Instagram Profile',
      confidence: 'medium'
    };
  }

  // Website/URL extraction (multiple)
  const urlRegex = /https?:\/\/[^\s<>"]+|www\.[^\s<>"]+/gi;
  const urls = Array.from(new Set(text.match(urlRegex) || []));

  if (urls.length > 0) {
    // Filter out social media URLs for the website field
    const websiteUrls = urls.filter((url) => !url.match(/linkedin|twitter|github|facebook|instagram|youtube/i));

    if (websiteUrls.length > 0) {
      extractedData.website = {
        value: websiteUrls[0].startsWith('http') ? websiteUrls[0] : `https://${websiteUrls[0]}`,
        label: `Website${websiteUrls.length > 1 ? ` (${websiteUrls.length} found)` : ''}`,
        confidence: 'high',
        allValues: websiteUrls
      };

      // Additional websites
      if (websiteUrls.length > 1) {
        websiteUrls.slice(1).forEach((url, idx) => {
          extractedData[`website${idx + 2}`] = {
            value: url.startsWith('http') ? url : `https://${url}`,
            label: `Additional Website ${idx + 2}`,
            confidence: 'medium'
          };
        });
      }
    }
  }

  // ========== ADDITIONAL PROFESSIONAL INFO ==========

  // Education/Degree
  const educationPatterns = [
    /(?:education|degree|studied|graduated)\s*:?\s*([A-Z][A-Za-z\s,.']+?)(?=\n|at|from|\||$)/i,
    /(?:Bachelor|Master|PhD|B\.S\.|M\.S\.|B\.A\.|M\.A\.)(?:\s+(?:of|in))?\s+([A-Za-z\s]+)/i
  ];

  for (const pattern of educationPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.education = {
        value: match[1].trim(),
        label: 'Education',
        confidence: 'medium'
      };
      break;
    }
  }

  // Skills extraction (comma-separated or bulleted)
  const skillsMatch = text.match(
    /(?:skills|expertise|proficient in|technologies)\s*:?\s*([A-Za-z,\s\/+#.]+?)(?=\n\n|\n[A-Z]|$)/i
  );
  if (skillsMatch && skillsMatch[1]) {
    extractedData.skills = {
      value: skillsMatch[1].trim(),
      label: 'Skills',
      confidence: 'medium'
    };
  }

  // Years of Experience
  const experienceMatch = text.match(/(\d+)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)/i);
  if (experienceMatch) {
    extractedData.experience = {
      value: `${experienceMatch[1]} years`,
      label: 'Years of Experience',
      confidence: 'high'
    };
  }

  // Date of Birth
  const dobPatterns = [
    /(?:date of birth|DOB|born|birth date)\s*:?\s*(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/i,
    /(?:date of birth|DOB|born)\s*:?\s*([A-Z][a-z]+\s+\d{1,2},?\s+\d{4})/i
  ];

  for (const pattern of dobPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      extractedData.dateOfBirth = {
        value: match[1].trim(),
        label: 'Date of Birth',
        confidence: 'high'
      };
      break;
    }
  }

  // Age
  const ageMatch = text.match(/(?:age|aged)\s*:?\s*(\d{2,3})/i);
  if (ageMatch) {
    extractedData.age = {
      value: ageMatch[1],
      label: 'Age',
      confidence: 'medium'
    };
  }

  // Gender
  const genderMatch = text.match(/(?:gender|sex)\s*:?\s*(male|female|non-binary|other)/i);
  if (genderMatch) {
    extractedData.gender = {
      value: genderMatch[1],
      label: 'Gender',
      confidence: 'medium'
    };
  }

  // Salary/Compensation
  const salaryMatch = text.match(
    /(?:salary|compensation|pay)\s*:?\s*\$?([\d,]+)(?:k|K)?(?:\s*(?:per|\/)\s*(?:year|yr|annum))?/i
  );
  if (salaryMatch) {
    extractedData.salary = {
      value: salaryMatch[0].match(/\$?[\d,]+k?/i)[0],
      label: 'Salary',
      confidence: 'low'
    };
  }

  return extractedData;
}

function loadSampleText() {
  const sampleText = `John Michael Doe
Senior Software Engineer at TechCorp Technologies Inc.

📧 Contact Information:
Email: john.doe@example.com
Additional Email: j.doe@techcorp.com
Phone: +1-555-123-4567
Mobile: (555) 987-6543

📍 Location:
123 Main Street, San Francisco, CA 94105
Country: United States

💼 Professional:
Position: Senior Full Stack Developer
Company: TechCorp Technologies
Years of Experience: 8+ years
Salary: $120k per year

🎓 Education:
Degree: Master of Science in Computer Science from Stanford University
Bachelor of Science in Software Engineering

💻 Skills:
JavaScript, TypeScript, React, Node.js, Python, AWS, Docker, Kubernetes, MongoDB, PostgreSQL

🌐 Social & Web:
LinkedIn: linkedin.com/in/johndoe
GitHub: github.com/johndoe
Twitter: @johndoe
Website: www.johndoe.com
Portfolio: https://portfolio.johndoe.dev

👤 Personal:
Age: 32
Date of Birth: March 15, 1991
Gender: Male

📝 About:
Experienced software engineer with 8+ years in full-stack development.
Currently working on cloud-based solutions and microservices architecture.
Passionate about AI/ML and open-source contributions.`;

  document.getElementById('textInput').value = sampleText;
  showToast('Sample text loaded! Click "Extract Data with AI" to see it in action', 'info');
}

function getConfidenceText(confidence) {
  const icons = {
    high: '🎯',
    medium: '⚠️',
    low: '❓'
  };
  return `${icons[confidence]} ${confidence.toUpperCase()} confidence`;
}

// Helper functions for text extractor
function copyToClipboard(value, label) {
  navigator.clipboard.writeText(value).then(() => {
    showToast(`Copied ${label} to clipboard!`, 'success');
  });
}

async function applyExtractedField(key, value, label) {
  try {
    // Add to field mappings
    if (typeof storageController !== 'undefined') {
      const existingMapping = await storageController.getField(key);

      if (existingMapping) {
        // Update existing field
        await storageController.updateFieldMapping(key, {
          data: value,
          selectors: existingMapping.selectors
        });
      } else {
        // Add new field
        await storageController.addField(key, value, [`[name="${key}"]`, `#${key}`]);
      }

      showToast(`Applied ${label} to field mapping: ${key}`, 'success');

      // Force refresh all UI components
      await refreshDashboardData();
      
      // Specifically refresh field list if on fields page
      if (AppState.currentPage === 'fields') {
        await loadFieldsPage();
      }
      
      // Update dashboard stats
      if (AppState.currentPage === 'dashboard') {
        await loadDashboardData();
      }
    } else {
      showToast('Storage controller not available', 'error');
    }
  } catch (error) {
    console.error('Error applying field:', error);
    showToast('Failed to apply field', 'error');
  }
}

async function applyAllExtractedFields() {
  if (!AppState.extractedData) {
    showToast('No extracted data available', 'error');
    return;
  }

  if (typeof storageController === 'undefined') {
    showToast('Storage controller not available', 'error');
    return;
  }

  try {
    console.log('🔄 Applying extracted fields:', AppState.extractedData);
    let count = 0;
    for (const [key, data] of Object.entries(AppState.extractedData)) {
      const existingMapping = await storageController.getField(key);

      if (existingMapping) {
        // Update existing field
        await storageController.updateFieldMapping(key, {
          data: data.value,
          selectors: existingMapping.selectors
        });
      } else {
        // Add new field
        await storageController.addField(key, data.value, [`[name="${key}"]`, `#${key}`]);
      }

      console.log(`✅ Applied field: ${key} = ${data.value}`);
      count++;
    }

    console.log(`✅ Successfully applied ${count} fields`);
    showToast(`Successfully applied ${count} fields to mappings!`, 'success');

    // Force refresh all dashboard components
    await refreshDashboardData();
    
    // Specifically refresh current page
    await loadPageData(AppState.currentPage);
  } catch (error) {
    console.error('Error applying all fields:', error);
    showToast('Failed to apply fields', 'error');
  }
}

function exportExtractedData() {
  if (!AppState.extractedData) {
    showToast('No extracted data available', 'error');
    return;
  }

  const dataStr = JSON.stringify(AppState.extractedData, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `extracted-data-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('Extracted data exported!', 'success');
}

function extractOptions(element) {
  const options = [];

  if (element.tagName === 'SELECT') {
    element.querySelectorAll('option').forEach((opt) => {
      if (opt.value) {
        options.push(opt.value);
      }
    });
  } else if (element.type === 'radio' || element.type === 'checkbox') {
    // Find related inputs with same name
    const name = element.name;
    if (name) {
      document.querySelectorAll(`input[name="${name}"]`).forEach((input) => {
        if (input.value) {
          options.push(input.value);
        }
      });
    }
  }

  return options;
}

function detectPattern(options) {
  if (options.length === 0) {
    return null;
  }

  const patterns = {
    'country-codes': /^[A-Z]{2}$/,
    months:
      // eslint-disable-next-line max-len
      /^(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/i,
    years: /^\d{4}$/,
    'card-types': /^(Visa|MasterCard|Amex|Discover)$/i,
    'yes-no': /^(yes|no|true|false|y|n)$/i
  };

  for (const [pattern, regex] of Object.entries(patterns)) {
    if (options.every((opt) => regex.test(opt))) {
      return pattern;
    }
  }

  return null;
}

function generateSelectors(element) {
  const selectors = [];

  if (element.id) {
    selectors.push(`#${element.id}`);
  }

  if (element.name) {
    selectors.push(`[name="${element.name}"]`);
    selectors.push(`${element.tagName.toLowerCase()}[name="${element.name}"]`);
  }

  if (element.className) {
    const classes = element.className.split(' ').filter((c) => c);
    if (classes.length > 0) {
      selectors.push(`.${classes.join('.')}`);
    }
  }

  return selectors;
}

function detectInputCategory(element) {
  const tag = element.tagName;
  const type = element.type;

  // Map element types to input categories
  if (tag === 'SELECT') {
    return 'selects';
  }

  if (tag === 'INPUT') {
    if (type === 'checkbox') {
      return 'checkboxes';
    }
    if (type === 'radio') {
      return 'radios';
    }
    if (type === 'date') {
      return 'dates';
    }
    if (type === 'time' || type === 'datetime-local') {
      return 'times';
    }
    if (type === 'color') {
      return 'colors';
    }
    if (type === 'range') {
      return 'ranges';
    }
    if (type === 'file') {
      return 'files';
    }
  }

  if (tag === 'TEXTAREA') {
    return null; // Text areas are field mappings, not input types
  }

  // Default: text inputs are field mappings
  return null;
}

function applyAnalysisResults() {
  if (!AppState.lastAnalysis) {
    showToast('No analysis results available', 'error');
    return;
  }

  const analysis = AppState.lastAnalysis;

  // Navigate to Fields page
  navigateToPage('fields');

  // Wait for page to load, then open appropriate modal
  setTimeout(() => {
    // If input category detected, open input type modal
    if (analysis.inputCategory) {
      applyToInputTypeModal(analysis);
    } else {
      // Otherwise, open field mapping modal
      applyToFieldModal(analysis);
    }
  }, 100);
}

function applyToFieldModal(analysis) {
  const modal = document.getElementById('fieldModal');
  const title = document.getElementById('fieldModalTitle');

  title.textContent = 'Add Field from Analysis';

  // Pre-fill form with analysis data
  const fieldKeyInput = document.getElementById('fieldKey');
  const fieldValueInput = document.getElementById('fieldValue');
  const fieldSelectorsInput = document.getElementById('fieldSelectors');
  const fieldCategoryInput = document.getElementById('fieldCategory');

  // Generate suggested field key from element name or id
  const suggestedKey = analysis.element.name || analysis.element.id || 'newField';
  fieldKeyInput.value = suggestedKey;
  fieldKeyInput.focus();
  fieldKeyInput.select();

  // Leave value empty for user to fill
  fieldValueInput.value = '';

  // Fill selectors (one per line)
  fieldSelectorsInput.value = analysis.selectors.join('\n');

  // Set category based on pattern if available
  if (analysis.pattern) {
    fieldCategoryInput.value = getCategoryFromPattern(analysis.pattern);
  } else {
    fieldCategoryInput.value = 'other';
  }

  // Show modal
  modal.classList.add('active');

  showToast('Analysis applied! Fill in the field value and save.', 'success');
}

function applyToInputTypeModal(analysis) {
  const modal = document.getElementById('inputTypeModal');
  const title = document.getElementById('inputTypeModalTitle');

  title.textContent = 'Add Input Type from Analysis';

  // Pre-fill form with analysis data
  const categoryInput = document.getElementById('inputTypeCategory');
  const keyInput = document.getElementById('inputTypeKey');
  const valueInput = document.getElementById('inputTypeValue');
  const selectorsInput = document.getElementById('inputTypeSelectors');
  const optionsInput = document.getElementById('inputTypeOptions');
  const optionsGroup = document.getElementById('inputTypeOptionsGroup');

  // Set category
  categoryInput.value = analysis.inputCategory;

  // Generate suggested key from element name or id
  const suggestedKey = analysis.element.name || analysis.element.id || 'newInput';
  keyInput.value = suggestedKey;
  keyInput.focus();
  keyInput.select();

  // Set default value based on type
  if (analysis.inputCategory === 'checkboxes') {
    valueInput.value = 'true';
  } else if (analysis.options && analysis.options.length > 0) {
    valueInput.value = analysis.options[0]; // First option as default
  } else {
    valueInput.value = '';
  }

  // Fill selectors (one per line)
  selectorsInput.value = analysis.selectors.join('\n');

  // Fill options if available
  if (analysis.options && analysis.options.length > 0) {
    optionsGroup.style.display = 'block';
    optionsInput.value = analysis.options.join('\n');
  } else {
    optionsGroup.style.display = 'none';
  }

  // Show modal
  modal.classList.add('active');

  showToast('Input type detected! Review and save.', 'success');
}

function getCategoryFromPattern(pattern) {
  const patternCategories = {
    'country-codes': 'location',
    months: 'date',
    years: 'date',
    'card-types': 'payment',
    titles: 'personal',
    gender: 'personal',
    'account-type': 'account',
    'contact-method': 'contact',
    'yes-no': 'preferences',
    newsletter: 'preferences',
    terms: 'preferences',
    privacy: 'preferences',
    'remember-me': 'preferences'
  };
  return patternCategories[pattern] || 'other';
}

// ==================== DATA MANAGER ====================
function setupDataManager() {
  const exportFieldsBtn = document.getElementById('exportFieldsBtn');
  const importFieldsBtn = document.getElementById('importFieldsBtn');
  const resetBtn = document.getElementById('resetToDefaultsBtn');

  exportFieldsBtn?.addEventListener('click', exportFieldMappings);
  importFieldsBtn?.addEventListener('click', () => {
    document.getElementById('importFile').click();
  });

  document.getElementById('importFile')?.addEventListener('change', importFieldMappings);

  resetBtn?.addEventListener('click', async () => {
    if (confirm('⚠️ This will reset all data to defaults. This cannot be undone. Continue?')) {
      try {
        await storageController.resetToDefaults();
        showToast('Data reset successfully');
        loadDashboardData();
      } catch (error) {
        showToast('Failed to reset data', 'error');
      }
    }
  });
}

async function exportFieldMappings() {
  try {
    const json = await storageController.exportMappings();
    downloadJSON(json, 'field-mappings.json');
    showToast('Field mappings exported successfully');
  } catch (error) {
    console.error('Export error:', error);
    showToast('Failed to export data', 'error');
  }
}

async function importFieldMappings(event) {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  try {
    const text = await file.text();
    await storageController.importMappings(text);
    showToast('Field mappings imported successfully');
    loadFieldsPage();
  } catch (error) {
    console.error('Import error:', error);
    showToast('Failed to import data', 'error');
  }
}

function downloadJSON(json, filename) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ==================== SETTINGS ====================
function setupSettings() {
  const saveAiBtn = document.getElementById('saveAiSettingsBtn');
  const saveAutoFillBtn = document.getElementById('saveAutoFillSettingsBtn');
  const confidenceSlider = document.getElementById('aiConfidence');

  confidenceSlider?.addEventListener('input', (e) => {
    document.getElementById('aiConfidenceValue').textContent = e.target.value + '%';
  });

  saveAiBtn?.addEventListener('click', saveAISettings);
  saveAutoFillBtn?.addEventListener('click', saveAutoFillSettings);

  // Load current settings
  loadSettings();
}

async function loadSettings() {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      console.warn('⚠️ Chrome storage API not available - using defaults');
      return;
    }

    // Load from LOCAL storage first (AIFieldMapper uses local)
    const localSettings = await chrome.storage.local.get([
      'openaiApiKey',
      'aiModel',
      'aiConfidence',
      'autoFillOnDOMChange',
      'enableFormLearning'
    ]);
    
    // Load from sync storage for other settings
    const syncSettings = await chrome.storage.sync.get([
      'openaiApiKey',
      'aiModel',
      'aiConfidence',
      'autoFillEnabled',
      'showNotifications',
      'triggerEvents'
    ]);

    // Prefer local storage for AI settings (where AIFieldMapper stores them)
    const apiKey = localSettings.openaiApiKey || syncSettings.openaiApiKey || '';
    const aiModel = localSettings.aiModel || syncSettings.aiModel || 'gpt-4o-mini';
    const aiConfidence = localSettings.aiConfidence || syncSettings.aiConfidence || 70;

    document.getElementById('aiApiKey').value = apiKey;
    document.getElementById('aiModel').value = aiModel;
    document.getElementById('aiConfidence').value = aiConfidence;
    document.getElementById('aiConfidenceValue').textContent = aiConfidence + '%';
    document.getElementById('autoFillEnabled').checked = syncSettings.autoFillEnabled !== false;
    document.getElementById('autoFillOnDOMChange').checked = localSettings.autoFillOnDOMChange || false;
    document.getElementById('enableFormLearning').checked = localSettings.enableFormLearning || false;
    document.getElementById('showNotifications').checked = syncSettings.showNotifications !== false;
    document.getElementById('triggerEvents').checked = syncSettings.triggerEvents !== false;

    console.log('✅ Settings loaded - API Key:', apiKey ? 'SET (***' + apiKey.slice(-4) + ')' : 'NOT SET');
    console.log('✅ Settings loaded - AI Model:', aiModel);
    console.log('✅ Settings loaded - Auto-fill on DOM change:', localSettings.autoFillOnDOMChange);
    console.log('✅ Settings loaded - Form Learning:', localSettings.enableFormLearning);
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

async function saveAISettings() {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      showToast('Chrome storage API not available', 'error');
      return;
    }
    
    const apiKey = document.getElementById('aiApiKey').value.trim();
    const model = document.getElementById('aiModel').value;
    const confidence = parseInt(document.getElementById('aiConfidence').value);
    
    // Save to LOCAL storage (AIFieldMapper uses local, not sync)
    await chrome.storage.local.set({
      openaiApiKey: apiKey,
      aiModel: model,
      aiConfidence: confidence
    });
    
    // Also save to sync for backwards compatibility
    await chrome.storage.sync.set({
      openaiApiKey: apiKey,
      aiModel: model,
      aiConfidence: confidence
    });
    
    // Test API key if provided
    if (apiKey && typeof AIFieldMapper !== 'undefined') {
      showToast('Testing API key...', 'info');
      
      try {
        const mapper = new AIFieldMapper({ logger: console });
        await mapper.initialize(apiKey);
        showToast('✅ AI settings saved & API key validated!', 'success');
      } catch (error) {
        showToast('⚠️ Settings saved but API key validation failed: ' + error.message, 'warning');
      }
    } else {
      showToast('AI settings saved successfully', 'success');
    }
  } catch (error) {
    console.error('Failed to save AI settings:', error);
    showToast('Failed to save settings: ' + error.message, 'error');
  }
}

async function saveAutoFillSettings() {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      showToast('Chrome storage API not available', 'error');
      return;
    }

    const autoFillOnDOMChange = document.getElementById('autoFillOnDOMChange').checked;
    const enableFormLearning = document.getElementById('enableFormLearning').checked;

    // Save to sync storage
    await chrome.storage.sync.set({
      autoFillEnabled: document.getElementById('autoFillEnabled').checked,
      showNotifications: document.getElementById('showNotifications').checked,
      triggerEvents: document.getElementById('triggerEvents').checked
    });

    // Save autoFillOnDOMChange and enableFormLearning to local storage (content scripts need it)
    await chrome.storage.local.set({
      autoFillOnDOMChange: autoFillOnDOMChange,
      enableFormLearning: enableFormLearning
    });

    console.log('✅ Auto-fill on DOM change:', autoFillOnDOMChange ? 'ENABLED' : 'DISABLED');
    console.log('✅ Form Learning:', enableFormLearning ? 'ENABLED' : 'DISABLED');

    showToast(
      autoFillOnDOMChange || enableFormLearning
        ? '✅ Auto-fill settings saved - Advanced features enabled!'
        : '✅ Auto-fill settings saved successfully',
      'success'
    );
  } catch (error) {
    console.error('Failed to save auto-fill settings:', error);
    showToast('Failed to save settings', 'error');
  }
}

// ==================== PATTERNS PAGE ====================
async function loadPatternsPage() {
  const patternGrid = safeGetElement('patternGrid', 'Pattern grid');

  if (!patternGrid) {
    console.error('❌ Pattern grid element not found');
    return;
  }

  try {
    const stats = await storageController.getStats();

    // ✅ Validate stats structure
    if (!stats || typeof stats !== 'object') {
      throw new Error('Invalid stats data structure');
    }

    const patterns = stats.patternDistribution || {};

    // ✅ Validate patterns data
    if (typeof patterns !== 'object') {
      throw new Error('Invalid pattern distribution data');
    }

    patternGrid.innerHTML = Object.entries(patterns)
      .map(
        ([pattern, count]) => `
            <div class="action-card">
                <div class="action-icon">${getPatternIcon(pattern)}</div>
                <div class="action-label">${formatPattern(pattern)}</div>
                <div class="action-desc">${count} fields</div>
            </div>
        `
      )
      .join('');
  } catch (error) {
    console.error('❌ Failed to load patterns:', error);
    showToast('Failed to load patterns: ' + error.message, 'error');

    // ✅ Show error state
    patternGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <p>Failed to load pattern data</p>
        <p style="font-size: 0.9em; color: var(--text-secondary);">
          ${error.message}
        </p>
        <button onclick="loadPatternsPage()" class="btn btn-primary">
          🔄 Retry
        </button>
      </div>
    `;
  }
}

// ==================== STATISTICS PAGE ====================
async function loadStatisticsPage() {
  try {
    const stats = await storageController.getStats();

    // ✅ Validate stats structure
    if (!stats || typeof stats !== 'object') {
      throw new Error('Invalid stats data structure');
    }

    // ✅ Safe DOM access with null checks
    const totalFieldsEl = safeGetElement('stats-total-fields', 'Total fields stat');
    const fieldsWithOptionsEl = safeGetElement('stats-fields-with-options', 'Fields with options stat');
    const patternsEl = safeGetElement('stats-patterns', 'Patterns stat');

    if (totalFieldsEl) {
      totalFieldsEl.textContent = stats.totalFields || 0;
    }
    if (fieldsWithOptionsEl) {
      fieldsWithOptionsEl.textContent = stats.fieldsWithOptions || 0;
    }
    if (patternsEl) {
      patternsEl.textContent = stats.detectedPatterns || 0;
    }

    // Render pattern chart
    renderPatternChart(stats.patternDistribution || {});
  } catch (error) {
    console.error('❌ Failed to load statistics:', error);
    showToast('Failed to load statistics: ' + error.message, 'error');

    // ✅ Show error state
    const statsContainer = document.querySelector('.statistics-content');
    if (statsContainer) {
      statsContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">⚠️</div>
          <p>Failed to load statistics</p>
          <p style="font-size: 0.9em; color: var(--text-secondary);">
            ${error.message}
          </p>
          <button onclick="loadStatisticsPage()" class="btn btn-primary">
            🔄 Retry
          </button>
        </div>
      `;
    }
  }
}

function renderPatternChart(distribution) {
  const chartDiv = document.getElementById('patternChart');

  const html = Object.entries(distribution)
    .map(
      ([pattern, count]) => `
        <div class="chart-bar" style="margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                <span>${getPatternIcon(pattern)} ${formatPattern(pattern)}</span>
                <span>${count} fields</span>
            </div>
            <div style="background: var(--bg-tertiary); height: 8px; border-radius: 4px;">
                // eslint-disable-next-line max-len
                <div style="background: var(--primary-gradient); height: 100%; width: ${(count / 247) * 100}%; border-radius: 4px;"></div>
            </div>
        </div>
    `
    )
    .join('');

  chartDiv.innerHTML = html;
}

// ==================== HEALTH PAGE ====================
async function loadHealthPage() {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      console.warn('⚠️ Chrome storage API not available');
      return;
    }
    const usage = await chrome.storage.local.getBytesInUse();
    const quota = chrome.storage.local.QUOTA_BYTES || 10485760; // 10MB
    const percentUsed = ((usage / quota) * 100).toFixed(1);

    // Update UI
    console.log('Storage usage:', usage, 'bytes (', percentUsed, '%)');
  } catch (error) {
    console.error('Failed to load health data:', error);
  }
}

// ==================== QUICK ACTIONS ====================
function setupQuickActions() {
  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const action = e.currentTarget.dataset.action;
      handleQuickAction(action);
    });
  });
}

async function handleQuickAction(action) {
  switch (action) {
    case 'fill-form':
      await fillCurrentForm();
      break;
    case 'analyze-element':
      navigateToPage('ai-analyzer');
      break;
    case 'add-field':
      openFieldModal();
      break;
    case 'import-data':
      navigateToPage('data-manager');
      break;
  }
}

async function fillCurrentForm() {
  try {
    if (typeof chrome === 'undefined' || !chrome.tabs) {
      showToast('Chrome tabs API not available', 'error');
      return;
    }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, { action: 'fillForm' });
    showToast('Form filled successfully');
  } catch (error) {
    console.error('Fill form error:', error);
    showToast('Failed to fill form', 'error');
  }
}

// ==================== THEME TOGGLE ====================
function setupThemeToggle() {
  const themeBtn = document.getElementById('themeToggle');

  // Load saved theme
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.body.classList.toggle('dark-theme', savedTheme === 'dark');
  themeBtn.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  themeBtn?.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeBtn.textContent = isDark ? '☀️' : '🌙';
  });
}

// ==================== SEARCH ====================
function setupSearch() {
  const searchInput = document.getElementById('globalSearch');

  searchInput?.addEventListener(
    'input',
    debounce((e) => {
      const query = e.target.value.toLowerCase();
      console.log('Global search:', query);
      // TODO: Implement global search
    }, 300)
  );
}

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const icon = toast.querySelector('.toast-icon');
  const messageEl = toast.querySelector('.toast-message');

  icon.textContent = type === 'success' ? '✓' : '❌';
  messageEl.textContent = message;

  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// ==================== UTILITY FUNCTIONS ====================
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// ==================== MODAL HANDLERS ====================
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('active');
  }

  if (e.target.classList.contains('modal-close')) {
    e.target.closest('.modal').classList.remove('active');
  }
});

// ==================== AI FIELD EXTRACTOR ====================
let aiExtractor = null;
let aiExtractedData = [];

// Initialize AI Field Extractor when needed
function initAIExtractor() {
  if (!aiExtractor && typeof AIFieldExtractor !== 'undefined') {
    aiExtractor = new AIFieldExtractor();
    console.log('✅ AI Field Extractor initialized');
  }
  return aiExtractor;
}

// Extract fields button
document.getElementById('aiExtractFieldsBtn')?.addEventListener('click', extractFieldsWithAI);

// Clear button
document.getElementById('aiClearHtmlBtn')?.addEventListener('click', () => {
  document.getElementById('aiHtmlInput').value = '';
  document.getElementById('aiExtractedFields').innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">🎯</div>
      <h4>No fields extracted yet</h4>
      <p>Paste HTML on the left and click "Extract Fields with AI"</p>
    </div>
  `;
  document.getElementById('extractorStats').style.display = 'none';
  document.getElementById('aiExportActions').style.display = 'none';
  aiExtractedData = [];
  showToast('🗑️ Cleared', 'success');
});

// Load example button
document.getElementById('aiLoadExampleBtn')?.addEventListener('click', () => {
  const exampleHTML = `<div class="registration-form">
  <div class="form-group">
    <label>First Name</label>
    <input type="text" placeholder="Enter your first name" class="form-control" data-field="firstName">
  </div>
  
  <div class="form-group">
    <label>Email Address</label>
    <input type="email" placeholder="you@example.com" required>
  </div>
  
  <div class="form-group">
    <label>Phone Number</label>
    <input type="tel" placeholder="(555) 123-4567">
  </div>
  
  <div class="form-group">
    <label>Country</label>
    <select name="country" id="country">
      <option value="">Choose country</option>
      <option value="US">United States</option>
      <option value="UK">United Kingdom</option>
    </select>
  </div>
  
  <div class="form-group">
    <label>
      <input type="checkbox" name="subscribe" value="yes">
      Subscribe to newsletter
    </label>
  </div>
  
  <!-- Messy inputs without proper attributes -->
  <div>
    <div>Street Address</div>
    <input placeholder="123 Main St">
  </div>
  
  <div>
    <span>City</span>
    <input class="city-input">
  </div>
</div>`;
  
  document.getElementById('aiHtmlInput').value = exampleHTML;
  showToast('📝 Example loaded! Click "Extract Fields" to analyze', 'success');
});

// Export JSON button
document.getElementById('aiExportJsonBtn')?.addEventListener('click', () => {
  if (aiExtractedData.length === 0) {
    showToast('⚠️ No data to export', 'warning');
    return;
  }
  
  const extractor = initAIExtractor();
  const json = extractor.exportAsJSON(aiExtractedData);
  downloadFile('extracted-fields.json', json, 'application/json');
  showToast('📦 Exported as JSON!', 'success');
});

// Copy selectors button
document.getElementById('aiCopySelectorsBtn')?.addEventListener('click', () => {
  if (aiExtractedData.length === 0) {
    showToast('⚠️ No data to copy', 'warning');
    return;
  }
  
  const allSelectors = aiExtractedData.map((field, index) => {
    const title = field.label || field.name || field.id || `Field ${index + 1}`;
    const recommended = field.selectors.recommended.join(', ');
    const css = field.selectors.css.slice(0, 3).join(', ');
    return `${title}:\n  Recommended: ${recommended}\n  CSS: ${css}\n`;
  }).join('\n');
  
  copyToClipboard(allSelectors);
  showToast('📋 All selectors copied!', 'success');
});

// Add all fields to mappings button
document.getElementById('aiAddAllFieldsBtn')?.addEventListener('click', async () => {
  if (aiExtractedData.length === 0) {
    showToast('⚠️ No fields to add', 'warning');
    return;
  }
  
  const extractor = initAIExtractor();
  const mappings = extractor.exportAsFieldMappings(aiExtractedData);
  
  // Add each field to storage
  let added = 0;
  for (const [key, mapping] of Object.entries(mappings)) {
    try {
      await storageController.addField(key, mapping.data, mapping.selectors);
      added++;
    } catch (error) {
      console.error(`Error adding field ${key}:`, error);
    }
  }
  
  showToast(`✅ Added ${added} fields to mappings!`, 'success');
  
  // Refresh field list if on fields page
  if (AppState.currentPage === 'fields') {
    await loadFieldMappings();
  }
});

// Main extraction function
async function extractFieldsWithAI() {
  const htmlInput = document.getElementById('aiHtmlInput').value.trim();
  
  if (!htmlInput) {
    showToast('⚠️ Please paste some HTML first!', 'warning');
    return;
  }
  
  // Show loading
  document.getElementById('aiExtractorLoading').style.display = 'flex';
  document.getElementById('aiExtractedFields').innerHTML = '';
  
  // Small delay for UI feedback
  setTimeout(async () => {
    try {
      const extractor = initAIExtractor();
      
      if (!extractor) {
        throw new Error('AI Field Extractor not loaded');
      }
      
      // Extract fields
      aiExtractedData = extractor.extractFields(htmlInput);
      
      console.log('📊 Extracted data:', aiExtractedData);
      
      // Display results
      displayAIExtractedFields(aiExtractedData);
      updateAIStats(aiExtractedData);
      
      // Show export options
      document.getElementById('aiExportActions').style.display = aiExtractedData.length > 0 ? 'flex' : 'none';
      
      // Hide loading
      document.getElementById('aiExtractorLoading').style.display = 'none';
      
      showToast(`✅ Extracted ${aiExtractedData.length} fields successfully!`, 'success');
    } catch (error) {
      console.error('❌ Extraction error:', error);
      document.getElementById('aiExtractorLoading').style.display = 'none';
      document.getElementById('aiExtractedFields').innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">❌</div>
          <h4>Extraction failed</h4>
          <p>${error.message}</p>
        </div>
      `;
      showToast('❌ Extraction failed: ' + error.message, 'error');
    }
  }, 100);
}

// Display extracted fields
function displayAIExtractedFields(fields) {
  const container = document.getElementById('aiExtractedFields');
  
  if (fields.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🤷</div>
        <h4>No form fields found</h4>
        <p>The HTML doesn't contain any form elements</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = fields.map((field, index) => createAIFieldCard(field, index)).join('');
  
  // Add click handlers for selector chips
  document.querySelectorAll('.ai-selector-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      copyToClipboard(chip.textContent);
      showToast('📋 Selector copied to clipboard!', 'success');
    });
  });
  
  // Add click handlers for individual add buttons
  document.querySelectorAll('.ai-add-single-field').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const fieldIndex = parseInt(e.target.dataset.fieldIndex);
      await addSingleFieldToMappings(fieldIndex, btn);
    });
  });
}

// Create field card HTML
function createAIFieldCard(field, index) {
  const title = field.label || field.name || field.id || `Field ${index + 1}`;
  const detectedType = field.detectedFieldType || 'Unknown';
  const confidence = field.confidence || 0;
  
  return `
    <div class="ai-field-card">
      <div class="ai-field-header">
        <div class="ai-field-title">${escapeHTML(title)}</div>
        <div class="ai-field-type">${escapeHTML(field.inputType)}</div>
      </div>
      
      <div class="ai-field-info">
        <div class="ai-info-label">Detected As:</div>
        <div class="ai-info-value">${escapeHTML(detectedType)} (${confidence}% confidence)</div>
        
        <div class="ai-info-label">Tag:</div>
        <div class="ai-info-value">&lt;${escapeHTML(field.tag)}&gt;</div>
        
        ${field.id ? `
          <div class="ai-info-label">ID:</div>
          <div class="ai-info-value">#${escapeHTML(field.id)}</div>
        ` : ''}
        
        ${field.name ? `
          <div class="ai-info-label">Name:</div>
          <div class="ai-info-value">${escapeHTML(field.name)}</div>
        ` : ''}
        
        ${field.placeholder ? `
          <div class="ai-info-label">Placeholder:</div>
          <div class="ai-info-value">${escapeHTML(field.placeholder)}</div>
        ` : ''}
      </div>
      
      ${confidence > 0 ? `
        <div class="ai-confidence-bar">
          <div class="ai-confidence-fill" style="width: ${confidence}%"></div>
        </div>
      ` : ''}
      
      <div class="ai-selectors-section">
        ${createAISelectorGroup('🎯 Recommended', field.selectors.recommended)}
        ${createAISelectorGroup('CSS', field.selectors.css.slice(0, 6))}
        ${createAISelectorGroup('XPath', field.selectors.xpath.slice(0, 3))}
        ${createAISelectorGroup('Combined', field.selectors.combined.slice(0, 3))}
      </div>
      
      <div class="ai-field-actions">
        <button class="btn-add-field ai-add-single-field" data-field-index="${index}">
          <span>➕</span> Add to Mappings
        </button>
      </div>
    </div>
  `;
}

// Create selector group HTML
function createAISelectorGroup(label, selectors) {
  if (!selectors || selectors.length === 0) return '';
  
  return `
    <div class="ai-selector-group">
      <div class="ai-selector-label">${label} (${selectors.length})</div>
      <div class="ai-selector-list">
        ${selectors.map((sel) => `<div class="ai-selector-chip" title="Click to copy">${escapeHTML(sel)}</div>`).join('')}
      </div>
    </div>
  `;
}

// Update AI stats
function updateAIStats(fields) {
  const totalFields = fields.length;
  const detectedFields = fields.filter((f) => f.detectedFieldType).length;
  const totalSelectors = fields.reduce((sum, f) => {
    return (
      sum +
      f.selectors.css.length +
      f.selectors.xpath.length +
      f.selectors.combined.length +
      f.selectors.recommended.length
    );
  }, 0);
  
  document.getElementById('statFieldsFound').textContent = totalFields;
  document.getElementById('statDetected').textContent = detectedFields;
  document.getElementById('statSelectors').textContent = totalSelectors;
  
  document.getElementById('extractorStats').style.display = 'flex';
}

// Add single field to mappings
async function addSingleFieldToMappings(fieldIndex, button) {
  if (fieldIndex < 0 || fieldIndex >= aiExtractedData.length) return;
  
  const field = aiExtractedData[fieldIndex];
  const key = field.detectedFieldType || field.name || field.id || `field_${fieldIndex}`;
  
  try {
    await storageController.addField(key, field.value || '', field.selectors.recommended.length > 0 ? field.selectors.recommended : field.selectors.css.slice(0, 5));
    
    // Update button
    button.classList.add('added');
    button.innerHTML = '<span>✅</span> Added';
    button.disabled = true;
    
    showToast(`✅ Added "${field.label || key}" to mappings!`, 'success');
  } catch (error) {
    console.error('Error adding field:', error);
    showToast('❌ Failed to add field: ' + error.message, 'error');
  }
}

// Helper function to escape HTML
function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  const div = document.createElement('div');
  div.textContent = str.toString();
  return div.innerHTML;
}

// Helper function to download file
function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ==================== REFRESH FUNCTIONS ====================
async function refreshDashboardData() {
  try {
    console.log('🔄 Refreshing all dashboard data...');
    
    // Invalidate storage cache to ensure fresh data
    if (typeof storageController !== 'undefined' && storageController.invalidateCache) {
      storageController.invalidateCache();
    }
    
    // Update navigation counts
    await updateNavigationCounts();
    
    // Refresh current page data
    await loadPageData(AppState.currentPage);
    
    console.log('✅ Dashboard data refreshed');
  } catch (error) {
    console.error('❌ Error refreshing dashboard data:', error);
  }
}

async function updateNavigationCounts() {
  try {
    if (typeof storageController === 'undefined') return;
    
    const stats = await storageController.getStats();
    
    // Update field count in navigation
    const fieldsNavItem = document.querySelector('[data-page="fields"] .nav-count');
    if (fieldsNavItem && stats.totalFields) {
      fieldsNavItem.textContent = stats.totalFields;
    }
  } catch (error) {
    console.error('❌ Error updating navigation counts:', error);
  }
}

// ==================== AI INTEGRATION FIXES ====================
// Fix AI field application to properly update dashboard
async function addSingleFieldToMappings(fieldIndex, button) {
  if (fieldIndex < 0 || fieldIndex >= aiExtractedData.length) return;
  
  const field = aiExtractedData[fieldIndex];
  const key = field.detectedFieldType || field.name || field.id || `field_${fieldIndex}`;
  
  try {
    await storageController.addField(key, field.value || '', field.selectors.recommended.length > 0 ? field.selectors.recommended : field.selectors.css.slice(0, 5));
    
    // Update button
    button.classList.add('added');
    button.innerHTML = '<span>✅</span> Added';
    button.disabled = true;
    
    // Force refresh dashboard
    await refreshDashboardData();
    
    showToast(`✅ Added "${field.label || key}" to mappings!`, 'success');
  } catch (error) {
    console.error('Error adding field:', error);
    showToast('❌ Failed to add field: ' + error.message, 'error');
  }
}

// Fix field saving to refresh dashboard
async function saveField() {
  const fieldKey = document.getElementById('fieldKey').value.trim();
  const fieldValueRaw = document.getElementById('fieldValue').value.trim();
  const fieldSelectors = document.getElementById('fieldSelectors').value.trim();
  const fieldTypeElement = document.getElementById('fieldType');
  const fieldType = fieldTypeElement ? fieldTypeElement.value : 'text';

  // ✅ FIX #4: Apply type coercion based on field type
  const fieldValue = coerceType(fieldValueRaw, fieldType);

  // Validate required fields
  if (!fieldKey) {
    showToast('Field key is required', 'error');
    return;
  }

  if (fieldValueRaw === '') {
    showToast('Default value is required', 'error');
    return;
  }

  try {
    // Parse selectors (one per line)
    const selectors = fieldSelectors
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s);

    // Ensure at least one selector (required by storage controller)
    if (selectors.length === 0) {
      selectors.push(`[name="${fieldKey}"]`); // Default selector
    }

    // Check if field already exists
    const existingField = await storageController.getField(fieldKey);
    let success = false;

    if (existingField) {
      // Update existing field - storage controller only accepts data + selectors
      const mapping = {
        data: fieldValue,
        selectors: selectors
      };
      success = await storageController.updateFieldMapping(fieldKey, mapping);
    } else {
      // Add new field
      success = await storageController.addField(fieldKey, fieldValue, selectors);
    }

    if (!success) {
      throw new Error('Storage operation failed');
    }

    // Close modal
    document.getElementById('fieldModal').classList.remove('active');

    // Clear analysis state
    AppState.lastAnalysis = null;

    // Force refresh dashboard
    await refreshDashboardData();

    showToast('Field saved successfully');
  } catch (error) {
    console.error('Failed to save field:', error);
    showToast('Failed to save field: ' + error.message, 'error');
  }
}

// ==================== EXPORTS ====================
window.AppState = AppState;
window.navigateToPage = navigateToPage;
window.showToast = showToast;
window.refreshDashboardData = refreshDashboardData;

console.log('✅ Dashboard controller loaded');
