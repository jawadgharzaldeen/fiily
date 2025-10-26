/**
 * Message Validator - Security layer for Chrome extension messaging
 *
 * Prevents:
 * - External extensions sending malicious messages
 * - Message replay attacks
 * - Unauthorized sensitive operations
 * - Rate limiting abuse
 *
 * Features:
 * - Sender ID validation
 * - Message type whitelisting per context
 * - HMAC signatures for sensitive operations
 * - Rate limiting (10 messages/second per tab)
 */

class MessageValidator {
  constructor() {
    // Message type whitelist per sender context
    this.allowedMessages = {
      // Messages from popup/options/UI pages to background
      // Messages sent by extension pages (popup, options, etc.)
      extension: [
        'ping', // Check if content script is ready
        'injectScripts',
        'ensureInjection', // Auto-injection for reliable connections
        'addDomain',
        'removeDomain',
        'getHealthStatus',
        'performHealthCheck',
        'getFormStats',
        'fillForm',
        'autoSelectDropdowns',
        'autoCheckBoxes',
        'autoClickRadios',
        'clearForm',
        'focusFirstField',
        'clickSubmit'
      ],

      // Messages from content scripts to background
      content: [
        'scriptInjected', 
        'formDetected', 
        'fillComplete', 
        'errorReport', 
        'getFieldMappings', 
        'getInputTypes', 
        'ping',
        'formLearned',
        'addFieldMapping',
        'formCaptured',
        'aiAnalyzeElement'
      ],

      // Messages from background/popup to content scripts
      tab: [
        'ping', // Check if content script is ready
        'fillForm',
        'getFormStats',
        'autoSelectDropdowns',
        'autoCheckBoxes',
        'autoClickRadios',
        'clearForm',
        'focusFirstField',
        'clickSubmit',
        'updateConfig'
      ]
    };

    // Rate limiting: Track messages per tab/extension
    this.rateLimits = new Map();
    this.maxMessagesPerSecond = 10;
    this.rateLimitWindow = 1000; // 1 second

    // HMAC secret (in production, this should be generated per session)
    this.hmacSecret = this._generateSecret();

    // Sensitive operations requiring HMAC signature
    this.sensitiveOperations = ['fillForm', 'updateConfig', 'addDomain', 'removeDomain'];

    console.log('🔒 MessageValidator initialized');
  }

  /**
   * Generate random HMAC secret on initialization
   */
  _generateSecret() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Validate sender ID matches our extension
   */
  validateSender(sender) {
    if (!sender || !sender.id) {
      console.error('🚨 No sender ID provided');
      return {
        valid: false,
        error: 'No sender ID',
        code: 'INVALID_SENDER'
      };
    }

    // Check if sender is from our extension
    if (sender.id !== chrome.runtime.id) {
      console.error('🚨 Invalid sender ID:', sender.id, 'Expected:', chrome.runtime.id);
      return {
        valid: false,
        error: 'External sender not allowed',
        code: 'EXTERNAL_SENDER'
      };
    }

    return { valid: true };
  }

  /**
   * Validate message action is allowed for sender context
   */
  validateMessageType(action, context) {
    if (!action) {
      console.error('🚨 No action provided');
      return {
        valid: false,
        error: 'No action specified',
        code: 'NO_ACTION'
      };
    }

    // Determine sender context (extension page, content script, or tab)
    const allowedActions = this.allowedMessages[context] || [];

    if (!allowedActions.includes(action)) {
      console.error(`🚨 Action '${action}' not allowed in context '${context}'`);
      return {
        valid: false,
        error: `Action '${action}' not allowed`,
        code: 'FORBIDDEN_ACTION'
      };
    }

    return { valid: true };
  }

  /**
   * Check rate limiting for sender
   */
  checkRateLimit(senderId) {
    const now = Date.now();

    // Get or create rate limit entry
    if (!this.rateLimits.has(senderId)) {
      this.rateLimits.set(senderId, {
        messages: [],
        lastCleanup: now
      });
    }

    const limitData = this.rateLimits.get(senderId);

    // Clean old messages outside window
    limitData.messages = limitData.messages.filter((timestamp) => now - timestamp < this.rateLimitWindow);
    limitData.lastCleanup = now;

    // Check if rate limit exceeded
    if (limitData.messages.length >= this.maxMessagesPerSecond) {
      console.warn(`⚠️ Rate limit exceeded for ${senderId}:`, limitData.messages.length, 'messages/second');
      return {
        valid: false,
        error: 'Rate limit exceeded',
        code: 'RATE_LIMIT',
        retryAfter: this.rateLimitWindow
      };
    }

    // Add this message to tracking
    limitData.messages.push(now);

    return { valid: true };
  }

  /**
   * Generate HMAC signature for sensitive operations
   * @param {string} action - Message action
   * @param {object} data - Message data
   * @param {number} timestamp - Message timestamp
   */
  async generateHMAC(action, data, timestamp) {
    const message = JSON.stringify({ action, data, timestamp });
    const encoder = new TextEncoder();
    const keyData = encoder.encode(this.hmacSecret);
    const messageData = encoder.encode(message);

    // Import key for HMAC
    const key = await crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);

    // Generate signature
    const signature = await crypto.subtle.sign('HMAC', key, messageData);

