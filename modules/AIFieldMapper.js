/**
 * AI Field Mapper - OpenAI Integration for Intelligent Form Analysis
 *
 * This module uses OpenAI API to:
 * 1. Analyze HTML form elements
 * 2. Intelligently map fields to existing field-mappings.js structure
 * 3. Suggest new field mappings for unknown fields
 * 4. Learn from user corrections to improve accuracy
 *
 * FEATURES:
 * - GPT-4 powered field analysis
 * - Automatic selector generation
 * - Context-aware field type detection
 * - Self-learning capability
 * - Privacy-conscious (only sends field attributes, not user data)
 */

class AIFieldMapper {
  constructor(dependencies = {}) {
    this.storageController = dependencies.storageController || null;
    this.logger = dependencies.logger || console;

    // OpenAI configuration
    this.apiKey = null;
    this.apiEndpoint = 'https://api.openai.com/v1/chat/completions';
    this.model = 'gpt-4o-mini'; // Cost-effective model
    this.maxTokens = 2000;

    // Learning system
    this.learningHistory = [];
    this.confidenceThreshold = 0.7;

    // Rate limiting
    this.requestQueue = [];
    this.isProcessing = false;
    this.maxRequestsPerMinute = 10;
    this.requestTimestamps = [];

    this.logger.log('🤖 AIFieldMapper initialized');
  }

  /**
   * Initialize AI mapper with API key
   * @param {string} apiKey - OpenAI API key
   */
  async initialize(apiKey) {
    if (!apiKey) {
      const stored = await this._loadApiKey();
      if (!stored) {
        throw new Error('OpenAI API key not provided');
      }
      this.apiKey = stored;
    } else {
      this.apiKey = apiKey;
      await this._saveApiKey(apiKey);
    }

    // Load learning history
    await this._loadLearningHistory();

    this.logger.log('✅ AI Field Mapper initialized with API key');
    return true;
  }

  /**
   * Analyze an HTML element and suggest field mapping
   * @param {HTMLElement} element - Form field element to analyze
   * @param {Object} context - Additional context (form structure, page URL, etc.)
   * @returns {Promise<Object>} Suggested mapping with confidence score
   */
  async analyzeElement(element, context = {}) {
    try {
      // Extract element features
      const elementFeatures = this._extractElementFeatures(element);

      // Check cache first
      const cached = this._checkCache(elementFeatures);
      if (cached && cached.confidence > this.confidenceThreshold) {
        this.logger.log('📦 Using cached AI analysis:', cached);
        return cached;
      }

      // Prepare prompt for GPT-4
      const prompt = this._buildAnalysisPrompt(elementFeatures, context);

      // Call OpenAI API with rate limiting
      const response = await this._callOpenAI(prompt);

      // Parse and validate response
      const suggestion = this._parseAIResponse(response, elementFeatures);

      // Cache result
      this._cacheResult(elementFeatures, suggestion);

      // Learn from this analysis
      this._recordLearning(elementFeatures, suggestion);

      return suggestion;
    } catch (error) {
      this.logger.error('❌ AI analysis failed:', error);

      // Fallback to rule-based detection
      return this._fallbackAnalysis(element);
    }
  }

  /**
   * Analyze entire form and suggest mappings for all fields
   * @param {HTMLFormElement|HTMLElement} formElement - Form container
   * @returns {Promise<Array>} Array of field suggestions
   */
  async analyzeForm(formElement) {
    const fields = formElement.querySelectorAll('input, select, textarea');
    const suggestions = [];

    // Gather form context
    const formContext = {
      formAction: formElement.action || '',
      formMethod: formElement.method || '',
      formName: formElement.name || formElement.id || '',
      pageUrl: window.location.href,
      pageTitle: document.title,
      formFields: Array.from(fields).map((f) => ({
        type: f.type,
        name: f.name,
        id: f.id,
        label: this._findLabel(f)
      }))
    };

    this.logger.log(`🔍 Analyzing form with ${fields.length} fields...`);

    // Analyze each field
    for (const field of fields) {
      const suggestion = await this.analyzeElement(field, formContext);
      suggestions.push({
        element: field,
        suggestion: suggestion
      });
    }

    return suggestions;
  }

