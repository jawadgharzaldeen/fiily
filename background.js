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
  interval: 20000,           // 20 seconds keepalive ping
  timeout: 5000,             // 5 seconds max response time
  maxConsecutiveFailures: 3, // Restart after 3 failures
  enabled: true
};

let healthStatus = {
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
 * Scripts injected on-demand when user activates extension
 * 
 * Loading order is critical:
 * 1. Dependencies (DOMPurify, sanitizer, error handler, validators)
 * 2. Data files (mappings, configs)
 * 3. Storage and config loaders
 * 4. Modules (detector, filler, storage manager, automation, event handler)
 * 5. Main entry point (content.js)
 */
const CONTENT_SCRIPTS = [
  // Core dependencies
  'dompurify.min.js',
  'input-sanitizer.js',
  'error-handler.js',
  'message-validator.js',
  
  // Data files
  'field-mappings.js',
  'input-types-config.js',
  
  // Storage and configuration
  'storage-controller.js',
  'config-loader.js',
  'field-indexer.js',
  
  // ISSUE #9: Modular architecture files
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
    
    console.error(`💔 Health check failed (${healthStatus.consecutiveFailures}/${HEALTH_CHECK.maxConsecutiveFailures}):`, error);
    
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
    successRate: ((healthStatus.totalPings - healthStatus.totalFailures) / healthStatus.totalPings * 100).toFixed(2) + '%',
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
 */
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
    successRate: healthStatus.totalPings > 0 
      ? ((healthStatus.totalPings - healthStatus.totalFailures) / healthStatus.totalPings * 100).toFixed(2) + '%'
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
  
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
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
    return domainWhitelist.some(pattern => {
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
 * Only injects when user triggers action (activeTab permission)
 */
async function injectContentScripts(tabId) {
  try {
    // Check if already injected
    if (injectedTabs.has(tabId)) {
      console.log('⏭️ Scripts already injected into tab', tabId);
      return true;
    }
    
    console.log('💉 Injecting content scripts into tab', tabId);
    
    // Inject scripts sequentially
    for (const script of CONTENT_SCRIPTS) {
      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: [script]
      });
      console.log(`✅ Injected: ${script}`);
    }
    
    // Mark tab as injected
    injectedTabs.add(tabId);
    console.log('✅ All content scripts injected successfully');
    
    return true;
  } catch (error) {
    console.error('❌ Script injection failed:', error);
    
    // If injection fails, remove from set
    injectedTabs.delete(tabId);
    
    throw error;
  }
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
  chrome.storage.local.get(['domainWhitelist'], (result) => {
    if (!result.domainWhitelist) {
      // Initialize with empty whitelist (user must explicitly add domains)
      saveDomainWhitelist([]);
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
        case 'injectScripts':
          // User clicked popup - inject scripts into active tab
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          
          if (!activeTab || !activeTab.id) {
            sendResponse({ success: false, error: 'No active tab found' });
            return;
          }
          
          // Check if URL is valid for injection
          if (activeTab.url.startsWith('chrome://') || 
              activeTab.url.startsWith('chrome-extension://') ||
              activeTab.url.startsWith('edge://') ||
              activeTab.url.startsWith('about:')) {
            sendResponse({ 
              success: false, 
              error: 'Cannot inject scripts into browser internal pages' 
            });
            return;
          }
          
          const injected = await injectContentScripts(activeTab.id);
          sendResponse({ success: injected, tabId: activeTab.id });
          break;
          
        case 'getDomainWhitelist':
          // Return current whitelist
          sendResponse({ success: true, whitelist: domainWhitelist });
          break;
          
        case 'addDomain':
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
          
        case 'removeDomain':
          // Remove domain from whitelist
          if (!request.domain) {
            sendResponse({ success: false, error: 'Domain required' });
            return;
          }
          
          domainWhitelist = domainWhitelist.filter(d => d !== request.domain);
          await saveDomainWhitelist(domainWhitelist);
          
          sendResponse({ success: true, whitelist: domainWhitelist });
          break;
          
        case 'getHealthStatus':
          // ISSUE #7 FIX: Return current health status
          sendResponse({ success: true, health: getHealthStatus() });
          break;
          
        case 'performHealthCheck':
          // ISSUE #7 FIX: Trigger manual health check
          const checkResult = await performHealthCheck();
          sendResponse({ success: checkResult, health: getHealthStatus() });
          break;
          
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
 * When tab is updated, check if domain is whitelisted
 */
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Check if domain is whitelisted
    if (isDomainWhitelisted(tab.url)) {
      console.log('🔓 Whitelisted domain detected:', tab.url);
      try {
        await injectContentScripts(tabId);
        console.log('✅ Auto-injected scripts for whitelisted domain');
      } catch (error) {
        console.error('❌ Auto-injection failed:', error);
      }
    }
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
