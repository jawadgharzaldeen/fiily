// Domain Whitelist Manager - ISSUE #6 FIX
document.addEventListener('DOMContentLoaded', function () {
  const domainInput = document.getElementById('domainInput');
  const addDomainBtn = document.getElementById('addDomainBtn');
  const whitelistContainer = document.getElementById('whitelistContainer');
  const statusDiv = document.getElementById('status');

  /**
   * Show status message
   */
  function showStatus(message, type = 'success') {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.style.display = 'block';

    setTimeout(() => {
      statusDiv.style.display = 'none';
    }, 3000);
  }

  /**
   * Validate domain format
   */
  function isValidDomain(domain) {
    // Basic domain validation
    const pattern = /^(\*\.)?[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/;
    return pattern.test(domain);
  }

  /**
   * Load and display whitelist
   */
  async function loadWhitelist() {
    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: 'getDomainWhitelist' }, resolve);
      });

      if (response && response.success) {
        displayWhitelist(response.whitelist);
      } else {
        console.error('Failed to load whitelist:', response?.error);
        showStatus('Failed to load whitelist', 'error');
      }
    } catch (error) {
      console.error('Error loading whitelist:', error);
      showStatus('Error loading whitelist', 'error');
    }
  }

  /**
   * Display whitelist in UI
   */
  function displayWhitelist(whitelist) {
    if (!whitelist || whitelist.length === 0) {
      whitelistContainer.innerHTML = `
        <div class="empty-state">
          <p>No whitelisted domains yet.</p>
          <p>Add domains above to enable automatic activation.</p>
        </div>
      `;
      return;
    }

    whitelistContainer.innerHTML = whitelist
      .map(
        (domain) => `
      <div class="whitelist-item">
        <code>${escapeHtml(domain)}</code>
        <button class="danger" data-domain="${escapeHtml(domain)}">Remove</button>
      </div>
    `
      )
      .join('');

    // Attach remove handlers
    document.querySelectorAll('.whitelist-item button').forEach((btn) => {
      btn.addEventListener('click', function () {
        removeDomain(this.dataset.domain);
      });
    });
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Add domain to whitelist
   */
  async function addDomain() {
    const domain = domainInput.value.trim().toLowerCase();

    if (!domain) {
      showStatus('Please enter a domain', 'error');
      return;
    }

    if (!isValidDomain(domain)) {
      showStatus('Invalid domain format', 'error');
      return;
    }

    try {
      // ISSUE #8 FIX: Add HMAC signature for sensitive operation
      const data = { domain };
      const timestamp = Date.now();
      const message = {
        action: 'addDomain',
        domain: domain,
        data: data,
        timestamp: timestamp
      };

      // Add HMAC signature if validator available
      if (typeof messageValidator !== 'undefined') {
        const signature = await messageValidator.generateHMAC('addDomain', data, timestamp);
        message.signature = signature;
        console.log('🔐 Added HMAC signature for addDomain');
      }

      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage(message, resolve);
      });

      if (response && response.success) {
        showStatus(`✓ Added ${domain} to whitelist`, 'success');
        domainInput.value = '';
        displayWhitelist(response.whitelist);
      } else {
        showStatus('Failed to add domain: ' + (response?.error || 'Unknown error'), 'error');
      }
    } catch (error) {
      console.error('Error adding domain:', error);
      showStatus('Error adding domain', 'error');
    }
  }

  /**
   * Remove domain from whitelist
   */
  async function removeDomain(domain) {
    if (!confirm(`Remove ${domain} from whitelist?`)) {
      return;
    }

    try {
      // ISSUE #8 FIX: Add HMAC signature for sensitive operation
      const data = { domain };
      const timestamp = Date.now();
      const message = {
        action: 'removeDomain',
        domain: domain,
        data: data,
        timestamp: timestamp
      };

      // Add HMAC signature if validator available
      if (typeof messageValidator !== 'undefined') {
        const signature = await messageValidator.generateHMAC('removeDomain', data, timestamp);
        message.signature = signature;
        console.log('🔐 Added HMAC signature for removeDomain');
      }

      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage(message, resolve);
      });

      if (response && response.success) {
        showStatus(`✓ Removed ${domain} from whitelist`, 'success');
        displayWhitelist(response.whitelist);
      } else {
        showStatus('Failed to remove domain: ' + (response?.error || 'Unknown error'), 'error');
      }
    } catch (error) {
      console.error('Error removing domain:', error);
      showStatus('Error removing domain', 'error');
    }
  }

  // Event listeners
  addDomainBtn.addEventListener('click', addDomain);

  domainInput.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
      addDomain();
    }
  });

  // Load whitelist on page load
  loadWhitelist();
});