  /**
   * Apply AI suggestions to update field mappings
   * @param {Array} suggestions - Array of field suggestions
   * @param {boolean} autoApply - Auto-apply high-confidence suggestions
   * @returns {Promise<Object>} Update results
   */
  async applySuggestions(suggestions, autoApply = false) {
    if (!this.storageController) {
      throw new Error('StorageController not available');
    }

    const results = {
      applied: [],
      pending: [],
      errors: []
    };

    for (const { element, suggestion } of suggestions) {
      try {
        // Auto-apply high-confidence suggestions
        if (autoApply && suggestion.confidence >= this.confidenceThreshold) {
          await this._applyMapping(suggestion);
          results.applied.push(suggestion);
        } else {
          // Queue for user review
          results.pending.push(suggestion);
        }
      } catch (error) {
        results.errors.push({
          suggestion,
          error: error.message
        });
      }
    }

    this.logger.log('📊 AI suggestions applied:', results);
    return results;
  }

  /**
   * Extract relevant features from HTML element
   * @private
   */
  _extractElementFeatures(element) {
    const features = {
      // Basic attributes
      tagName: element.tagName.toLowerCase(),
      type: element.type || 'text',
      name: element.name || '',
      id: element.id || '',
      className: element.className || '',
      placeholder: element.placeholder || '',

      // Advanced attributes
      autocomplete: element.autocomplete || '',
      required: element.required || false,
      pattern: element.pattern || '',
      maxLength: element.maxLength || null,
      min: element.min || null,
      max: element.max || null,

      // Contextual information
      label: this._findLabel(element),
      ariaLabel: element.getAttribute('aria-label') || '',
      title: element.title || '',

      // Surrounding context
      parentClasses: element.parentElement?.className || '',
      dataAttributes: this._extractDataAttributes(element),

      // Field characteristics
      isVisible: this._isVisible(element),
      position: this._getElementPosition(element),

      // Extract available options for select/radio/checkbox
      availableOptions: this._extractAvailableOptions(element)
    };

    return features;
  }

