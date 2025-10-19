/**
 * Input Types Configuration
 * Stores default values for various HTML input types beyond text fields
 * Supports: checkboxes, radio buttons, select dropdowns, date/time, color, range, file
 */

const INPUT_TYPES_CONFIG = {
  // CHECKBOX INPUTS
  checkboxes: {
    // Newsletter & Communication
    newsletter: {
      data: true,
      selectors: [
        'newsletter', 'subscribe', 'subscribe_newsletter',
        'email_updates', 'email_notifications', 'opt_in',
        'receive_emails', 'marketing_emails', 'promotional_emails'
      ]
    },
    
    termsAndConditions: {
      data: true,
      selectors: [
        'terms', 'terms_and_conditions', 'terms_conditions',
        'accept_terms', 'agree_terms', 'terms_of_service',
        'tos', 'agree', 'accept', 'agree_to_terms'
      ]
    },
    
    privacyPolicy: {
      data: true,
      selectors: [
        'privacy', 'privacy_policy', 'accept_privacy',
        'agree_privacy', 'privacy_agreement', 'gdpr',
        'data_protection', 'privacy_consent'
      ]
    },
    
    rememberMe: {
      data: true,
      selectors: [
        'remember', 'remember_me', 'rememberme', 'remember-me',
        'stay_logged_in', 'keep_logged_in', 'auto_login'
      ]
    },
    
    notifications: {
      data: false,
      selectors: [
        'notifications', 'push_notifications', 'enable_notifications',
        'alerts', 'email_alerts', 'sms_notifications'
      ]
    }
  },

  // RADIO BUTTON INPUTS
  radioButtons: {
    gender: {
      data: 'male',
      selectors: [
        'gender', 'sex', 'gender_select', 'gender_option'
      ],
      options: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    
    accountType: {
      data: 'personal',
      selectors: [
        'account_type', 'accounttype', 'account-type',
        'user_type', 'usertype', 'membership_type'
      ],
      options: ['personal', 'business', 'enterprise', 'professional']
    },
    
    contactMethod: {
      data: 'email',
      selectors: [
        'contact_method', 'contactmethod', 'contact-method',
        'preferred_contact', 'contact_preference'
      ],
      options: ['email', 'phone', 'sms', 'mail']
    }
  },

  // SELECT DROPDOWN INPUTS
  selectDropdowns: {
    country: {
      data: 'US',
      selectors: [
        'country', 'country_code', 'countrycode', 'country-code',
        'country_select', 'nation', 'country_id'
      ],
      options: ['US', 'CA', 'GB', 'AU', 'DE', 'FR', 'JP', 'IN']
    },
    
    language: {
      data: 'en',
      selectors: [
        'language', 'lang', 'locale', 'language_code',
        'language_select', 'preferred_language', 'user_language'
      ],
      options: ['en', 'es', 'fr', 'de', 'ja', 'zh', 'ar', 'pt']
    },
    
    timezone: {
      data: 'America/Los_Angeles',
      selectors: [
        'timezone', 'time_zone', 'tz', 'user_timezone',
        'timezone_select', 'time_zone_select'
      ],
      options: [
        'America/New_York', 'America/Chicago', 'America/Denver',
        'America/Los_Angeles', 'Europe/London', 'Europe/Paris',
        'Asia/Tokyo', 'Asia/Shanghai', 'Australia/Sydney'
      ]
    },
    
    title: {
      data: 'Mr',
      selectors: [
        'title', 'salutation', 'prefix', 'name_prefix',
        'honorific', 'title_select'
      ],
      options: ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Prof']
    },
    
    industry: {
      data: 'Technology',
      selectors: [
        'industry', 'industry_type', 'business_industry',
        'sector', 'field', 'industry_select'
      ],
      options: [
        'Technology', 'Healthcare', 'Finance', 'Education',
        'Manufacturing', 'Retail', 'Services', 'Other'
      ]
    }
  },

  // DATE & TIME INPUTS
  dateTimeInputs: {
    birthDate: {
      data: '1990-01-15',
      type: 'date',
      selectors: [
        'birthdate', 'birth_date', 'date_of_birth', 'dob',
        'birthday', 'birth_day', 'dateofbirth'
      ]
    },
    
    startDate: {
      data: '2024-01-01',
      type: 'date',
      selectors: [
        'start_date', 'startdate', 'start-date', 'begin_date',
        'from_date', 'fromdate', 'date_from'
      ]
    },
    
    endDate: {
      data: '2024-12-31',
      type: 'date',
      selectors: [
        'end_date', 'enddate', 'end-date', 'finish_date',
        'to_date', 'todate', 'date_to', 'expiry_date'
      ]
    },
    
    appointmentTime: {
      data: '14:00',
      type: 'time',
      selectors: [
        'time', 'appointment_time', 'appointmenttime',
        'preferred_time', 'meeting_time', 'schedule_time'
      ]
    },
    
    appointmentDateTime: {
      data: '2024-12-01T14:00',
      type: 'datetime-local',
      selectors: [
        'datetime', 'date_time', 'appointment_datetime',
        'schedule_datetime', 'meeting_datetime'
      ]
    }
  },

  // COLOR INPUTS
  colorInputs: {
    favoriteColor: {
      data: '#667eea',
      selectors: [
        'color', 'favorite_color', 'favouritecolor', 'preferred_color',
        'theme_color', 'brand_color', 'accent_color'
      ]
    },
    
    backgroundColor: {
      data: '#ffffff',
      selectors: [
        'background_color', 'bg_color', 'bgcolor',
        'background', 'bg', 'page_background'
      ]
    }
  },

  // RANGE/SLIDER INPUTS
  rangeInputs: {
    age: {
      data: 25,
      min: 18,
      max: 100,
      selectors: [
        'age', 'age_range', 'user_age', 'your_age'
      ]
    },
    
    budget: {
      data: 50000,
      min: 0,
      max: 1000000,
      selectors: [
        'budget', 'price_range', 'budget_range',
        'max_budget', 'spending_limit', 'amount'
      ]
    },
    
    experience: {
      data: 5,
      min: 0,
      max: 50,
      selectors: [
        'experience', 'years_experience', 'experience_years',
        'work_experience', 'years_of_experience'
      ]
    },
    
    volume: {
      data: 50,
      min: 0,
      max: 100,
      selectors: [
        'volume', 'sound_volume', 'audio_volume',
        'volume_level', 'sound_level'
      ]
    }
  },

  // FILE UPLOAD INPUTS
  fileInputs: {
    profilePicture: {
      data: null, // Files cannot be auto-filled for security
      accept: 'image/*',
      selectors: [
        'profile_picture', 'profilepicture', 'avatar',
        'photo', 'profile_photo', 'user_image', 'picture'
      ]
    },
    
    resume: {
      data: null,
      accept: '.pdf,.doc,.docx',
      selectors: [
        'resume', 'cv', 'curriculum_vitae', 'resume_file',
        'cv_file', 'upload_resume', 'upload_cv'
      ]
    },
    
    document: {
      data: null,
      accept: '.pdf,.doc,.docx,.txt',
      selectors: [
        'document', 'file', 'upload', 'attachment',
        'document_file', 'file_upload', 'upload_file'
      ]
    },
    
    image: {
      data: null,
      accept: 'image/*',
      selectors: [
        'image', 'img', 'picture', 'photo', 'upload_image',
        'adimage', 'ad_image', 'product_image'
      ]
    }
  },

  // NUMBER INPUTS
  numberInputs: {
    quantity: {
      data: 1,
      min: 1,
      max: 99,
      selectors: [
        'quantity', 'qty', 'amount', 'count',
        'number', 'num', 'quantity_field'
      ]
    },
    
    price: {
      data: 100,
      min: 0,
      max: 999999,
      selectors: [
        'price', 'cost', 'amount', 'value',
        'price_field', 'product_price', 'item_price'
      ]
    },
    
    zipCode: {
      data: 10001,
      min: 0,
      max: 99999,
      selectors: [
        'zip', 'zipcode', 'zip_code', 'postal',
        'postalcode', 'postal_code', 'postcode'
      ]
    }
  },

  // MONTH INPUTS
  monthInputs: {
    expiryMonth: {
      data: '2025-12',
      selectors: [
        'expiry_month', 'expirymonth', 'expiration_month',
        'exp_month', 'card_expiry', 'card_month'
      ]
    },
    
    startMonth: {
      data: '2024-01',
      selectors: [
        'start_month', 'startmonth', 'begin_month',
        'from_month', 'month_from'
      ]
    }
  },

  // WEEK INPUTS
  weekInputs: {
    selectedWeek: {
      data: '2024-W01',
      selectors: [
        'week', 'week_number', 'week_select',
        'calendar_week', 'work_week'
      ]
    }
  }
};

// Export for use in extension
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { INPUT_TYPES_CONFIG };
}
