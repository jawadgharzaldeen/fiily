/**
 * Memory Monitor - Track and report memory usage
 * Helps detect memory leaks in the extension
 *
 * @class MemoryMonitor
 * @description Monitors JS heap size and detects potential memory leaks
 */
class MemoryMonitor {
  constructor() {
    this.snapshots = [];
    this.maxSnapshots = 100;
    this.warningThreshold = 50 * 1024 * 1024; // 50 MB
    this.monitoringInterval = null;
    console.log('✅ MemoryMonitor initialized');
  }

  /**
   * Take memory snapshot
   * @returns {Object} Memory snapshot or null if not available
   */
  takeSnapshot() {
    if (!performance.memory) {
      console.warn('⚠️ performance.memory not available (Chrome only)');
      return null;
    }

    const snapshot = {
      timestamp: Date.now(),
      usedJSHeapSize: performance.memory.usedJSHeapSize,
      totalJSHeapSize: performance.memory.totalJSHeapSize,
      jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
    };

    this.snapshots.push(snapshot);

    // Keep only recent snapshots
    if (this.snapshots.length > this.maxSnapshots) {
      this.snapshots.shift();
    }

    // Check for memory leak (increasing trend)
    this.detectLeak();

    return snapshot;
  }

  /**
   * Detect potential memory leaks
   */
  detectLeak() {
    if (this.snapshots.length < 10) {
      return;
    }

    const recent = this.snapshots.slice(-10);
    const first = recent[0].usedJSHeapSize;
    const last = recent[recent.length - 1].usedJSHeapSize;
    const increase = last - first;
    const percentIncrease = (increase / first) * 100;

    if (percentIncrease > 20) {
      console.warn(
        `⚠️ Potential memory leak detected: ${percentIncrease.toFixed(1)}% increase over last 10 snapshots`
      );
      console.warn(`Memory: ${this.formatBytes(first)} → ${this.formatBytes(last)}`);
    }

    if (last > this.warningThreshold) {
      console.warn(`⚠️ High memory usage: ${this.formatBytes(last)}`);
    }
  }

  /**
   * Get memory statistics
   * @returns {Object|null} Memory statistics or null if not available
   */
  getStats() {
    if (this.snapshots.length === 0) {
      return null;
    }

    const latest = this.snapshots[this.snapshots.length - 1];
    const first = this.snapshots[0];

    return {
      current: this.formatBytes(latest.usedJSHeapSize),
      currentBytes: latest.usedJSHeapSize,
      limit: this.formatBytes(latest.jsHeapSizeLimit),
      limitBytes: latest.jsHeapSizeLimit,
      percentUsed: ((latest.usedJSHeapSize / latest.jsHeapSizeLimit) * 100).toFixed(1) + '%',
      trend: latest.usedJSHeapSize > first.usedJSHeapSize ? '📈 Increasing' : '📉 Decreasing',
      snapshotCount: this.snapshots.length
    };
  }

  /**
   * Format bytes to human-readable string
   * @param {number} bytes - Bytes to format
   * @returns {string} Formatted string
   */
  formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /**
   * Start automatic monitoring
   * @param {number} intervalMs - Monitoring interval in milliseconds
   */
  startMonitoring(intervalMs = 5000) {
    if (this.monitoringInterval) {
      console.warn('⚠️ Monitoring already started');
      return;
    }

    this.monitoringInterval = setInterval(() => {
      this.takeSnapshot();
    }, intervalMs);

    console.log(`✅ Memory monitoring started (${intervalMs}ms interval)`);
  }

  /**
   * Stop monitoring
   */
  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
      console.log('🛑 Memory monitoring stopped');
    }
  }

  /**
   * Clear all snapshots
   */
  clearSnapshots() {
    this.snapshots = [];
    console.log('🧹 Memory snapshots cleared');
  }
}

// Create global instance
const memoryMonitor = new MemoryMonitor();

// Export
if (typeof window !== 'undefined') {
  window.memoryMonitor = memoryMonitor;
}
