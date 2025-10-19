// Background service worker
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension installed');
  
  // Set default values
  chrome.storage.sync.set({
    key: 'default_value'
  });
});

// Listen for messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Message received in background:', request);
  
  if (request.action === 'getData') {
    // Handle data request
    sendResponse({data: 'some data'});
  }
  
  return true; // Keep message channel open for async response
});

// Example: Listen for tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    console.log('Tab loaded:', tab.url);
  }
});
