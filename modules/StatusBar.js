/**
 * Enhanced Status Bar System
 * Inspired by auto-clicker-auto-fill status feedback
 * 
 * Features:
 * - Real-time progress feedback
 * - Multiple status types (info, success, warning, error)
 * - Auto-hide and manual dismiss
 * - Batch operation progress
 * - Configurable positioning and styling
 */

class StatusBar {
  constructor(options = {}) {
    this.config = {
      position: options.position || 'top-right', // top-left, top-right, bottom-left, bottom-right
      autoHideDelay: options.autoHideDelay || 3000,
      enableAutoHide: options.enableAutoHide !== false,
      showProgress: options.showProgress !== false,
      maxMessages: options.maxMessages || 5,
      enableSoundNotifications: options.enableSoundNotifications || false,
      ...options
    };

    this.container = null;
    this.currentMessages = [];
    this.isVisible = false;
    this.progressBar = null;
    this.currentOperation = null;
  }

  /**
   * Initialize the status bar
   */
  init() {
    if (this.container) return;

    this._createContainer();
    this._addStyles();
    console.log('✅ StatusBar initialized');
  }

  /**
   * Show status message
   */
  show(message, type = 'info', options = {}) {
    this.init();

    const config = { ...this.config, ...options };
    const messageId = this._generateId();

    const messageElement = this._createMessageElement(messageId, message, type, config);
    
    // Add to container
    this.container.appendChild(messageElement);
    this.currentMessages.push({ id: messageId, element: messageElement, type });

    // Manage message limit
    if (this.currentMessages.length > this.config.maxMessages) {
      this._removeOldestMessage();
    }

    // Show container
    this._showContainer();

    // Auto-hide if enabled
    if (config.enableAutoHide && config.autoHideDelay > 0) {
      setTimeout(() => {
        this._removeMessage(messageId);
      }, config.autoHideDelay);
    }

    // Play sound notification
    if (config.enableSoundNotifications) {
      this._playNotificationSound(type);
    }

    return messageId;
  }

  /**
   * Show info message
   */
  info(message, options = {}) {
    return this.show(message, 'info', options);
  }

  /**
   * Show success message
   */
  success(message, options = {}) {
    return this.show(message, 'success', options);
  }

  /**
   * Show warning message
   */
  warning(message, options = {}) {
    return this.show(message, 'warning', options);
  }

  /**
   * Show error message
   */
  error(message, options = {}) {
    return this.show(message, 'error', { 
      enableAutoHide: false, 
      ...options 
    });
  }

  /**
   * Start operation with progress tracking
   */
  startOperation(operationName, totalSteps = 0) {
    this.init();

    this.currentOperation = {
      name: operationName,
      totalSteps: totalSteps,
      currentStep: 0,
      startTime: Date.now(),
      messageId: null
    };

    if (this.config.showProgress && totalSteps > 0) {
      this._createProgressBar();
      this.currentOperation.messageId = this.show(
        `Starting ${operationName}...`,
        'info',
        { enableAutoHide: false }
      );
    } else {
      this.currentOperation.messageId = this.show(
        `${operationName} in progress...`,
        'info',
        { enableAutoHide: false }
      );
    }

    return this.currentOperation;
  }

  /**
   * Update operation progress
   */
  updateProgress(step, message = null) {
    if (!this.currentOperation) return;

    this.currentOperation.currentStep = step;
    
    if (this.config.showProgress && this.currentOperation.totalSteps > 0) {
      const percentage = Math.round((step / this.currentOperation.totalSteps) * 100);
      this._updateProgressBar(percentage);
    }

    if (message) {
      this._updateMessage(
        this.currentOperation.messageId,
        message || `${this.currentOperation.name}: ${step}/${this.currentOperation.totalSteps}`
      );
    }
  }

  /**
   * Complete current operation
   */
  completeOperation(message = null, type = 'success') {
    if (!this.currentOperation) return;

    const duration = Date.now() - this.currentOperation.startTime;
    const finalMessage = message || 
      `${this.currentOperation.name} completed in ${this._formatDuration(duration)}`;

    // Remove progress bar
    this._removeProgressBar();

    // Update final message
    this._updateMessage(this.currentOperation.messageId, finalMessage, type);

    // Auto-hide after delay
    setTimeout(() => {
      this._removeMessage(this.currentOperation.messageId);
    }, this.config.autoHideDelay);

    this.currentOperation = null;
  }

