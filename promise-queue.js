/**
 * Promise Queue - Executes async operations sequentially without busy-wait polling
 * Fixes ERR-002: Replaces busy-wait lock with proper Promise-based queue
 * 
 * @class PromiseQueue
 * @description Ensures operations execute one at a time in FIFO order with zero CPU usage when idle
 */
class PromiseQueue {
  constructor(name = 'default') {
    this.name = name;
    this.queue = [];
    this.processing = false;
    
    // Statistics tracking
    this.stats = {
      processed: 0,
      failed: 0,
      totalDuration: 0,
      lastOperation: null
    };
    
    console.log(`✅ PromiseQueue initialized: ${name}`);
  }

  /**
   * Add operation to queue and execute sequentially
   * @param {Function} operation - Async function to execute
   * @param {Object} context - Optional context for debugging
   * @returns {Promise} Promise that resolves with operation result
   */
  enqueue(operation, context = {}) {
    return new Promise((resolve, reject) => {
      // Validate operation is a function
      if (typeof operation !== 'function') {
        const error = new Error('Operation must be a function');
        console.error(`❌ Invalid operation enqueued: ${context.operation || 'unknown'}`, error);
        reject(error);
        return;
      }

      this.queue.push({
        operation,
        resolve,
        reject,
        context,
        enqueueTime: Date.now()
      });

      console.log(`📥 Enqueued operation: ${context.operation || 'unknown'} (queue length: ${this.queue.length})`);

      // Start processing if not already running
      if (!this.processing) {
        this.processQueue();
      }
    });
  }

  /**
   * Process queue sequentially without polling
   */
  async processQueue() {
    if (this.processing) {
      return; // Already processing
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const item = this.queue.shift();
      const startTime = Date.now();
      const waitTime = startTime - item.enqueueTime;

      console.log(`⚙️ Processing: ${item.context.operation || 'unknown'} (waited ${waitTime}ms)`);

      try {
        // PERFORMANCE FIX: Add timeout to prevent stuck operations
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Operation timeout after 30 seconds')), 30000);
        });

        // Execute operation with timeout
        const result = await Promise.race([
          item.operation(),
          timeoutPromise
        ]);
        
        // Calculate duration
        const duration = Date.now() - startTime;
        
        // Update statistics
        this.stats.processed++;
        this.stats.totalDuration += duration;
        this.stats.lastOperation = {
          context: item.context,
          duration,
          success: true,
          timestamp: Date.now()
        };

        console.log(`✅ Completed: ${item.context.operation || 'unknown'} (${duration}ms)`);

        // Resolve the promise
        item.resolve(result);
      } catch (error) {
        // Calculate duration even on error
        const duration = Date.now() - startTime;
        
        // Update failure statistics
        this.stats.failed++;
        this.stats.lastOperation = {
          context: item.context,
          duration,
          success: false,
          error: error.message,
          timestamp: Date.now()
        };

        console.error(`❌ Failed: ${item.context.operation || 'unknown'} (${duration}ms)`, error);

        // Reject the promise
        item.reject(error);
      }
    }

    this.processing = false;
    console.log(`✅ Queue empty: ${this.name}`);
  }

  /**
   * Get queue statistics
   * @returns {Object} Queue statistics
   */
  getStats() {
    return {
      queueLength: this.queue.length,
      processing: this.processing,
      processed: this.stats.processed,
      failed: this.stats.failed,
      avgDuration: this.stats.processed > 0 
        ? this.stats.totalDuration / this.stats.processed 
        : 0,
      lastOperation: this.stats.lastOperation
    };
  }

  /**
   * Clear all pending operations
   */
  clear() {
    const clearedCount = this.queue.length;
    
    // Reject all pending operations
    this.queue.forEach(item => {
      item.reject(new Error('Queue cleared'));
    });
    
    this.queue = [];
    console.log(`🧹 Cleared ${clearedCount} pending operations from queue: ${this.name}`);
  }

  /**
   * Get queue length
   * @returns {number} Number of pending operations
   */
  get length() {
    return this.queue.length;
  }
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
  window.PromiseQueue = PromiseQueue;
}
