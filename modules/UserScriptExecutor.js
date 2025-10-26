/**
 * UserScript Execution System
 * Inspired by auto-clicker-auto-fill userscript functionality
 * 
 * Features:
 * - Safe JavaScript execution in isolated context
 * - Access to extension globals and utilities
 * - Error handling and timeout protection
 * - Sandbox environment for untrusted scripts
 * - Integration with form automation workflow
 */

class UserScriptExecutor {
  constructor(options = {}) {
    this.config = {
      timeout: options.timeout || 30000, // 30 seconds default
      enableSandbox: options.enableSandbox !== false,
      allowDOMAccess: options.allowDOMAccess !== false,
      allowExtensionAPI: options.allowExtensionAPI !== false,
      maxExecutionTime: options.maxExecutionTime || 10000,
      enableDebugging: options.enableDebugging || false,
      ...options
    };

    this.sandboxFrame = null;
    this.executionCount = 0;
    this.activeExecutions = new Map();
  }

  /**
   * Execute a user script with safety checks
   * @param {Object} script - Script configuration
   * @param {Object} context - Execution context
   * @returns {Promise} Execution result
   */
  async executeScript(script, context = {}) {
    const executionId = this._generateExecutionId();
    this.executionCount++;

    try {
      // Validate script
      this._validateScript(script);

      // Prepare execution context
      const execContext = this._prepareContext(context);

      // Log execution start
      if (this.config.enableDebugging) {
        console.log(`🚀 UserScript execution started [${executionId}]:`, script.name || 'Unnamed');
      }

      // Execute with timeout protection
      const result = await this._executeWithTimeout(script, execContext, executionId);

      // Log success
      if (this.config.enableDebugging) {
        console.log(`✅ UserScript completed [${executionId}]:`, result);
      }

      return {
        success: true,
        result: result,
        executionId: executionId,
        executionTime: Date.now() - this.activeExecutions.get(executionId)?.startTime
      };

    } catch (error) {
      console.error(`❌ UserScript failed [${executionId}]:`, error);
      
      return {
        success: false,
        error: error.message,
        executionId: executionId,
        executionTime: Date.now() - (this.activeExecutions.get(executionId)?.startTime || Date.now())
      };
    } finally {
      this.activeExecutions.delete(executionId);
    }
  }

  /**
   * Execute script with timeout protection
   */
  async _executeWithTimeout(script, context, executionId) {
    return new Promise((resolve, reject) => {
      // Store execution info
      this.activeExecutions.set(executionId, {
        startTime: Date.now(),
        script: script,
        timeout: null
      });

      // Set timeout
      const timeoutId = setTimeout(() => {
        this.activeExecutions.delete(executionId);
        reject(new Error(`Script execution timeout (${this.config.timeout}ms)`));
      }, this.config.timeout);

      // Store timeout for cleanup
      this.activeExecutions.get(executionId).timeout = timeoutId;

      // Execute script
      this._doExecute(script, context)
        .then(result => {
          clearTimeout(timeoutId);
          resolve(result);
        })
        .catch(error => {
          clearTimeout(timeoutId);
          reject(error);
        });
    });
  }

  /**
   * Actual script execution
   */
  async _doExecute(script, context) {
    if (this.config.enableSandbox) {
      return await this._executeInSandbox(script, context);
    } else {
      return await this._executeInMainContext(script, context);
    }
  }

  /**
   * Execute script in sandbox iframe
   */
  async _executeInSandbox(script, context) {
    // Create sandbox if not exists
    if (!this.sandboxFrame) {
      await this._createSandbox();
    }

    return new Promise((resolve, reject) => {
      const messageId = this._generateMessageId();
      
      // Set up message listener
      const messageHandler = (event) => {
        if (event.data.messageId === messageId) {
          window.removeEventListener('message', messageHandler);
          
          if (event.data.success) {
            resolve(event.data.result);
          } else {
            reject(new Error(event.data.error));
          }
        }
      };

      window.addEventListener('message', messageHandler);

      // Send script to sandbox
      this.sandboxFrame.contentWindow.postMessage({
        messageId: messageId,
        action: 'executeScript',
        script: script,
        context: context
      }, '*');
    });
  }

  /**
   * Execute script in main context (less safe but more powerful)
   */
  async _executeInMainContext(script, context) {
    // Create execution environment
    const scriptEnv = this._createScriptEnvironment(context);
    
    // Wrap script in function for isolation
    const wrappedScript = `
      (async function(env) {
        const { document, window, console, chrome, ext } = env;
        
        // User script code
        ${script.value}
        
      })(scriptEnv);
    `;

    try {
      // Execute script
      const result = await eval(wrappedScript);
      return result;
    } catch (error) {
      throw new Error(`Script execution failed: ${error.message}`);
    }
  }

  /**
   * Create sandbox iframe for safe execution
   */
  async _createSandbox() {
    return new Promise((resolve, reject) => {
      this.sandboxFrame = document.createElement('iframe');
      this.sandboxFrame.style.display = 'none';
      this.sandboxFrame.src = 'about:blank';
      
      this.sandboxFrame.onload = () => {
        // Set up sandbox environment
        const sandboxDoc = this.sandboxFrame.contentDocument;
        const sandboxWindow = this.sandboxFrame.contentWindow;
        
        // Create sandbox script
        const sandboxScript = sandboxDoc.createElement('script');
        sandboxScript.textContent = this._getSandboxCode();
        sandboxDoc.head.appendChild(sandboxScript);
        
        resolve();
      };
      
      this.sandboxFrame.onerror = reject;
      document.body.appendChild(this.sandboxFrame);
    });
  }

