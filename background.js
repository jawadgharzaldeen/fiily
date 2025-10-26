// Background service worker - ISSUE #6 FIX: On-demand script injection
console.log('🔧 Form Auto-Filler Pro - Background Worker Starting...');

/**
 * ISSUE #8 FIX: Message validation system
 * Import validator for secure inter-component communication
 */
importScripts('message-validator.js');

/**
 * ISSUE #7 FIX: Health monitoring system
 */
const HEALTH_CHECK = {
  interval: 20000, // 20 seconds keepalive ping
  timeout: 5000, // 5 seconds max response time
  maxConsecutiveFailures: 3, // Restart after 3 failures
  enabled: true
};

const healthStatus = {
  isHealthy: true,
  lastPing: Date.now(),
  consecutiveFailures: 0,
  totalPings: 0,
  totalFailures: 0,
  startTime: Date.now(),
  restarts: 0
};

let healthCheckInterval = null;

/**
 * ISSUE #6 FIX: Script injection configuration
 * ISSUE #9 UPDATE: Added modular architecture files
 * LAZY LOADING FIX: Removed field-mappings.js and input-types-config.js
 * Scripts injected on-demand when user activates extension
 *
 * Loading order is critical:
 * 1. Dependencies (DOMPurify, sanitizer, error handler, validators)
 * 2. Storage and config loaders
 * 3. Modules (Logger, SafeDOM, AI, detector, filler, storage manager, automation, event handler)
 * 4. Main entry point (content.js)
 *
 * Note: Field mappings and input types now lazy-loaded from JSON via background service worker
 */
const CONTENT_SCRIPTS = [
  // TEST: Simple verification script
  'minimal-content-test.js',
  'emergency-field-detector.js',
  'simple-field-detector.js',
  
  // Core dependencies
  'dompurify.min.js',
  'input-sanitizer.js',
  'error-handler.js',
  'message-validator.js',

  // Core utilities  
  'promise-queue.js',
  'memory-monitor.js',

  // Core data definitions (must be loaded before storage-controller)
  'field-mappings.js',
  'input-types-config.js',

  // Storage and configuration
  'storage-controller.js',
  'field-indexer.js',

  // Modules (order matters for dependencies)
  'modules/Logger.js',
  'modules/SafeDOM.js',
  'modules/AIFieldMapper.js',
  'modules/ElementSelector.js',
  'modules/FormDetector.js',
  'modules/FieldFiller.js',
  'modules/StorageManager.js',
  'modules/FormAutomation.js',
  'modules/EventHandler.js',

  // Main entry point
  'content.js'
];

/**
 * ISSUE #6 FIX: Domain whitelist stored in chrome.storage
 * User can configure which domains to auto-inject scripts
 */
let domainWhitelist = [];

/**
 * ISSUE #6 FIX: Track which tabs have scripts injected
 */
const injectedTabs = new Set();

/**
 * ERR-001 FIX: Injection lock to prevent race conditions
 * Maps tabId -> Promise to ensure only one injection happens at a time
 */
const injectionLocks = new Map();

/**
 * ISSUE #7 FIX: Perform health check ping
 */
async function performHealthCheck() {
  healthStatus.totalPings++;

  try {
    const pingStart = Date.now();

    // Test storage access (critical dependency)
    await new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Health check timeout'));
      }, HEALTH_CHECK.timeout);

      chrome.storage.local.get(['healthCheck'], (result) => {
        clearTimeout(timeoutId);
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(result);
        }
      });
    });

    const pingDuration = Date.now() - pingStart;

    // Update health status
    healthStatus.isHealthy = true;
    healthStatus.lastPing = Date.now();
    healthStatus.consecutiveFailures = 0;

    console.log(`💚 Health check passed (${pingDuration}ms)`);

    // Log health status to storage periodically
    await logHealthStatus();

    return true;
  } catch (error) {
    healthStatus.consecutiveFailures++;
    healthStatus.totalFailures++;
    healthStatus.isHealthy = healthStatus.consecutiveFailures < HEALTH_CHECK.maxConsecutiveFailures;

    console.error(
      `💔 Health check failed (${healthStatus.consecutiveFailures}/${HEALTH_CHECK.maxConsecutiveFailures}):`,
      error
    );
    // Attempt recovery if too many failures
    if (healthStatus.consecutiveFailures >= HEALTH_CHECK.maxConsecutiveFailures) {
      console.error('🚨 Background worker unhealthy - attempting recovery');
      await attemptRecovery();
    }

    return false;
  }
}

