/**
 * Enhanced Recording Wizard - Inspired by ACF Extension
 * Visual element selection with hover effects and real-time capture
 */

class EnhancedRecordingWizard {
  constructor() {
    this.isRecording = false;
    this.recordedActions = [];
    this.hoverElement = null;
    this.pathGenerator = new DOMPathGenerator();
    this.popupElement = null;
    this.listeners = new Map();
    this.setupStyles();
  }

  /**
   * Setup CSS styles for visual feedback
   */
  setupStyles() {
    if (document.getElementById('acf-recording-styles')) return;

    const style = document.createElement('style');
    style.id = 'acf-recording-styles';
    style.textContent = `
      .acf-hover-highlight {
        outline: 3px solid #4CAF50 !important;
        outline-offset: 2px !important;
        background-color: rgba(76, 175, 80, 0.1) !important;
        transition: all 0.2s ease !important;
        cursor: crosshair !important;
      }
      
      .acf-recording-popup {
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 15px 20px;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        z-index: 999999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        min-width: 280px;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.2);
      }
      
      .acf-recording-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      
      .acf-recording-title {
        font-size: 16px;
        font-weight: 600;
        margin: 0;
      }
      
      .acf-recording-close {
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
      }
      
      .acf-recording-status {
        font-size: 14px;
        margin-bottom: 10px;
        display: flex;
        align-items: center;
      }
      
      .acf-recording-indicator {
        width: 8px;
        height: 8px;
        background: #ff4444;
        border-radius: 50%;
        margin-right: 8px;
        animation: pulse 1.5s infinite;
      }
      
      @keyframes pulse {
        0% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.5; transform: scale(1.2); }
        100% { opacity: 1; transform: scale(1); }
      }
      
      .acf-recording-actions {
        display: flex;
        gap: 8px;
      }
      
      .acf-recording-btn {
        background: rgba(255,255,255,0.2);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        padding: 6px 12px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.2s ease;
      }
      
      .acf-recording-btn:hover {
        background: rgba(255,255,255,0.3);
        transform: translateY(-1px);
      }
      
      .acf-action-item {
        background: rgba(255,255,255,0.1);
        padding: 8px 12px;
        border-radius: 6px;
        margin-bottom: 6px;
        font-size: 12px;
        border-left: 3px solid #4CAF50;
      }
      
      .acf-action-meta {
        opacity: 0.8;
        font-size: 11px;
        margin-top: 2px;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Start recording with visual popup
   */
  startRecording() {
    if (this.isRecording) return;

    this.isRecording = true;
    this.recordedActions = [];
    this.createRecordingPopup();
    this.attachEventListeners();
    
    console.log('🎬 Enhanced Recording Started');
    this.updatePopupStatus('Recording... Click elements to capture actions');
  }

  /**
   * Stop recording
   */
  stopRecording() {
    if (!this.isRecording) return;

    this.isRecording = false;
    this.removeEventListeners();
    this.removeHoverEffects();
    
    console.log('⏹️ Recording Stopped. Actions captured:', this.recordedActions);
    this.updatePopupStatus(`Captured ${this.recordedActions.length} actions`);
    
    return this.recordedActions;
  }

  /**
   * Create visual recording popup - ACF pattern
   */
  createRecordingPopup() {
    this.popupElement = document.createElement('div');
    this.popupElement.className = 'acf-recording-popup';
    this.popupElement.innerHTML = `
      <div class="acf-recording-header">
        <h3 class="acf-recording-title">🎯 Recording Actions</h3>
        <button class="acf-recording-close">×</button>
      </div>
      <div class="acf-recording-status">
        <div class="acf-recording-indicator"></div>
        <span class="acf-status-text">Ready to record...</span>
      </div>
      <div class="acf-recording-actions">
        <button class="acf-recording-btn" data-action="stop">Stop</button>
        <button class="acf-recording-btn" data-action="clear">Clear</button>
        <button class="acf-recording-btn" data-action="export">Export</button>
      </div>
      <div class="acf-actions-list"></div>
    `;

    // Attach popup listeners
    this.popupElement.querySelector('.acf-recording-close').addEventListener('click', () => {
      this.stopRecording();
      this.removePopup();
    });

    this.popupElement.querySelector('[data-action="stop"]').addEventListener('click', () => {
      this.stopRecording();
    });

    this.popupElement.querySelector('[data-action="clear"]').addEventListener('click', () => {
      this.clearActions();
    });

    this.popupElement.querySelector('[data-action="export"]').addEventListener('click', () => {
      this.exportActions();
    });

    document.body.appendChild(this.popupElement);
  }

  /**
   * Update popup status
   */
  updatePopupStatus(message) {
    if (this.popupElement) {
      const statusText = this.popupElement.querySelector('.acf-status-text');
      if (statusText) {
        statusText.textContent = message;
      }
    }
  }

  /**
   * Add action to visual list
   */
  addActionToPopup(action) {
    if (!this.popupElement) return;

    const actionsList = this.popupElement.querySelector('.acf-actions-list');
    const actionItem = document.createElement('div');
    actionItem.className = 'acf-action-item';
    actionItem.innerHTML = `
      <div>${action.name || action.elementType || 'Unknown'}</div>
      <div class="acf-action-meta">${action.elementFinder || 'No selector'}</div>
    `;
    
    actionsList.appendChild(actionItem);
    actionsList.scrollTop = actionsList.scrollHeight;
  }

  /**
   * Attach event listeners for recording
   */
  attachEventListeners() {
    // Mouse events for hover effects
    this.listeners.set('mouseover', this.handleMouseOver.bind(this));
    this.listeners.set('mouseout', this.handleMouseOut.bind(this));
    this.listeners.set('click', this.handleClick.bind(this));
    this.listeners.set('input', this.handleInput.bind(this));
    this.listeners.set('change', this.handleChange.bind(this));

    this.listeners.forEach((handler, event) => {
      document.addEventListener(event, handler, true);
    });
  }

  /**
   * Remove event listeners
   */
  removeEventListeners() {
    this.listeners.forEach((handler, event) => {
      document.removeEventListener(event, handler, true);
    });
    this.listeners.clear();
  }

  /**
   * Handle mouse over for hover effects - ACF pattern
   */
  handleMouseOver(event) {
    if (!this.isRecording) return;
    
    const element = event.target;
    if (this.isInteractableElement(element) && !this.isRecordingUI(element)) {
      this.addHoverEffect(element);
      this.hoverElement = element;
    }
  }

  /**
   * Handle mouse out
   */
  handleMouseOut(event) {
    if (!this.isRecording) return;
    
    const element = event.target;
    if (element === this.hoverElement) {
      this.removeHoverEffect(element);
      this.hoverElement = null;
    }
  }

  /**
   * Handle click events - ACF pattern
   */
  handleClick(event) {
    if (!this.isRecording || this.isRecordingUI(event.target)) return;

    event.preventDefault();
    event.stopPropagation();

    const element = event.target;
    const action = this.captureElementAction(element, 'click');
    
    if (action) {
      this.recordedActions.push(action);
      this.addActionToPopup(action);
      this.updatePopupStatus(`Captured ${this.recordedActions.length} actions`);
      console.log('📝 Action recorded:', action);
    }
  }

  /**
   * Handle input events
   */
  handleInput(event) {
    if (!this.isRecording || this.isRecordingUI(event.target)) return;

    const element = event.target;
    const action = this.captureElementAction(element, 'input');
    
    if (action && action.value) {
      // Debounce input recording
      clearTimeout(this.inputTimeout);
      this.inputTimeout = setTimeout(() => {
        this.recordedActions.push(action);
        this.addActionToPopup(action);
        this.updatePopupStatus(`Captured ${this.recordedActions.length} actions`);
      }, 500);
    }
  }

  /**
   * Handle change events for selects
   */
  handleChange(event) {
    if (!this.isRecording || this.isRecordingUI(event.target)) return;

    const element = event.target;
    if (element.tagName === 'SELECT') {
      const action = this.captureElementAction(element, 'change');
      
      if (action) {
        this.recordedActions.push(action);
        this.addActionToPopup(action);
        this.updatePopupStatus(`Captured ${this.recordedActions.length} actions`);
      }
    }
  }

  /**
   * Capture element action - ACF pattern enhanced
   */
  captureElementAction(element, actionType) {
    try {
      const selectors = this.pathGenerator.generateSelectors(element);
      const action = {
        id: this.generateUUID(),
        name: selectors.name,
        elementFinder: selectors.xpath,
        elementType: element.type || element.tagName.toLowerCase(),
        actionType: actionType,
        timestamp: Date.now()
      };

      // Add element-specific data
      if (element.tagName === 'INPUT') {
        if (['radio', 'checkbox'].includes(element.type)) {
          action.checked = element.checked;
        } else {
          action.value = element.value;
        }
        action.elementValue = element.value;
      } else if (element.tagName === 'SELECT') {
        const option = element.querySelector('option:checked');
        if (option) {
          action.value = option.textContent;
          action.elementValue = option.textContent;
        }
      } else if (element.tagName === 'TEXTAREA') {
        action.value = element.value;
      } else if (element.tagName === 'BUTTON' || element.type === 'submit') {
        action.elementValue = element.textContent || element.value;
      }

      return action;
    } catch (error) {
      console.error('Failed to capture action:', error);
      return null;
    }
  }

  /**
   * Add hover effect
   */
  addHoverEffect(element) {
    this.removeHoverEffects(); // Remove from other elements
    element.classList.add('acf-hover-highlight');
  }

  /**
   * Remove hover effect
   */
  removeHoverEffect(element) {
    element.classList.remove('acf-hover-highlight');
  }

  /**
   * Remove all hover effects
   */
  removeHoverEffects() {
    document.querySelectorAll('.acf-hover-highlight').forEach(el => {
      el.classList.remove('acf-hover-highlight');
    });
  }

  /**
   * Check if element is interactable
   */
  isInteractableElement(element) {
    const interactableTags = ['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'A'];
    return interactableTags.includes(element.tagName) || 
           element.isContentEditable || 
           element.hasAttribute('onclick');
  }

  /**
   * Check if element is part of recording UI
   */
  isRecordingUI(element) {
    return element.closest('.acf-recording-popup') !== null;
  }

  /**
   * Clear recorded actions
   */
  clearActions() {
    this.recordedActions = [];
    if (this.popupElement) {
      const actionsList = this.popupElement.querySelector('.acf-actions-list');
      actionsList.innerHTML = '';
    }
    this.updatePopupStatus('Actions cleared');
  }

  /**
   * Export actions as JSON
   */
  exportActions() {
    const exportData = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      actions: this.recordedActions,
      metadata: {
        userAgent: navigator.userAgent,
        recordingDuration: Date.now() - (this.recordedActions[0]?.timestamp || Date.now())
      }
    };

    // Create download
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `form-actions-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.updatePopupStatus('Actions exported successfully!');
  }

  /**
   * Remove popup
   */
  removePopup() {
    if (this.popupElement) {
      this.popupElement.remove();
      this.popupElement = null;
    }
  }

  /**
   * Generate UUID - ACF pattern
   */
  generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /**
   * Cleanup on destroy
   */
  destroy() {
    this.stopRecording();
    this.removePopup();
    this.removeHoverEffects();
    
    // Remove styles
    const styles = document.getElementById('acf-recording-styles');
    if (styles) {
      styles.remove();
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = EnhancedRecordingWizard;
} else {
  window.EnhancedRecordingWizard = EnhancedRecordingWizard;
}