    // Convert to hex string
    return Array.from(new Uint8Array(signature))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Verify HMAC signature for sensitive operations
   */
  async verifyHMAC(action, data, timestamp, signature) {
    const expectedSignature = await this.generateHMAC(action, data, timestamp);

    // Constant-time comparison to prevent timing attacks
    if (signature.length !== expectedSignature.length) {
      return false;
    }

    let result = 0;
    for (let i = 0; i < signature.length; i++) {
      result |= signature.charCodeAt(i) ^ expectedSignature.charCodeAt(i);
    }

    return result === 0;
  }

  /**
   * Validate HMAC signature for sensitive operations
   */
  async validateHMAC(request) {
    const { action, data, timestamp, signature } = request;

    // Check if action requires HMAC
    if (!this.sensitiveOperations.includes(action)) {
      return { valid: true }; // Not a sensitive operation
    }

    // Check if signature provided
    if (!signature) {
      console.error(`🚨 Sensitive operation '${action}' missing HMAC signature`);
      return {
        valid: false,
        error: 'HMAC signature required',
        code: 'MISSING_HMAC'
      };
    }

    // Check timestamp freshness (within 30 seconds)
    const now = Date.now();
    if (!timestamp || Math.abs(now - timestamp) > 30000) {
      console.error('🚨 HMAC timestamp too old or missing:', timestamp);
      return {
        valid: false,
        error: 'Message expired or invalid timestamp',
        code: 'EXPIRED_MESSAGE'
      };
    }

    // Verify signature
    const isValid = await this.verifyHMAC(action, data, timestamp, signature);

    if (!isValid) {
      console.error('🚨 Invalid HMAC signature for action:', action);
      return {
        valid: false,
        error: 'Invalid signature',
        code: 'INVALID_HMAC'
      };
    }

    return { valid: true };
  }

  /**
   * Determine sender context (extension, content, or tab)
   */
  getSenderContext(sender) {
    // If sender has tab property, it's a content script
    if (sender.tab) {
      return 'content';
    }

    // If sender URL is extension URL, it's an extension page
    if (sender.url && sender.url.startsWith(chrome.runtime.getURL(''))) {
      return 'extension';
    }

    // Default to tab context (for messages to content scripts)
    return 'tab';
  }

  /**
   * Comprehensive message validation
   * @param {object} request - Message request
   * @param {object} sender - Message sender
   * @returns {object} - Validation result
   */
  async validate(request, sender) {
    console.log('🔍 Validating message:', request.action, 'from', sender.id);

    // 1. Validate sender ID
    const senderValidation = this.validateSender(sender);
    if (!senderValidation.valid) {
      return senderValidation;
    }

    // 2. Determine sender context
    const context = this.getSenderContext(sender);
    console.log('📍 Sender context:', context);

    // 3. Validate message type for context
    const typeValidation = this.validateMessageType(request.action, context);
    if (!typeValidation.valid) {
      return typeValidation;
    }

    // 4. Check rate limiting
    const senderId = sender.tab ? `tab-${sender.tab.id}` : 'extension';
    const rateLimitValidation = this.checkRateLimit(senderId);
    if (!rateLimitValidation.valid) {
      return rateLimitValidation;
    }

    // 5. Validate HMAC for sensitive operations (skip for extension popup context)
    if (context !== 'extension') {
      const hmacValidation = await this.validateHMAC(request);
      if (!hmacValidation.valid) {
        return hmacValidation;
      }
    } else {
      console.log('🔓 Skipping HMAC validation for extension popup context');
    }

    console.log('✅ Message validated successfully');
    return { valid: true };
  }

  /**
   * Get rate limit stats for monitoring
   */
  getRateLimitStats() {
    const stats = {};
    const now = Date.now();

    for (const [senderId, data] of this.rateLimits.entries()) {
      const recentMessages = data.messages.filter((timestamp) => now - timestamp < this.rateLimitWindow);

      stats[senderId] = {
        recentMessages: recentMessages.length,
        maxAllowed: this.maxMessagesPerSecond,
        percentUsed: ((recentMessages.length / this.maxMessagesPerSecond) * 100).toFixed(1) + '%'
      };
    }

    return stats;
  }

  /**
   * Reset rate limits (for testing or cleanup)
   */
  resetRateLimits() {
    this.rateLimits.clear();
    console.log('🔄 Rate limits reset');
  }

  /**
   * Add allowed message type dynamically
   */
  allowMessageType(context, action) {
    if (!this.allowedMessages[context]) {
      this.allowedMessages[context] = [];
    }

    if (!this.allowedMessages[context].includes(action)) {
      this.allowedMessages[context].push(action);
      console.log(`➕ Added '${action}' to ${context} whitelist`);
    }
  }

  /**
   * Remove allowed message type
   */
  disallowMessageType(context, action) {
    if (this.allowedMessages[context]) {
      this.allowedMessages[context] = this.allowedMessages[context].filter((a) => a !== action);
      console.log(`➖ Removed '${action}' from ${context} whitelist`);
    }
  }
}

// Create global validator instance
// Used by background.js, content.js, domain-whitelist.js, etc.
// eslint-disable-next-line no-unused-vars
const messageValidator = new MessageValidator();

console.log('✅ Message validator loaded');