  /**
   * Get sandbox execution code
   */
  _getSandboxCode() {
    return `
      // Sandbox environment for user script execution
      window.addEventListener('message', async function(event) {
        if (event.data.action === 'executeScript') {
          const { messageId, script, context } = event.data;
          
          try {
            // Create limited environment
            const env = {
              console: {
                log: (...args) => parent.postMessage({ type: 'console', level: 'log', args }, '*'),
                warn: (...args) => parent.postMessage({ type: 'console', level: 'warn', args }, '*'),
                error: (...args) => parent.postMessage({ type: 'console', level: 'error', args }, '*')
              },
              setTimeout: window.setTimeout,
              setInterval: window.setInterval,
              clearTimeout: window.clearTimeout,
              clearInterval: window.clearInterval,
              fetch: window.fetch,
              ...context
            };
            
            // Execute user script
            const result = await (function() {
              ${script.value}
            }).call(env);
            
            // Send result back
            parent.postMessage({
              messageId: messageId,
              success: true,
              result: result
            }, '*');
            
          } catch (error) {
            parent.postMessage({
              messageId: messageId,
              success: false,
              error: error.message
            }, '*');
          }
        }
      });
    `;
  }

  /**
   * Create script execution environment
   */
  _createScriptEnvironment(context) {
    const env = {
      // Safe DOM access
      document: this.config.allowDOMAccess ? document : null,
      window: this.config.allowDOMAccess ? window : null,
      
      // Console for debugging
      console: {
        log: (...args) => console.log('📜 UserScript:', ...args),
        warn: (...args) => console.warn('📜 UserScript:', ...args),
        error: (...args) => console.error('📜 UserScript:', ...args),
        debug: (...args) => console.debug('📜 UserScript:', ...args)
      },
      
      // Extension context if available
      ext: this.config.allowExtensionAPI && window.ext ? window.ext : null,
      chrome: this.config.allowExtensionAPI ? chrome : null,
      
      // Utility functions
      sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
      waitForElement: (selector, timeout = 5000) => this._waitForElement(selector, timeout),
      
      // Form automation utilities
      fillInput: (selector, value) => this._fillInput(selector, value),
      clickElement: (selector) => this._clickElement(selector),
      selectOption: (selector, value) => this._selectOption(selector, value),
      
      // Context data
      ...context
    };

    return env;
  }

  /**
   * Utility: Wait for element to appear
   */
  async _waitForElement(selector, timeout = 5000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const element = document.querySelector(selector);
      if (element) {
        return element;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    throw new Error(`Element not found: ${selector}`);
  }

  /**
   * Utility: Fill input field
   */
  async _fillInput(selector, value) {
    const element = document.querySelector(selector);
    if (!element) {
      throw new Error(`Input not found: ${selector}`);
    }
    
    element.value = value;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    
    return true;
  }

  /**
   * Utility: Click element
   */
  async _clickElement(selector) {
    const element = document.querySelector(selector);
    if (!element) {
      throw new Error(`Element not found: ${selector}`);
    }
    
    element.click();
    return true;
  }

  /**
   * Utility: Select option
   */
  async _selectOption(selector, value) {
    const select = document.querySelector(selector);
    if (!select) {
      throw new Error(`Select not found: ${selector}`);
    }
    
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    
    return true;
  }

  /**
   * Validate script before execution
   */
  _validateScript(script) {
    if (!script) {
      throw new Error('Script is required');
    }
    
    if (!script.value || typeof script.value !== 'string') {
      throw new Error('Script value must be a string');
    }
    
    if (script.value.trim() === '') {
      throw new Error('Script cannot be empty');
    }
    
    // Check for dangerous patterns
    const dangerousPatterns = [
      /eval\s*\(/,
      /Function\s*\(/,
      /document\.write/,
      /innerHTML\s*=/,
      /outerHTML\s*=/
    ];
    
    for (const pattern of dangerousPatterns) {
      if (pattern.test(script.value)) {
        console.warn('⚠️ Potentially dangerous script pattern detected:', pattern);
      }
    }
  }

  /**
   * Prepare execution context
   */
  _prepareContext(context) {
    return {
      // Current page info
      url: window.location.href,
      title: document.title,
      
      // Timestamp
      timestamp: Date.now(),
      
      // Extension data
      extensionId: chrome?.runtime?.id,
      
      // User provided context
      ...context
    };
  }

  /**
   * Generate unique execution ID
   */
  _generateExecutionId() {
    return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate unique message ID
   */
  _generateMessageId() {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get execution statistics
   */
  getStats() {
    return {
      totalExecutions: this.executionCount,
      activeExecutions: this.activeExecutions.size,
      sandboxCreated: !!this.sandboxFrame,
      config: this.config
    };
  }

  /**
   * Stop all active executions
   */
  stopAll() {
    this.activeExecutions.forEach((execution, id) => {
      if (execution.timeout) {
        clearTimeout(execution.timeout);
      }
    });
    this.activeExecutions.clear();
    
    console.log('🛑 All user script executions stopped');
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    this.stopAll();
    
    if (this.sandboxFrame) {
      this.sandboxFrame.remove();
      this.sandboxFrame = null;
    }
  }

  /**
   * Test script syntax without execution
   */
  testScript(script) {
    try {
      this._validateScript(script);
      
      // Try to parse the script
      new Function(script.value);
      
      return { valid: true };
    } catch (error) {
      return { 
        valid: false, 
        error: error.message 
      };
    }
  }
}

console.log('✅ UserScriptExecutor module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { UserScriptExecutor };
}