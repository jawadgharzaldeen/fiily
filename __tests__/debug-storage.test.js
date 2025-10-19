/**
 * Debug Test - Chrome Storage Mock
 */

describe('Chrome Storage Mock Debug', () => {
  test('should call chrome.storage.local.get with callback', (done) => {
    chrome.storage.local.get(['testKey'], (result) => {
      console.log('✅ Callback called with:', result);
      expect(result).toBeDefined();
      done();
    });
  }, 5000);
  
  test('should return promise from chrome.storage.local.get', async () => {
    const result = await chrome.storage.local.get(['testKey']);
    console.log('✅ Promise resolved with:', result);
    expect(result).toBeDefined();
  });
  
  test('should set and get data', async () => {
    await chrome.storage.local.set({ testKey: 'testValue' });
    
    const result = await chrome.storage.local.get(['testKey']);
    console.log('✅ Set and get result:', result);
    expect(result.testKey).toBe('testValue');
  });
});