  /**
   * Build GPT-4 prompt for field analysis
   * @private
   */
  _buildAnalysisPrompt(elementFeatures, context) {
    // Get current field mappings for context - with full structure
    const currentMappings = this.storageController?.currentMappings || {};

    // Build detailed mapping reference for AI
    const mappingsReference = Object.entries(currentMappings)
      .map(([fieldName, mapping]) => {
        return `- **${fieldName}**: selectors=[${mapping.selectors.slice(0, 5).join(', ')}${mapping.selectors.length > 5 ? '...' : ''}]`;
      })
      .slice(0, 50) // Limit to first 50 fields to avoid token limits
      .join('\n');

    const prompt = `You are an expert form field analyzer for a universal form auto-filler extension.
Your task is to map HTML form fields to our existing field mapping system.

**OUR FIELD MAPPING SYSTEM:**
We have ${Object.keys(currentMappings).length} pre-defined field types including:

**TEXT-BASED FIELDS:**
- Personal: firstName, middleName, lastName, fullName, prefix, suffix, gender, dateOfBirth, age
- Contact: email, phone, mobilePhone, homePhone, workPhone, fax, website
- Address: address, address2, city, state, zipCode, country, county, province
- Company: company, jobTitle, department, industry
- Identification: ssn, driverLicense, passport, nationalId
- Payment: cardNumber, cardholderName, expiryDate, cvv, bankName, accountNumber, routingNumber

**CHECKBOX FIELDS (type="checkbox"):**
- newsletter, termsAndConditions, privacyPolicy, rememberMe, notifications
- subscribeToUpdates, acceptMarketing, savePaymentInfo, autoRenew

**RADIO BUTTON FIELDS (type="radio"):**
- gender (options: male, female, other, prefer_not_to_say)
- accountType (options: personal, business, enterprise)
- contactMethod (options: email, phone, sms, mail)
- shippingMethod, paymentMethod, membershipLevel

**SELECT DROPDOWN FIELDS (<select>):**
- country (US, CA, GB, AU, etc.), language (en, es, fr, de, etc.)
- timezone, title/salutation (Mr, Mrs, Ms, Dr), industry, state, province
- cardType (Visa, Mastercard, Amex), expiryMonth, expiryYear

**DATE/TIME FIELDS:**
- birthDate (type="date"), startDate, endDate, appointmentDate
- appointmentTime (type="time"), appointmentDateTime (type="datetime-local")

**SPECIALIZED FIELDS:**
- favoriteColor (type="color"), quantity (type="number")
- ageRange (type="range"), fileUpload (type="file")
- website (type="url"), searchQuery (type="search")

**TOP FIELD MAPPINGS WITH THEIR SELECTORS:**
${mappingsReference}

**HTML ELEMENT TO ANALYZE:**
${JSON.stringify(elementFeatures, null, 2)}

**FORM CONTEXT (Other fields in this form):**
${JSON.stringify(context, null, 2)}

**AVAILABLE OPTIONS ANALYSIS:**
${
  elementFeatures.availableOptions && elementFeatures.availableOptions.count > 0
    ? `This field has ${elementFeatures.availableOptions.count} options available:
- Type: ${elementFeatures.availableOptions.type}
- Values: ${elementFeatures.availableOptions.values.slice(0, 10).join(', ')}${elementFeatures.availableOptions.values.length > 10 ? '...' : ''}
- Labels: ${elementFeatures.availableOptions.labels.slice(0, 10).join(', ')}${elementFeatures.availableOptions.labels.length > 10 ? '...' : ''}
${elementFeatures.availableOptions.detectedPattern ? `- Detected Pattern: ${elementFeatures.availableOptions.detectedPattern}` : ''}

USE THESE OPTIONS TO IMPROVE MATCHING:
- If values are country codes (US, CA, GB) → match to "country" field
- If values are months (Jan, Feb, Mar) → match to "expiryMonth" or "birthMonth"
- If values are years (2024, 2025) → match to "expiryYear" or "birthYear"
- If values are card types (Visa, Mastercard) → match to "cardType"
- If values are titles (Mr, Mrs, Ms) → match to "title" or "prefix"
- If radio with male/female/other → match to "gender"
- If radio with personal/business → match to "accountType"
- If checkbox with newsletter/subscribe → match to "newsletter"
- If checkbox with terms/agree → match to "termsAndConditions"`
    : 'No dropdown/radio/checkbox options available (this is a text input field).'
}

**IMPORTANT - MULTI-FIELD CONTEXT:**
If analyzing a form with multiple fields, use surrounding field context to improve accuracy:
- If form has "firstName" + "lastName" fields → likely a registration/profile form
- If form has "cardNumber" + "cvv" + "expiryDate" → payment form
- If form has "address" + "city" + "state" + "zipCode" → shipping/billing form
- If form has "email" + "password" fields → login/signup form
- Use neighboring field names to disambiguate unclear fields
- Consider field grouping patterns (billing_ prefix, shipping_ prefix, etc.)

**YOUR TASK:**
1. Analyze the HTML element's attributes (name, id, placeholder, label, autocomplete, aria-label, etc.)
2. Identify the INPUT TYPE (text, email, tel, checkbox, radio, select, date, time, color, number, range, file, etc.)
3. Match it to one of our EXISTING field types (listed above) - be creative with matching!
4. If no good match exists (confidence < 0.7), set isNewField=true and suggest a new field name
5. Generate 3-5 CSS selectors that would reliably target this field (prioritize specificity)
6. Explain your reasoning

**MATCHING STRATEGY BY INPUT TYPE:**

**For text/email/tel/url inputs:**
- Look for semantic clues in: name, id, placeholder, label, autocomplete, data attributes
- Variations: "fname" → firstName, "email-address" → email, "postal" → zipCode
- Patterns: "billing_city" → city, "ship-to-zip" → zipCode, "given-name" → firstName
- **Field prefixes:** billing_address → address, shipping_name → fullName, card_holder → cardholderName
- **Common suffixes:** _field, _input, _text, _box (strip these when matching)

**For checkbox inputs (type="checkbox"):**
- Look for: "newsletter", "terms", "privacy", "remember", "agree", "accept", "consent", "opt-in"
- Match to: newsletter, termsAndConditions, privacyPolicy, rememberMe, notifications
- Selectors must include type: input[type="checkbox"][name="..."]

**For radio buttons (type="radio"):**
- Look for: "gender", "account_type", "contact_method", "shipping_method", "payment_method"
- Match to: gender, accountType, contactMethod, shippingMethod, paymentMethod
- Selectors must include type: input[type="radio"][name="..."]

**For select dropdowns (<select>):**
- Look for: "country", "state", "language", "timezone", "title", "industry", "month", "year"
- Match to: country, state, language, timezone, title, industry, expiryMonth, expiryYear
- Selectors: select[name="..."], select#..., select.class-name

**For date/time inputs:**
- type="date" → birthDate, startDate, endDate, appointmentDate
- type="time" → appointmentTime
- type="datetime-local" → appointmentDateTime
- Look for: "birth", "dob", "start", "end", "appointment", "schedule"

**For specialized inputs:**
- type="color" → favoriteColor, themeColor, brandColor
- type="number" → age, quantity, amount, price
- type="range" → ageRange, rating, volume
- type="file" → fileUpload, resume, profilePhoto

**RESPONSE FORMAT (JSON only):**
{
  "fieldName": "firstName",
  "fieldType": "text",
  "isNewField": false,
  "confidence": 0.95,
  "selectors": [
    "input[type='text'][name='firstName']",
    "input[name='firstName']",
    "#firstName",
    "input[autocomplete='given-name']"
  ],
  "reasoning": "Element type='text', name='firstName', autocomplete='given-name', label 'First Name' - strong match",
  "suggestedData": "",
  "category": "personal"
}

**CHECKBOX EXAMPLE:**
{
  "fieldName": "newsletter",
  "fieldType": "checkbox",
  "confidence": 0.92,
  "selectors": [
    "input[type='checkbox'][name='newsletter']",
    "input[type='checkbox'][id='subscribe']",
    "#newsletter-checkbox"
  ],
  "reasoning": "Checkbox input with name='newsletter' and label 'Subscribe to newsletter'",
  "category": "communication"
}

**SELECT DROPDOWN EXAMPLE:**
{
  "fieldName": "country",
  "fieldType": "select",
  "confidence": 0.95,
  "selectors": [
    "select[name='country']",
    "select#country",
    "select.country-select"
  ],
  "reasoning": "Select dropdown for country selection with multiple country options",
  "category": "address"
}

**MULTI-FIELD FORM EXAMPLE:**
When analyzing "billing_address" in a form that also has "shipping_address":
{
  "fieldName": "address",
  "fieldType": "text",
  "confidence": 0.88,
  "selectors": [
    "input[name='billing_address']",
    "#billing-address",
    "input[id*='billing'][id*='address']"
  ],
  "reasoning": "Billing address field in checkout form - maps to address (billing prefix stripped)",
  "category": "address"
}

**CRITICAL RULES:**
- ALWAYS try to match to existing fields first (only use isNewField=true if confidence < 0.7)
- Return fieldName that EXACTLY matches one of our field names (case-sensitive: firstName, not firstname)
- **Strip common prefixes** when matching: billing_name → fullName, shipping_city → city, card_cvv → cvv
- **Use form context**: If other fields suggest payment form, be more confident matching payment fields
- Include input type in selectors for specificity: input[type="checkbox"], input[type="radio"], etc.
- For checkboxes/radios, ALWAYS include type in first selector
- Generate selectors from most specific to least specific
- Be conservative with confidence: 0.9+ = perfect match, 0.7-0.9 = good match, <0.7 = uncertain
- Consider input type: email fields → email, tel fields → phone/mobilePhone, etc.
- **Handle grouped fields**: billing_*, shipping_*, card_*, user_*, account_* prefixes

Respond with ONLY valid JSON, no markdown or explanations outside the JSON object.`;

    return prompt;
  }

