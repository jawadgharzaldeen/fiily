// Background service worker - ISSUE #6 FIX: On-demand script injection
console.log('🔧 Form Auto-Filler Pro - Background Worker Starting...');

/**
 * ISSUE #6 FIX: Script injection configuration
 * Scripts injected on-demand when user activates extension
 */
const CONTENT_SCRIPTS = [
  'dompurify.min.js',
  'input-sanitizer.js',
  'error-handler.js',
  'field-mappings.js',
  'input-types-config.js',
  'storage-controller.js',
  'config-loader.js',
  'field-indexer.js',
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
chrome.runtime.onInstalled.addListener(async () => {
  console.log('✅ Form Auto-Filler Pro installed/updated');
  
  // Load domain whitelist
  await loadDomainWhitelist();
  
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
 * Validates sender and performs security checks
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Message received:', request.action, 'from', sender.id);
  
  // ISSUE #8 PREP: Validate sender is from our extension
  if (sender.id !== chrome.runtime.id) {
    console.error('🚨 Invalid sender ID:', sender.id);
    sendResponse({ success: false, error: 'Invalid sender' });
    return false;
  }
  
  // Handle different message actions
  (async () => {
    try {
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

// Load whitelist on startup
loadDomainWhitelist();

console.log('✅ Background worker initialized');