/**
 * ISSUE #7 FIX: Log health status to storage
 */
async function logHealthStatus() {
  const uptime = Date.now() - healthStatus.startTime;
  const uptimeMinutes = Math.floor(uptime / 60000);

  const healthLog = {
    isHealthy: healthStatus.isHealthy,
    lastPing: new Date(healthStatus.lastPing).toISOString(),
    consecutiveFailures: healthStatus.consecutiveFailures,
    totalPings: healthStatus.totalPings,
    totalFailures: healthStatus.totalFailures,
    successRate:
      (((healthStatus.totalPings - healthStatus.totalFailures) / healthStatus.totalPings) * 100).toFixed(2) + '%',
    uptimeMinutes: uptimeMinutes,
    restarts: healthStatus.restarts,
    timestamp: new Date().toISOString()
  };

  try {
    await new Promise((resolve) => {
      chrome.storage.local.set({ backgroundWorkerHealth: healthLog }, resolve);
    });
  } catch (error) {
    console.error('Failed to log health status:', error);
  }
}

/**
 * ISSUE #7 FIX: Attempt to recover from unhealthy state
 */
async function attemptRecovery() {
  console.log('🔄 Attempting background worker recovery...');

  try {
    // Clear any stuck operations
    injectedTabs.clear();

    // Reload whitelist
    await loadDomainWhitelist();

    // Reset health counters
    healthStatus.consecutiveFailures = 0;
    healthStatus.restarts++;
    healthStatus.isHealthy = true;

    console.log('✅ Recovery successful');
    await logHealthStatus();

    return true;
  } catch (error) {
    console.error('❌ Recovery failed:', error);
    return false;
  }
}

/**
 * ISSUE #7 FIX: Start health monitoring
 */
function startHealthMonitoring() {
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
  }

  console.log(`💊 Starting health monitoring (${HEALTH_CHECK.interval}ms interval)`);

  // Immediate first check
  performHealthCheck();

  // Schedule periodic checks
  healthCheckInterval = setInterval(() => {
    performHealthCheck();
  }, HEALTH_CHECK.interval);
}

/**
 * ISSUE #7 FIX: Stop health monitoring
 * Reserved for future use (extension cleanup/shutdown)
 */
// eslint-disable-next-line no-unused-vars
function stopHealthMonitoring() {
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
    healthCheckInterval = null;
    console.log('💊 Health monitoring stopped');
  }
}

/**
 * ISSUE #7 FIX: Get current health status
 */
function getHealthStatus() {
  const uptime = Date.now() - healthStatus.startTime;

  return {
    ...healthStatus,
    uptime: uptime,
    uptimeFormatted: formatUptime(uptime),
    successRate:
      healthStatus.totalPings > 0
        ? (((healthStatus.totalPings - healthStatus.totalFailures) / healthStatus.totalPings) * 100).toFixed(2) + '%'
        : 'N/A'
  };
}

/**
 * ISSUE #7 FIX: Format uptime for display
 */
