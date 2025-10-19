// Options page script
document.addEventListener('DOMContentLoaded', function() {
  const statusDiv = document.getElementById('status');
  
  // Form elements
  const elements = {
    // Free Ads Form
    freeAdsEnabled: document.getElementById('freeAdsEnabled'),
    adTitle: document.getElementById('adTitle'),
    adDescription: document.getElementById('adDescription'),
    linkURL: document.getElementById('linkURL'),
    targetCity: document.getElementById('targetCity'),
    ownerName: document.getElementById('ownerName'),
    contactPhone: document.getElementById('contactPhone'),
    contactEmail: document.getElementById('contactEmail'),
    adPasscode: document.getElementById('adPasscode'),
    
    // Member Contact
    memberContactEnabled: document.getElementById('memberContactEnabled'),
    firstName: document.getElementById('firstName'),
    lastName: document.getElementById('lastName'),
    email: document.getElementById('email'),
    phoneNumber: document.getElementById('phoneNumber'),
    company: document.getElementById('company'),
    position: document.getElementById('position'),
    address1: document.getElementById('address1'),
    city: document.getElementById('city'),
    zipCode: document.getElementById('zipCode'),
    website: document.getElementById('website'),
    facebook: document.getElementById('facebook')
  };

  // Show status message
  function showStatus(message, type = 'success') {
    statusDiv.textContent = message;
    statusDiv.className = type;
    statusDiv.style.display = 'block';
  }

  // Load settings from storage
  function loadSettings() {
    chrome.storage.sync.get(['formConfig'], function(result) {
      const config = result.formConfig || (typeof FORM_CONFIG !== 'undefined' ? FORM_CONFIG : {});
      
      // Free Ads Form
      if (config.freeAdsForm) {
        elements.freeAdsEnabled.checked = config.freeAdsForm.enabled !== false;
        const fields = config.freeAdsForm.fields || {};
        elements.adTitle.value = fields.adTitle || '';
        elements.adDescription.value = fields.adDescription || '';
        elements.linkURL.value = fields.linkURL || '';
        elements.targetCity.value = fields.targetCity || '';
        elements.ownerName.value = fields.ownerName || '';
        elements.contactPhone.value = fields.contactPhone || '';
        elements.contactEmail.value = fields.contactEmail || '';
        elements.adPasscode.value = fields.adPasscode || '';
      }
      
      // Member Contact Form
      if (config.memberContactForm) {
        elements.memberContactEnabled.checked = config.memberContactForm.enabled !== false;
        const fields = config.memberContactForm.fields || {};
        elements.firstName.value = fields.first_name || '';
        elements.lastName.value = fields.last_name || '';
        elements.email.value = fields.email || '';
        elements.phoneNumber.value = fields.phone_number || '';
        elements.company.value = fields.company || '';
        elements.position.value = fields.position || '';
        elements.address1.value = fields.address1 || '';
        elements.city.value = fields.city || '';
        elements.zipCode.value = fields.zip_code || '';
        elements.website.value = fields.website || '';
        elements.facebook.value = fields.facebook || '';
      }
      
      console.log('Settings loaded');
    });
  }

  // Save settings to storage
  function saveSettings() {
    const config = {
      freeAdsForm: {
        enabled: elements.freeAdsEnabled.checked,
        fields: {
          adTitle: elements.adTitle.value,
          adDescription: elements.adDescription.value,
          linkURL: elements.linkURL.value,
          category: "Services",
          targetCity: elements.targetCity.value,
          targetState: "OR",
          ownerName: elements.ownerName.value,
          contactPhone: elements.contactPhone.value,
          contactEmail: elements.contactEmail.value,
          adPasscode: elements.adPasscode.value,
          validationCode: ""
        }
      },
      memberContactForm: {
        enabled: elements.memberContactEnabled.checked,
        fields: {
          listing_type: "Company",
          profession_id: "7",
          first_name: elements.firstName.value,
          last_name: elements.lastName.value,
          email: elements.email.value,
          phone_number: elements.phoneNumber.value,
          company: elements.company.value,
          position: elements.position.value,
          search_description: "Professional service provider",
          address1: elements.address1.value,
          address2: "",
          city: elements.city.value,
          state_ln: "Oregon",
          country_ln: "United States",
          zip_code: elements.zipCode.value,
          website: elements.website.value,
          booking_link: "",
          blog: "",
          facebook: elements.facebook.value,
          twitter: "",
          linkedin: "",
          youtube: "",
          instagram: "",
          pinterest: "",
          tiktok: "",
          snapchat: "",
          whatsapp: ""
        }
      },
      itemListingForm: {
        enabled: true,
        fields: {
          catId: "1",
          "title[en_US]": "Quality Product for Sale",
          "description[en_US]": "High quality product in excellent condition.",
          country: "US",
          regionId: "OR",
          city: elements.city.value,
          cityArea: "Northeast",
          address: elements.address1.value
        }
      }
    };

    chrome.storage.sync.set({ formConfig: config }, function() {
      showStatus('✓ Settings saved successfully!', 'success');
      console.log('Settings saved:', config);
    });
  }

  // Reset to default settings
  function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
      const defaultConfig = typeof FORM_CONFIG !== 'undefined' ? FORM_CONFIG : {};
      chrome.storage.sync.set({ formConfig: defaultConfig }, function() {
        loadSettings();
        showStatus('✓ Settings reset to default values', 'success');
      });
    }
  }

  // Export configuration
  function exportConfig() {
    chrome.storage.sync.get(['formConfig'], function(result) {
      const config = result.formConfig || {};
      const dataStr = JSON.stringify(config, null, 2);
      const dataBlob = new Blob([dataStr], {type: 'application/json'});
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = 'form-automation-config.json';
      link.click();
      
      showStatus('✓ Configuration exported!', 'success');
    });
  }

  // Import configuration
  function importConfig() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    
    input.onchange = function(event) {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
          try {
            const config = JSON.parse(e.target.result);
            chrome.storage.sync.set({ formConfig: config }, function() {
              loadSettings();
              showStatus('✓ Configuration imported successfully!', 'success');
            });
          } catch (error) {
            showStatus('✗ Error importing configuration: ' + error.message, 'error');
          }
        };
        reader.readAsText(file);
      }
    };
    
    input.click();
  }

  // Event listeners
  document.getElementById('saveBtn').addEventListener('click', saveSettings);
  document.getElementById('resetBtn').addEventListener('click', resetSettings);
  document.getElementById('exportBtn').addEventListener('click', exportConfig);
  document.getElementById('importBtn').addEventListener('click', importConfig);

  // Load settings on page load
  loadSettings();
});
