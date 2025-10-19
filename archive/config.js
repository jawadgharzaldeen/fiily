// Configuration file for form automation
// You can customize these values for different forms

const FORM_CONFIG = {
  // Form 1: Free Ads Posting Form
  freeAdsForm: {
    enabled: true,
    fields: {
      adTitle: "Professional Cleaning Services Available",
      adDescription: "Experienced cleaning service offering residential and commercial cleaning. Professional, reliable, and affordable rates. Contact us today for a free quote!",
      linkURL: "https://example.com",
      category: "Services",
      targetCity: "Portland",
      targetState: "OR",
      ownerName: "John Doe",
      contactPhone: "503-123-4567",
      contactEmail: "john@example.com",
      adPasscode: "myPassword123",
      validationCode: "" // Will be filled manually
    }
  },

  // Form 2: Member Contact Details Form
  memberContactForm: {
    enabled: true,
    fields: {
      listing_type: "Company",
      profession_id: "7", // Arts & Entertainment
      first_name: "John",
      last_name: "Ruiz",
      email: "john.ruiz@example.com",
      phone_number: "5039062875",
      company: "Top Tier Cleaning Service",
      position: "Owner",
      search_description: "Professional cleaning service with over 10 years of experience in residential and commercial cleaning.",
      address1: "11912 NE Sumner St",
      address2: "",
      city: "Portland",
      state_ln: "Oregon",
      country_ln: "United States",
      zip_code: "97220",
      website: "https://example.com",
      booking_link: "",
      blog: "",
      facebook: "https://facebook.com/example",
      twitter: "",
      linkedin: "",
      youtube: "https://youtube.com/@example",
      instagram: "https://instagram.com/example",
      pinterest: "",
      tiktok: "",
      snapchat: "",
      whatsapp: ""
    }
  },

  // Form 3: Item Listing Form
  itemListingForm: {
    enabled: true,
    fields: {
      catId: "1", // Category ID
      "title[en_US]": "Quality Product for Sale",
      "description[en_US]": "High quality product in excellent condition. Contact for more details and pricing information.",
      country: "US",
      regionId: "OR",
      city: "Portland",
      cityArea: "Northeast",
      address: "11912 NE Sumner St"
    }
  }
};

// Export for use in content script
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FORM_CONFIG;
}