  /**
   * Fail current operation
   */
  failOperation(message = null) {
    if (!this.currentOperation) return;

    const finalMessage = message || `${this.currentOperation.name} failed`;
    this.completeOperation(finalMessage, 'error');
  }

  /**
   * Remove specific message
   */
  removeMessage(messageId) {
    this._removeMessage(messageId);
  }

  /**
   * Clear all messages
   */
  clear() {
    this.currentMessages.forEach(msg => {
      msg.element.remove();
    });
    this.currentMessages = [];
    this._hideContainer();
    this.currentOperation = null;
    this._removeProgressBar();
  }

  /**
   * Hide status bar
   */
  hide() {
    this._hideContainer();
  }

  /**
   * Create container element
   */
  _createContainer() {
    this.container = document.createElement('div');
    this.container.id = 'form-autofill-status-bar';
    this.container.className = `status-bar status-bar-${this.config.position}`;
    
    document.body.appendChild(this.container);
  }

  /**
   * Create message element
   */
  _createMessageElement(id, message, type, config) {
    const element = document.createElement('div');
    element.id = `status-message-${id}`;
    element.className = `status-message status-message-${type}`;
    
    // Create icon
    const icon = this._getIcon(type);
    
    // Create content
    element.innerHTML = `
      <div class="status-content">
        <span class="status-icon">${icon}</span>
        <span class="status-text">${this._escapeHtml(message)}</span>
        <button class="status-close" onclick="window.statusBar?.removeMessage('${id}')">&times;</button>
      </div>
      <div class="status-progress-container" style="display: none;">
        <div class="status-progress-bar">
          <div class="status-progress-fill"></div>
        </div>
      </div>
    `;

    return element;
  }

  /**
   * Create progress bar
   */
  _createProgressBar() {
    if (!this.currentOperation?.messageId) return;

    const messageElement = document.getElementById(`status-message-${this.currentOperation.messageId}`);
    if (messageElement) {
      const progressContainer = messageElement.querySelector('.status-progress-container');
      if (progressContainer) {
        progressContainer.style.display = 'block';
        this.progressBar = messageElement.querySelector('.status-progress-fill');
      }
    }
  }

  /**
   * Update progress bar
   */
  _updateProgressBar(percentage) {
    if (this.progressBar) {
      this.progressBar.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
    }
  }

  /**
   * Remove progress bar
   */
  _removeProgressBar() {
    if (this.currentOperation?.messageId) {
      const messageElement = document.getElementById(`status-message-${this.currentOperation.messageId}`);
      if (messageElement) {
        const progressContainer = messageElement.querySelector('.status-progress-container');
        if (progressContainer) {
          progressContainer.style.display = 'none';
        }
      }
    }
    this.progressBar = null;
  }

  /**
   * Update existing message
   */
  _updateMessage(messageId, newText, newType = null) {
    const messageElement = document.getElementById(`status-message-${messageId}`);
    if (messageElement) {
      const textElement = messageElement.querySelector('.status-text');
      if (textElement) {
        textElement.textContent = newText;
      }

      if (newType) {
        messageElement.className = `status-message status-message-${newType}`;
        const iconElement = messageElement.querySelector('.status-icon');
        if (iconElement) {
          iconElement.innerHTML = this._getIcon(newType);
        }
      }
    }
  }

  /**
   * Remove message by ID
   */
  _removeMessage(messageId) {
    const messageElement = document.getElementById(`status-message-${messageId}`);
    if (messageElement) {
      messageElement.style.animation = 'statusFadeOut 0.3s ease-out forwards';
      setTimeout(() => {
        messageElement.remove();
        this.currentMessages = this.currentMessages.filter(msg => msg.id !== messageId);
        
        if (this.currentMessages.length === 0) {
          this._hideContainer();
        }
      }, 300);
    }
  }

  /**
   * Remove oldest message
   */
  _removeOldestMessage() {
    if (this.currentMessages.length > 0) {
      const oldest = this.currentMessages[0];
      this._removeMessage(oldest.id);
    }
  }