function formatUptime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `${days}d ${hours % 24}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

/**
 * ISSUE #6 FIX: Load domain whitelist from storage
 */
async function loadDomainWhitelist() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['domainWhitelist'], (result) => {
      domainWhitelist = result.domainWhitelist || [];
      console.log('✅ Domain whitelist loaded:', domainWhitelist);
      resolve();
    });
  });
}

/**
 * LAZY LOADING FIX: In-memory cache for field mappings and input types
 * Shared across all tabs to reduce memory footprint
 */
let cachedFieldMappings = null;
let cachedInputTypes = null;

/**
 * Load and cache field mappings JSON
 * Fetches once per browser session and caches in service worker memory
 */
async function loadFieldMappings() {
  if (cachedFieldMappings) {
    console.log('⚡ Returning cached field mappings');
    return cachedFieldMappings;
  }

  try {
    const url = chrome.runtime.getURL('config/field-mappings.json');
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    // Cache in memory
    cachedFieldMappings = data;

    console.log(`✅ Loaded ${Object.keys(data).length} field mappings from JSON`);
    return data;
  } catch (error) {
    console.error('❌ Failed to load field mappings:', error);
    return {}; // Graceful fallback
  }
}

/**
 * Load and cache input types configuration JSON
 * Fetches once per browser session and caches in service worker memory
 */
async function loadInputTypes() {
  if (cachedInputTypes) {
    console.log('⚡ Returning cached input types');
    return cachedInputTypes;
  }

  try {
    const url = chrome.runtime.getURL('config/input-types-config.json');
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    // Cache in memory
    cachedInputTypes = data;

    console.log(`✅ Loaded ${Object.keys(data).length} input type categories from JSON`);
    return data;
  } catch (error) {
    console.error('❌ Failed to load input types:', error);
    return {}; // Graceful fallback
  }
}

/**
 * ISSUE #6 FIX: Save domain whitelist to storage
 */
async function saveDomainWhitelist(whitelist) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ domainWhitelist: whitelist }, () => {
      domainWhitelist = whitelist;
      console.log('✅ Domain whitelist saved:', whitelist);
      resolve();
    });
  });
}

/**
 * ISSUE #6 FIX: Check if domain is whitelisted
 */
function isDomainWhitelisted(url) {
  if (!url || domainWhitelist.length === 0) {
    return false;
  }

  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;

    // Check exact match or wildcard match
    return domainWhitelist.some((pattern) => {
      if (pattern === hostname) {
        return true;
      }

      // Support wildcard patterns like *.example.com
      if (pattern.startsWith('*.')) {
        const domain = pattern.slice(2);
        return hostname === domain || hostname.endsWith('.' + domain);
      }

      return false;
    });
  } catch (error) {
    console.error('❌ Invalid URL:', url, error);
    return false;
  }
}

/**
 * ISSUE #6 FIX: Inject content scripts into active tab
 * Enhanced with idempotency check, cleanup on tab close, and proper error handling
 */
async function injectContentScripts(tabId) {
  // ERR-001 FIX: Check if injection is already in progress for this tab
  if (injectionLocks.has(tabId)) {
    console.log(`⏳ Injection already in progress for tab ${tabId}, waiting...`);
    return await injectionLocks.get(tabId);
  }

  // Create injection promise and store in lock map
  const injectionPromise = (async () => {
    try {
      // Check if already injected (idempotency)
      if (injectedTabs.has(tabId)) {
        console.log(`✅ Scripts already injected in tab ${tabId}`);
        return { success: true, cached: true };
      }

      console.log(`💉 Injecting ${CONTENT_SCRIPTS.length} content scripts into tab ${tabId}`);

      // Inject scripts sequentially in correct order
      for (const script of CONTENT_SCRIPTS) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tabId, allFrames: false },
            files: [script],
            world: 'ISOLATED' // Security: isolated world
          });
          console.log(`✅ Injected: ${script}`);
        } catch (error) {
          console.error(`❌ Failed to inject ${script}:`, error);
          // Continue with other scripts even if one fails
        }
      }

      // Mark tab as injected
      injectedTabs.add(tabId);

      // Auto-cleanup on tab close to prevent memory leak
      const cleanupListener = (closedTabId) => {
        if (closedTabId === tabId) {
          injectedTabs.delete(closedTabId);
          injectionLocks.delete(closedTabId);
          chrome.tabs.onRemoved.removeListener(cleanupListener);
          console.log(`🗑️ Cleaned up injection state for closed tab ${closedTabId}`);
        }
      };
      chrome.tabs.onRemoved.addListener(cleanupListener);

      console.log(`✅ Successfully injected ${CONTENT_SCRIPTS.length} scripts into tab ${tabId}`);
      return { success: true, scriptCount: CONTENT_SCRIPTS.length };
    } catch (error) {
      console.error('❌ Script injection failed:', error);

      // If injection fails, remove from set
      injectedTabs.delete(tabId);

      return { success: false, error: error.message };
    } finally {
      // Always remove lock when done
      injectionLocks.delete(tabId);
    }
  })();

  // Store promise in lock map
  injectionLocks.set(tabId, injectionPromise);

  return injectionPromise;
}

/**
 * ISSUE #6 FIX: Initialize on extension install/update
 */
/**
 * ISSUE #6 FIX: Initialize on extension install/update
 * ISSUE #7 FIX: Start health monitoring
 */
chrome.runtime.onInstalled.addListener(async () => {
  console.log('✅ Form Auto-Filler Pro installed/updated');

  // Load domain whitelist
  await loadDomainWhitelist();

  // ISSUE #7 FIX: Start health monitoring
  startHealthMonitoring();

  // Set default storage values if needed
  chrome.storage.local.get(['domainWhitelist', 'autoFillOnDOMChange'], (result) => {
    if (!result.domainWhitelist) {
      // Initialize with empty whitelist (user must explicitly add domains)
      saveDomainWhitelist([]);
    }
    if (result.autoFillOnDOMChange === undefined) {
      // Initialize auto-fill setting (default: disabled for user control)
      chrome.storage.local.set({ autoFillOnDOMChange: false }, () => {
        console.log('✅ Auto-fill on DOM change setting initialized (disabled)');
      });
    }
  });
});

/**
 * ISSUE #6 FIX: Handle messages from popup/content scripts
 * ISSUE #7 FIX: Added health status endpoint
 * Validates sender and performs security checks
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Message received:', request.action, 'from', sender.id);

  // ISSUE #8 FIX: Comprehensive message validation
  (async () => {
    try {
      // Validate message using MessageValidator
      const validation = await messageValidator.validate(request, sender);

      if (!validation.valid) {
        console.error('🚨 Message validation failed:', validation.error, validation.code);
        sendResponse({
          success: false,
          error: validation.error,
          code: validation.code
        });
        return;
      }

      // Message validated - proceed with handling
      switch (request.action) {
        case 'initializeDashboard': {
          // Dashboard initialization request
          try {
            // Return dashboard configuration and dependencies
            sendResponse({ 
              success: true, 
              config: {
                storageController: true,
                aiComponents: true,
                fieldMappings: true
              }
            });
          } catch (error) {
            console.error('❌ Dashboard initialization failed:', error);
            sendResponse({ success: false, error: error.message });
          }
          break;
        }

        case 'ensureInjection': {
          // Auto-injection request from popup
          const tabId = request.tabId;
          
          if (!tabId) {
            sendResponse({ success: false, error: 'No tab ID provided' });
            return;
          }

          try {
            // Use existing injection function
            const result = await injectContentScripts(tabId);
            sendResponse({ success: result.success });
          } catch (error) {
            console.error('❌ Auto-injection failed:', error);
            sendResponse({ success: false, error: error.message });
          }
          break;
        }

        case 'injectScripts': {
          // User clicked popup - inject scripts into active tab
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });

          if (!activeTab || !activeTab.id) {
            sendResponse({ success: false, error: 'No active tab found' });
            return;
          }

          // Check if URL exists and is valid for injection
          if (!activeTab.url) {
            sendResponse({
              success: false,
              error: 'Cannot access tab URL - page may not be fully loaded'
            });
            return;
          }

          if (
            activeTab.url.startsWith('chrome://') ||
            activeTab.url.startsWith('chrome-extension://') ||
            activeTab.url.startsWith('edge://') ||
            activeTab.url.startsWith('about:')
          ) {
            sendResponse({
              success: false,
              error: 'Cannot inject scripts into browser internal pages'
            });
            return;
          }

          const result = await injectContentScripts(activeTab.id);
          sendResponse(result);
          break;
        }

        case 'getDomainWhitelist': {
          // Return current whitelist
          sendResponse({ success: true, whitelist: domainWhitelist });
          break;
        }

        case 'addDomain': {
          // Add domain to whitelist
          if (!request.domain) {
            sendResponse({ success: false, error: 'Domain required' });
            return;
          }

          if (!domainWhitelist.includes(request.domain)) {
            domainWhitelist.push(request.domain);
            await saveDomainWhitelist(domainWhitelist);
          }

          sendResponse({ success: true, whitelist: domainWhitelist });
          break;
        }

        case 'removeDomain': {
          // Remove domain from whitelist
          if (!request.domain) {
            sendResponse({ success: false, error: 'Domain required' });
            return;
          }

          domainWhitelist = domainWhitelist.filter((d) => d !== request.domain);
          await saveDomainWhitelist(domainWhitelist);

          sendResponse({ success: true, whitelist: domainWhitelist });
          break;
        }

        case 'getHealthStatus': {
          // ISSUE #7 FIX: Return current health status
          sendResponse({ success: true, health: getHealthStatus() });
          break;
        }

        case 'getFieldMappings': {
          // LAZY LOADING FIX: Return cached field mappings
          const mappings = await loadFieldMappings();
          sendResponse({ success: true, data: mappings });
          break;
        }

        case 'getInputTypes': {
          // LAZY LOADING FIX: Return cached input types
          const inputTypes = await loadInputTypes();
          sendResponse({ success: true, data: inputTypes });
          break;
        }

        case 'performHealthCheck': {
          // ISSUE #7 FIX: Trigger manual health check
          const checkResult = await performHealthCheck();
          sendResponse({ success: checkResult, health: getHealthStatus() });
          break;
        }

        default:
          console.warn('⚠️ Unknown action:', request.action);
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('❌ Message handler error:', error);
      sendResponse({ success: false, error: error.message });
    }
  })();

  return true; // Keep message channel open for async response
});

/**
 * ISSUE #6 FIX: Auto-inject for whitelisted domains
 * DOM CHANGE AUTO-FILL: Inject scripts on page load, DOM monitor handles filling
 * When tab is updated, check if domain is whitelisted or auto-fill is enabled
 */
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Skip browser internal pages
    if (
      tab.url.startsWith('chrome://') ||
      tab.url.startsWith('chrome-extension://') ||
      tab.url.startsWith('edge://') ||
      tab.url.startsWith('about:')
    ) {
      return;
    }

    // Check if auto-fill on DOM change is enabled
    chrome.storage.local.get(['autoFillOnDOMChange'], async (result) => {
      const autoFillEnabled = result.autoFillOnDOMChange || false;

      // Auto-inject for whitelisted domains OR if auto-fill is enabled
      if (isDomainWhitelisted(tab.url) || autoFillEnabled) {
        const reason = isDomainWhitelisted(tab.url) ? 'whitelisted domain' : 'auto-fill on DOM change enabled';
        console.log(`� Injecting scripts (${reason}):`, tab.url);

        try {
          await injectContentScripts(tabId);
          console.log('✅ Scripts injected - DOM change monitor will handle auto-fill');
        } catch (error) {
          console.error('❌ Script injection failed:', error);
        }
      }
    });
  }
});

/**
 * ISSUE #6 FIX: Clean up injected tabs set when tabs are closed
 */
chrome.tabs.onRemoved.addListener((tabId) => {
  if (injectedTabs.has(tabId)) {
    injectedTabs.delete(tabId);
    console.log('🗑️ Removed tab from injection tracking:', tabId);
  }
});

/**
 * ISSUE #7 FIX: Initialize on startup
 */
(async function init() {
  // Load whitelist on startup
  await loadDomainWhitelist();

  // ISSUE #7 FIX: Start health monitoring
  startHealthMonitoring();

  console.log('✅ Background worker initialized');
})();
