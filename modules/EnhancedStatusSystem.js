/**
 * Enhanced Status System - Inspired by ACF Extension
 * Professional status bar with animations and better user feedback
 */

class EnhancedStatusSystem {
  constructor() {
    this.statusContainer = null;
    this.activeNotifications = new Map();
    this.setupStyles();
    this.createStatusContainer();
  }

  /**
   * Setup enhanced styles for status system
   */
  setupStyles() {
    if (document.getElementById('acf-status-styles')) return;

    const style = document.createElement('style');
    style.id = 'acf-status-styles';
    style.textContent = `
      .acf-status-container {
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 999998;
        pointer-events: none;
      }
      
      .acf-status-bar {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 25px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 500;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.2);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        transform: translateY(-60px);
        opacity: 0;
        max-width: 400px;
        text-align: center;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      
      .acf-status-bar.show {
        transform: translateY(0);
        opacity: 1;
      }
      
      .acf-status-bar.success {
        background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
      }
      
      .acf-status-bar.error {
        background: linear-gradient(135deg, #f44336 0%, #d32f2f 100%);
      }
      
      .acf-status-bar.warning {
        background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
      }
      
      .acf-status-bar.info {
        background: linear-gradient(135deg, #2196F3 0%, #1976D2 100%);
      }
      
      .acf-status-icon {
        font-size: 16px;
        animation: statusPulse 2s ease-in-out infinite;
      }
      
      .acf-progress-container {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: rgba(255,255,255,0.1);
        z-index: 999999;
        opacity: 0;
        transition: opacity 0.3s ease;
      }
      
      .acf-progress-container.show {
        opacity: 1;
      }
      
      .acf-progress-bar {
        height: 100%;
        background: linear-gradient(90deg, #4CAF50, #45a049);
        width: 0%;
        transition: width 0.3s ease;
        box-shadow: 0 0 10px rgba(76, 175, 80, 0.5);
      }
      
      .acf-notification {
        position: fixed;
        top: 80px;
        right: 20px;
        background: white;
        color: #333;
        padding: 16px 20px;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.2);
        border-left: 4px solid #4CAF50;
        max-width: 350px;
        z-index: 999997;
        transform: translateX(400px);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        pointer-events: auto;
        cursor: pointer;
      }
      
      .acf-notification.show {
        transform: translateX(0);
      }
      
      .acf-notification.error {
        border-left-color: #f44336;
      }
      
      .acf-notification.warning {
        border-left-color: #ff9800;
      }
      
      .acf-notification.info {
        border-left-color: #2196F3;
      }
      
      .acf-notification-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
        font-weight: 600;
        font-size: 14px;
      }
      
      .acf-notification-close {
        background: none;
        border: none;
        font-size: 18px;
        color: #999;
        cursor: pointer;
        padding: 0;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .acf-notification-body {
        font-size: 13px;
        line-height: 1.4;
        color: #666;
      }
      
      @keyframes statusPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.1); }
      }
      
      @keyframes slideIn {
        from { transform: translateY(-20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
      
      .acf-status-bar.animate-in {
        animation: slideIn 0.3s ease;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Create status container
   */
  createStatusContainer() {
    this.statusContainer = document.createElement('div');
    this.statusContainer.className = 'acf-status-container';
    document.body.appendChild(this.statusContainer);

    // Create progress container
    this.progressContainer = document.createElement('div');
    this.progressContainer.className = 'acf-progress-container';
    this.progressContainer.innerHTML = '<div class="acf-progress-bar"></div>';
    document.body.appendChild(this.progressContainer);
  }

  /**
   * Show status message - ACF pattern enhanced
   */
  show(message, type = 'info', duration = 3000, icon = null) {
    const statusBar = document.createElement('div');
    statusBar.className = `acf-status-bar ${type}`;
    
    const iconMap = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    };

    const statusIcon = icon || iconMap[type] || 'ℹ️';
    
    statusBar.innerHTML = `
      <span class="acf-status-icon">${statusIcon}</span>
      <span>${message}</span>
    `;

    // Clear existing status
    this.statusContainer.innerHTML = '';
    this.statusContainer.appendChild(statusBar);

    // Animate in
    requestAnimationFrame(() => {
      statusBar.classList.add('show', 'animate-in');
    });

    // Auto-hide after duration
    if (duration > 0) {
      setTimeout(() => {
        this.hide();
      }, duration);
    }

    console.log(`${statusIcon} ${message}`);
    return statusBar;
  }

  /**
   * Hide status bar
   */
  hide() {
    const statusBar = this.statusContainer.querySelector('.acf-status-bar');
    if (statusBar) {
      statusBar.classList.remove('show');
      setTimeout(() => {
        if (statusBar.parentNode) {
          statusBar.remove();
        }
      }, 300);
    }
  }

  /**
   * Show success message
   */
  success(message, duration = 3000) {
    return this.show(message, 'success', duration);
  }

  /**
   * Show error message
   */
  error(message, duration = 5000) {
    return this.show(message, 'error', duration);
  }

  /**
   * Show warning message
   */
  warning(message, duration = 4000) {
    return this.show(message, 'warning', duration);
  }

  /**
   * Show info message
   */
  info(message, duration = 3000) {
    return this.show(message, 'info', duration);
  }

  /**
   * Start operation with progress tracking
   */
  startOperation(message, totalSteps = 100) {
    this.show(message, 'info', 0, '⚡');
    this.showProgress();
    this.operationSteps = totalSteps;
    this.currentStep = 0;
  }

  /**
   * Update operation progress
   */
  updateProgress(step, message = null) {
    this.currentStep = step;
    const percentage = Math.min((step / this.operationSteps) * 100, 100);
    
    const progressBar = this.progressContainer.querySelector('.acf-progress-bar');
    if (progressBar) {
      progressBar.style.width = `${percentage}%`;
    }

    if (message) {
      const statusBar = this.statusContainer.querySelector('.acf-status-bar');
      if (statusBar) {
        const textSpan = statusBar.querySelector('span:last-child');
        if (textSpan) {
          textSpan.textContent = message;
        }
      }
    }
  }

  /**
   * Complete operation
   */
  completeOperation(message = 'Operation completed successfully!') {
    this.updateProgress(this.operationSteps);
    
    setTimeout(() => {
      this.hideProgress();
      this.success(message);
    }, 500);
  }

  /**
   * Show progress bar
   */
  showProgress() {
    this.progressContainer.classList.add('show');
  }

  /**
   * Hide progress bar
   */
  hideProgress() {
    this.progressContainer.classList.remove('show');
    setTimeout(() => {
      const progressBar = this.progressContainer.querySelector('.acf-progress-bar');
      if (progressBar) {
        progressBar.style.width = '0%';
      }
    }, 300);
  }

  /**
   * Show notification with dismiss capability
   */
  notify(title, message, type = 'info', duration = 8000) {
    const notificationId = Date.now();
    const notification = document.createElement('div');
    notification.className = `acf-notification ${type}`;
    notification.innerHTML = `
      <div class="acf-notification-header">
        <span>${title}</span>
        <button class="acf-notification-close">×</button>
      </div>
      <div class="acf-notification-body">${message}</div>
    `;

    // Position multiple notifications
    const existingNotifications = document.querySelectorAll('.acf-notification');
    const topOffset = 80 + (existingNotifications.length * 80);
    notification.style.top = `${topOffset}px`;

    document.body.appendChild(notification);

    // Animate in
    requestAnimationFrame(() => {
      notification.classList.add('show');
    });

    // Close button handler
    const closeBtn = notification.querySelector('.acf-notification-close');
    closeBtn.addEventListener('click', () => {
      this.dismissNotification(notification);
    });

    // Auto-dismiss
    if (duration > 0) {
      setTimeout(() => {
        this.dismissNotification(notification);
      }, duration);
    }

    // Click to dismiss
    notification.addEventListener('click', () => {
      this.dismissNotification(notification);
    });

    this.activeNotifications.set(notificationId, notification);
    return notificationId;
  }

  /**
   * Dismiss notification
   */
  dismissNotification(notification) {
    if (notification && notification.parentNode) {
      notification.classList.remove('show');
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove();
        }
      }, 300);
    }
  }

  /**
   * Show filling progress for forms
   */
  showFillingProgress(currentField, totalFields, fieldName) {
    const percentage = (currentField / totalFields) * 100;
    const message = `Filling ${fieldName} (${currentField}/${totalFields})`;
    
    if (currentField === 1) {
      this.startOperation(message, totalFields);
    } else {
      this.updateProgress(currentField, message);
    }

    if (currentField === totalFields) {
      setTimeout(() => {
        this.completeOperation(`All ${totalFields} fields filled successfully!`);
      }, 300);
    }
  }

  /**
   * Show scanning progress
   */
  showScanningProgress(message = 'Scanning page for form fields...') {
    this.show(message, 'info', 0, '🔍');
    
    // Simulate scanning animation
    let dots = 0;
    const interval = setInterval(() => {
      dots = (dots + 1) % 4;
      const dotString = '.'.repeat(dots);
      const statusBar = this.statusContainer.querySelector('.acf-status-bar');
      if (statusBar) {
        const textSpan = statusBar.querySelector('span:last-child');
        if (textSpan) {
          textSpan.textContent = message + dotString;
        }
      } else {
        clearInterval(interval);
      }
    }, 500);

    return interval;
  }

  /**
   * Clear all notifications
   */
  clearAll() {
    this.hide();
    this.hideProgress();
    
    this.activeNotifications.forEach(notification => {
      this.dismissNotification(notification);
    });
    this.activeNotifications.clear();
  }

  /**
   * Cleanup on destroy
   */
  destroy() {
    this.clearAll();
    
    if (this.statusContainer) {
      this.statusContainer.remove();
    }
    
    if (this.progressContainer) {
      this.progressContainer.remove();
    }

    const styles = document.getElementById('acf-status-styles');
    if (styles) {
      styles.remove();
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = EnhancedStatusSystem;
} else {
  window.EnhancedStatusSystem = EnhancedStatusSystem;
}