  /**
   * Show container
   */
  _showContainer() {
    if (!this.isVisible) {
      this.container.style.display = 'block';
      this.container.style.animation = 'statusSlideIn 0.3s ease-out forwards';
      this.isVisible = true;
    }
  }

  /**
   * Hide container
   */
  _hideContainer() {
    if (this.isVisible) {
      this.container.style.animation = 'statusSlideOut 0.3s ease-out forwards';
      setTimeout(() => {
        this.container.style.display = 'none';
        this.isVisible = false;
      }, 300);
    }
  }

  /**
   * Get icon for message type
   */
  _getIcon(type) {
    const icons = {
      info: 'ℹ️',
      success: '✅',
      warning: '⚠️',
      error: '❌',
      progress: '⏳'
    };
    return icons[type] || icons.info;
  }

  /**
   * Play notification sound
   */
  _playNotificationSound(type) {
    // Create audio context for sound generation
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Different frequencies for different types
      const frequencies = {
        info: 800,
        success: 1000,
        warning: 600,
        error: 400
      };
      
      oscillator.frequency.value = frequencies[type] || frequencies.info;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.2);
    } catch (error) {
      // Sound notifications not supported
    }
  }

  /**
   * Add CSS styles
   */
  _addStyles() {
    const styleId = 'status-bar-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .status-bar {
        position: fixed;
        z-index: 999999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        max-width: 400px;
        display: none;
      }

      .status-bar-top-right {
        top: 20px;
        right: 20px;
      }

      .status-bar-top-left {
        top: 20px;
        left: 20px;
      }

      .status-bar-bottom-right {
        bottom: 20px;
        right: 20px;
      }

      .status-bar-bottom-left {
        bottom: 20px;
        left: 20px;
      }

      .status-message {
        background: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        margin-bottom: 10px;
        overflow: hidden;
        animation: statusSlideIn 0.3s ease-out forwards;
      }

      .status-message-info {
        border-left: 4px solid #007cba;
      }

      .status-message-success {
        border-left: 4px solid #28a745;
      }

      .status-message-warning {
        border-left: 4px solid #ffc107;
      }

      .status-message-error {
        border-left: 4px solid #dc3545;
      }

      .status-content {
        padding: 12px 16px;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .status-icon {
        font-size: 16px;
        flex-shrink: 0;
      }

      .status-text {
        flex: 1;
        line-height: 1.4;
        word-break: break-word;
      }

      .status-close {
        background: none;
        border: none;
        font-size: 18px;
        cursor: pointer;
        padding: 0;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #666;
        flex-shrink: 0;
      }

      .status-close:hover {
        color: #333;
        background: #f0f0f0;
        border-radius: 3px;
      }

      .status-progress-container {
        padding: 0 16px 12px;
      }

      .status-progress-bar {
        height: 4px;
        background: #e9ecef;
        border-radius: 2px;
        overflow: hidden;
      }

      .status-progress-fill {
        height: 100%;
        background: #007cba;
        border-radius: 2px;
        transition: width 0.3s ease;
        width: 0%;
      }

      .status-message-success .status-progress-fill {
        background: #28a745;
      }

      .status-message-warning .status-progress-fill {
        background: #ffc107;
      }

      .status-message-error .status-progress-fill {
        background: #dc3545;
      }

      @keyframes statusSlideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes statusSlideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }

      @keyframes statusFadeOut {
        from {
          opacity: 1;
          transform: scale(1);
        }
        to {
          opacity: 0;
          transform: scale(0.95);
        }
      }

      /* Responsive adjustments */
      @media (max-width: 480px) {
        .status-bar {
          max-width: calc(100vw - 40px);
          left: 20px !important;
          right: 20px !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Format duration in human readable format
   */
  _formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
  }

  /**
   * Escape HTML to prevent XSS
   */
  _escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Generate unique ID
   */
  _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Get current status
   */
  getStatus() {
    return {
      isVisible: this.isVisible,
      messageCount: this.currentMessages.length,
      currentOperation: this.currentOperation,
      config: this.config
    };
  }
}

// Create global instance
window.statusBar = new StatusBar();

console.log('✅ StatusBar module loaded');

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StatusBar };
}