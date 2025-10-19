// Health Status Monitor - ISSUE #7 FIX
document.addEventListener('DOMContentLoaded', function () {
  const refreshBtn = document.getElementById('refreshBtn');
  const healthCheckBtn = document.getElementById('healthCheckBtn');
  const autoRefreshCheckbox = document.getElementById('autoRefresh');
  const refreshIndicator = document.getElementById('refreshIndicator');

  let autoRefreshInterval = null;

  /**
   * Format timestamp for display
   */
  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    return date.toLocaleTimeString();
  }

  /**
   * Load and display health status
   */
  async function loadHealthStatus() {
    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: 'getHealthStatus' }, resolve);
      });

      if (response && response.success) {
        displayHealthStatus(response.health);
      } else {
        console.error('Failed to load health status:', response?.error);
        showError('Failed to load health status');
      }
    } catch (error) {
      console.error('Error loading health status:', error);
      showError('Error loading health status');
    }
  }

  /**
   * Display health status in UI
   */
  function displayHealthStatus(health) {
    // Status
    const statusEl = document.getElementById('healthyStatus');
    statusEl.textContent = health.isHealthy ? '✅ Healthy' : '❌ Unhealthy';
    statusEl.className = 'stat-value ' + (health.isHealthy ? 'healthy' : 'unhealthy');

    // Uptime
    document.getElementById('uptime').textContent = health.uptimeFormatted || '--';

    // Success rate
    document.getElementById('successRate').textContent = health.successRate || '--';

    // Total pings
    document.getElementById('totalPings').textContent = health.totalPings || 0;

    // Total failures
    const failuresEl = document.getElementById('totalFailures');
    failuresEl.textContent = health.totalFailures || 0;
    if (health.totalFailures > 0) {
      failuresEl.style.color = '#f44336';
    }

    // Consecutive failures
    const consecutiveEl = document.getElementById('consecutiveFailures');
    consecutiveEl.textContent = health.consecutiveFailures || 0;
    if (health.consecutiveFailures > 0) {
      consecutiveEl.style.color = '#ff9800';
    } else {
      consecutiveEl.style.color = '#4CAF50';
    }

    // Restarts
    const restartsEl = document.getElementById('restarts');
    restartsEl.textContent = health.restarts || 0;
    if (health.restarts > 0) {
      restartsEl.style.color = '#ff9800';
    }

    // Last ping
    const lastPingEl = document.getElementById('lastPing');
    if (health.lastPing) {
      const lastPingTime = new Date(health.lastPing);
      const now = new Date();
      const secondsAgo = Math.floor((now - lastPingTime) / 1000);
      lastPingEl.textContent = secondsAgo < 60 ? `${secondsAgo}s ago` : `${Math.floor(secondsAgo / 60)}m ago`;
    } else {
      lastPingEl.textContent = '--';
    }

    // Update log
    updateLog(health);
  }

  /**
   * Update log display
   */
  function updateLog(health) {
    const logContainer = document.getElementById('logContainer');

    const logEntries = [
      `Status: ${health.isHealthy ? 'Healthy ✅' : 'Unhealthy ❌'}`,
      `Uptime: ${health.uptimeFormatted}`,
      `Total Pings: ${health.totalPings}`,
      `Total Failures: ${health.totalFailures}`,
      `Success Rate: ${health.successRate}`,
      `Consecutive Failures: ${health.consecutiveFailures}`,
      `Restarts: ${health.restarts}`,
      `Last Check: ${health.lastPing ? new Date(health.lastPing).toLocaleString() : 'N/A'}`,
      `Started: ${new Date(health.startTime).toLocaleString()}`
    ];

    logContainer.innerHTML = logEntries
      .map(
        (entry) => `
      <div class="log-entry">
        <span class="timestamp">${formatTimestamp(new Date().toISOString())}</span>
        ${entry}
      </div>
    `
      )
      .join('');
  }

  /**
   * Show error message
   */
  function showError(message) {
    const logContainer = document.getElementById('logContainer');
    logContainer.innerHTML = `<div style="color: #f44336;">Error: ${message}</div>`;
  }

  /**
   * Perform manual health check
   */
  async function performHealthCheck() {
    healthCheckBtn.disabled = true;
    healthCheckBtn.textContent = '⏳ Running check...';

    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: 'performHealthCheck' }, resolve);
      });

      if (response && response.success !== undefined) {
        if (response.success) {
          console.log('✅ Health check passed');
        } else {
          console.log('❌ Health check failed');
        }

        displayHealthStatus(response.health);
      } else {
        showError('Health check failed: ' + (response?.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error performing health check:', error);
      showError('Error performing health check');
    } finally {
      healthCheckBtn.disabled = false;
      healthCheckBtn.textContent = '💉 Run Health Check';
    }
  }

  /**
   * Start auto-refresh
   */
  function startAutoRefresh() {
    if (autoRefreshInterval) {
      clearInterval(autoRefreshInterval);
    }

    autoRefreshInterval = setInterval(() => {
      refreshIndicator.innerHTML = '<span class="loading"></span>';
      loadHealthStatus().then(() => {
        refreshIndicator.textContent = '✓';
        setTimeout(() => {
          refreshIndicator.textContent = '';
        }, 500);
      });
    }, 5000);

    console.log('Auto-refresh started (5s interval)');
  }

  /**
   * Stop auto-refresh
   */
  function stopAutoRefresh() {
    if (autoRefreshInterval) {
      clearInterval(autoRefreshInterval);
      autoRefreshInterval = null;
      refreshIndicator.textContent = '';
      console.log('Auto-refresh stopped');
    }
  }

  // Event listeners
  refreshBtn.addEventListener('click', () => {
    refreshBtn.disabled = true;
    refreshBtn.textContent = '⏳ Refreshing...';
    loadHealthStatus().then(() => {
      refreshBtn.disabled = false;
      refreshBtn.textContent = '🔄 Refresh Status';
    });
  });

  healthCheckBtn.addEventListener('click', performHealthCheck);

  autoRefreshCheckbox.addEventListener('change', function () {
    if (this.checked) {
      startAutoRefresh();
    } else {
      stopAutoRefresh();
    }
  });

  // Initial load
  loadHealthStatus();

  // Start auto-refresh if enabled
  if (autoRefreshCheckbox.checked) {
    startAutoRefresh();
  }

  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    stopAutoRefresh();
  });
});