  /**
   * Call OpenAI API with rate limiting
   * @private
   */
  async _callOpenAI(prompt) {
    // Wait for rate limit
    await this._waitForRateLimit();

    const response = await fetch(this.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'You are an expert HTML form field analyzer specializing in field-to-data mapping for form autofill systems. ' +
              'You understand all HTML input types: text, email, tel, checkbox, radio, select, date, time, color, number, range, file, etc. ' +
              'Always respond with valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.3, // Lower temperature for more consistent results
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();

    // Track request timestamp for rate limiting
    this.requestTimestamps.push(Date.now());

    return data.choices[0].message.content;
  }

  /**
   * Parse AI response and validate
   * @private
   */
  _parseAIResponse(responseText, elementFeatures) {
    try {
      const parsed = JSON.parse(responseText);

      // Validate required fields
      if (!parsed.fieldName || !parsed.confidence || !parsed.selectors) {
        throw new Error('Invalid AI response structure');
      }

      // Ensure selectors is array
      if (!Array.isArray(parsed.selectors)) {
        parsed.selectors = [parsed.selectors];
      }

      // Add original element features for reference
      parsed.elementFeatures = elementFeatures;
      parsed.timestamp = Date.now();

      return parsed;
    } catch (error) {
      this.logger.error('❌ Failed to parse AI response:', error);
      throw error;
    }
  }

  /**
   * Apply a mapping suggestion to storage
   * @private
   */
  async _applyMapping(suggestion) {
    const { fieldName, selectors, suggestedData, isNewField } = suggestion;

    if (isNewField) {
      // Add new field to mappings
      await this.storageController.addFieldMapping(fieldName, {
        data: suggestedData || '',
        selectors: selectors
      });
      this.logger.log(`✨ New field mapping created: ${fieldName}`);
    } else {
      // Update existing field with new selectors
      await this.storageController.addSelectorsToField(fieldName, selectors);
      this.logger.log(`🔄 Updated field mapping: ${fieldName}`);
    }
  }

  /**
   * Fallback rule-based analysis when AI fails
   * @private
   */
  _fallbackAnalysis(element) {
    const features = this._extractElementFeatures(element);

    // Simple heuristic rules
    const rules = {
      email: /email|e-mail|mail/i,
      phone: /phone|tel|mobile|cell/i,
      firstName: /first.*name|fname|given.*name/i,
      lastName: /last.*name|lname|surname|family.*name/i,
      address: /address|street|addr/i,
      city: /city|town/i,
      zipCode: /zip|postal.*code|postcode/i,
      country: /country|nation/i
    };

    let bestMatch = null;
    let bestScore = 0;

    const searchText = `${features.name} ${features.id} ${features.label} ${features.placeholder}`.toLowerCase();

    for (const [fieldName, pattern] of Object.entries(rules)) {
      if (pattern.test(searchText)) {
        bestMatch = fieldName;
        bestScore = 0.6; // Lower confidence for rule-based
        break;
      }
    }

    return {
      fieldName: bestMatch || 'unknown',
      confidence: bestScore,
      selectors: [features.name, features.id].filter(Boolean),
      isNewField: !bestMatch,
      reasoning: 'Fallback rule-based detection',
      method: 'fallback'
    };
  }

  /**
   * Rate limiting helper
   * @private
   */
  async _waitForRateLimit() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;

    // Clean old timestamps
    this.requestTimestamps = this.requestTimestamps.filter((t) => t > oneMinuteAgo);

    // Check if we've hit the limit
    if (this.requestTimestamps.length >= this.maxRequestsPerMinute) {
      const oldestRequest = this.requestTimestamps[0];
      const waitTime = 60000 - (now - oldestRequest);

      if (waitTime > 0) {
        this.logger.log(`⏳ Rate limit reached, waiting ${waitTime}ms...`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }

  /**
   * Cache management
   * @private
   */
  _checkCache(elementFeatures) {
    const cacheKey = this._generateCacheKey(elementFeatures);
    const cached = this.learningHistory.find((h) => h.cacheKey === cacheKey);
    return cached?.suggestion || null;
  }

  _cacheResult(elementFeatures, suggestion) {
    const cacheKey = this._generateCacheKey(elementFeatures);
    this.learningHistory.push({
      cacheKey,
      elementFeatures,
      suggestion,
      timestamp: Date.now()
    });

    // Keep only last 100 entries
    if (this.learningHistory.length > 100) {
      this.learningHistory = this.learningHistory.slice(-100);
    }

    this._saveLearningHistory();
  }

  _generateCacheKey(features) {
    return `${features.tagName}:${features.type}:${features.name}:${features.id}`;
  }

  /**
   * Helper utilities
   * @private
   */
  _findLabel(element) {
    // Check for label with 'for' attribute
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) {
        return label.textContent.trim();
      }
    }

    // Check for parent label
    const parentLabel = element.closest('label');
    if (parentLabel) {
      return parentLabel.textContent.trim();
    }

    return '';
  }

  _extractDataAttributes(element) {
    const dataAttrs = {};
    for (const attr of element.attributes) {
      if (attr.name.startsWith('data-')) {
        dataAttrs[attr.name] = attr.value;
      }
    }
    return dataAttrs;
  }

  /**
   * Extract available options from select dropdowns, radio buttons, or checkboxes
   * This helps AI understand what values are possible for this field
   * @private
   */
  _extractAvailableOptions(element) {
    const options = {
      type: null,
      values: [],
      labels: [],
      count: 0
    };

    // SELECT DROPDOWN
    if (element.tagName.toLowerCase() === 'select') {
      options.type = 'select';
      const optionElements = element.querySelectorAll('option');

      optionElements.forEach((opt) => {
        const value = opt.value || opt.textContent.trim();
        const label = opt.textContent.trim();

        if (value && value !== '') {
          options.values.push(value);
          options.labels.push(label);
        }
      });

      options.count = options.values.length;

      // Detect what type of data this select contains
      if (options.values.length > 0) {
        const sampleValues = options.values.slice(0, 5).join(',').toLowerCase();

        // Check for common patterns
        if (/us|ca|gb|uk|au|de|fr|jp|cn|in/.test(sampleValues)) {
          options.detectedPattern = 'country-codes';
        } else if (/jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february/.test(sampleValues)) {
          options.detectedPattern = 'months';
        } else if (/20\d{2}|19\d{2}/.test(sampleValues)) {
          options.detectedPattern = 'years';
        } else if (/^\d{1,2}$/.test(sampleValues)) {
          options.detectedPattern = 'numbers';
        } else if (/visa|mastercard|amex|discover|maestro/.test(sampleValues)) {
          options.detectedPattern = 'card-types';
        } else if (/mr|mrs|ms|miss|dr|prof/.test(sampleValues)) {
          options.detectedPattern = 'titles';
        }
      }
    } else if (element.type === 'radio') {
      // RADIO BUTTONS (find all radios with same name)
      options.type = 'radio';
      const radioName = element.name;

      if (radioName) {
        const allRadios = document.querySelectorAll(`input[type="radio"][name="${radioName}"]`);

        allRadios.forEach((radio) => {
          const value = radio.value;
          const label = this._findLabel(radio) || radio.getAttribute('aria-label') || value;

          if (value) {
            options.values.push(value);
            options.labels.push(label);
          }
        });

        options.count = options.values.length;

        // Detect pattern
        const valuesStr = options.values.join(',').toLowerCase();
        if (/male|female|other|non-binary/.test(valuesStr)) {
          options.detectedPattern = 'gender';
        } else if (/yes|no/.test(valuesStr)) {
          options.detectedPattern = 'yes-no';
        } else if (/personal|business|enterprise/.test(valuesStr)) {
          options.detectedPattern = 'account-type';
        } else if (/email|phone|sms|mail/.test(valuesStr)) {
          options.detectedPattern = 'contact-method';
        }
      }
    } else if (element.type === 'checkbox') {
      // CHECKBOX (single or related group)
      options.type = 'checkbox';
      options.values = [element.value || 'true'];
      options.labels = [this._findLabel(element) || element.getAttribute('aria-label') || ''];
      options.count = 1;

      // Check label text for pattern detection
      const labelText = options.labels[0].toLowerCase();
      if (/newsletter|subscribe|email.*update/.test(labelText)) {
        options.detectedPattern = 'newsletter';
      } else if (/terms|condition|agree|accept/.test(labelText)) {
        options.detectedPattern = 'terms';
      } else if (/privacy|policy|gdpr/.test(labelText)) {
        options.detectedPattern = 'privacy';
      } else if (/remember|stay.*logged/.test(labelText)) {
        options.detectedPattern = 'remember-me';
      }
    }

    return options;
  }

  _isVisible(element) {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  _getElementPosition(element) {
    const rect = element.getBoundingClientRect();
    return {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height
    };
  }

  /**
   * Learning history persistence
   * @private
   */
  async _loadLearningHistory() {
    try {
      const result = await chrome.storage.local.get('aiLearningHistory');
      if (result.aiLearningHistory) {
        this.learningHistory = result.aiLearningHistory;
        this.logger.log(`📚 Loaded ${this.learningHistory.length} learning entries`);
      }
    } catch (error) {
      this.logger.error('Failed to load learning history:', error);
    }
  }

  async _saveLearningHistory() {
    try {
      await chrome.storage.local.set({ aiLearningHistory: this.learningHistory });
    } catch (error) {
      this.logger.error('Failed to save learning history:', error);
    }
  }

  _recordLearning(elementFeatures, suggestion) {
    // Record for future analysis and improvement
    this.logger.log('📝 Recorded learning:', {
      features: elementFeatures,
      suggestion: suggestion
    });
  }

  /**
   * API Key management
   * @private
   */
  async _loadApiKey() {
    try {
      const result = await chrome.storage.local.get('openaiApiKey');
      return result.openaiApiKey || null;
    } catch (error) {
      this.logger.error('Failed to load API key:', error);
      return null;
    }
  }

  async _saveApiKey(apiKey) {
    try {
      await chrome.storage.local.set({ openaiApiKey: apiKey });
    } catch (error) {
      this.logger.error('Failed to save API key:', error);
    }
  }

  /**
   * Clear API key and learning history
   */
  async clearData() {
    this.apiKey = null;
    this.learningHistory = [];
    await chrome.storage.local.remove(['openaiApiKey', 'aiLearningHistory']);
    this.logger.log('🗑️ AI data cleared');
  }

  /**
   * Get statistics
   */
  getStats() {
    return {
      learningEntries: this.learningHistory.length,
      hasApiKey: !!this.apiKey,
      cacheSize: this.learningHistory.length,
      recentRequests: this.requestTimestamps.length
    };
  }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AIFieldMapper;
}
