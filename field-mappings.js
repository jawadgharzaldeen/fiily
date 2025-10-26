/**
 * Universal Field Mappings Configuration
 * Maps real-world HTML field attributes to user data
 * Supports multiple variations of field names (email, e-mail, user_email, etc.)
 */

const FIELD_MAPPINGS = {
  // PERSONAL INFORMATION
  firstName: {
    data: 'John',
    selectors: [
      'first_name',
      'firstname',
      'first-name',
      'fname',
      'given_name',
      'givenname',
      'given-name',
      'forename',
      'name_first',
      'user_firstname'
    ]
  },

  lastName: {
    data: 'Doe',
    selectors: [
      'last_name',
      'lastname',
      'last-name',
      'lname',
      'surname',
      'family_name',
      'familyname',
      'family-name',
      'name_last',
      'user_lastname'
    ]
  },

  fullName: {
    data: 'John Doe',
    selectors: [
      'name',
      'full_name',
      'fullname',
      'full-name',
      'username',
      'user_name',
      'user-name',
      'contact_name',
      'contactname',
      'owner_name',
      'ownername',
      'ownerName'
    ]
  },

  // CONTACT INFORMATION
  email: {
    data: 'john.doe@example.com',
    selectors: [
      'email',
      'e-mail',
      'e_mail',
      'emailaddress',
      'email_address',
      'email-address',
      'user_email',
      'useremail',
      'contact_email',
      'contactemail',
      'contactEmail',
      'mail',
      'email_id',
      'emailid',
      'your_email',
      'youremail'
    ]
  },

  phone: {
    data: '555-123-4567',
    selectors: [
      'phone',
      'phone_number',
      'phonenumber',
      'phone-number',
      'telephone',
      'tel',
      'mobile',
      'cell',
      'cellphone',
      'cell_phone',
      'contact_phone',
      'contactphone',
      'contactPhone',
      'user_phone',
      'userphone',
      'phone_no',
      'phoneno',
      'contact_number',
      'contactnumber'
    ]
  },

  // COMPANY INFORMATION
  company: {
    data: 'Acme Corporation',
    selectors: [
      'company',
      'company_name',
      'companyname',
      'company-name',
      'organization',
      'organisation',
      'org',
      'business',
      'business_name',
      'businessname',
      'firm',
      'employer'
    ]
  },

  position: {
    data: 'Software Engineer',
    selectors: [
      'position',
      'job_title',
      'jobtitle',
      'job-title',
      'title',
      'role',
      'designation',
      'occupation',
      'job',
      'job_position'
    ]
  },

  // WEBSITE & SOCIAL MEDIA
  website: {
    data: 'https://example.com',
    selectors: [
      'website',
      'web',
      'url',
      'site',
      'homepage',
      'website_url',
      'websiteurl',
      'web_url',
      'weburl',
      'site_url',
      'siteurl',
      'link',
      'web_address',
      'webaddress',
      'linkURL',
      'linkurl',
      'link_url',
      'link-url'
    ]
  },

  facebook: {
    data: 'https://facebook.com/johndoe',
    selectors: [
      'facebook',
      'fb',
      'facebook_url',
      'facebookurl',
      'facebook-url',
      'facebook_link',
      'facebooklink',
      'fb_url',
      'fburl',
      'fb_link'
    ]
  },

  twitter: {
    data: 'https://twitter.com/johndoe',
    selectors: [
      'twitter',
      'x',
      'twitter_url',
      'twitterurl',
      'twitter-url',
      'twitter_link',
      'twitterlink',
      'twitter_handle',
      'x_url'
    ]
  },

  instagram: {
    data: 'https://instagram.com/johndoe',
    selectors: [
      'instagram',
      'insta',
      'ig',
      'instagram_url',
      'instagramurl',
      'instagram_link',
      'instagramlink',
      'instagram_handle',
      'ig_url'
    ]
  },

  linkedin: {
    data: 'https://linkedin.com/in/johndoe',
    selectors: [
      'linkedin',
      'linked_in',
      'linked-in',
      'linkedin_url',
      'linkedinurl',
      'linkedin_link',
      'linkedinlink',
      'linkedin_profile',
      'li_url'
    ]
  },

  youtube: {
    data: 'https://youtube.com/@johndoe',
    selectors: [
      'youtube',
      'yt',
      'youtube_url',
      'youtubeurl',
      'youtube-url',
      'youtube_link',
      'youtubelink',
      'youtube_channel',
      'yt_url'
    ]
  },

  pinterest: {
    data: 'https://pinterest.com/johndoe',
    selectors: [
      'pinterest',
      'pin',
      'pinterest_url',
      'pinteresturl',
      'pinterest-url',
      'pinterest_link',
      'pinterestlink',
      'pinterest_profile'
    ]
  },

  tiktok: {
    data: 'https://tiktok.com/@johndoe',
    selectors: [
      'tiktok',
      'tik_tok',
      'tik-tok',
      'tiktok_url',
      'tiktokurl',
      'tiktok_link',
      'tiktoklink',
      'tiktok_handle',
      'tt_url'
    ]
  },

  snapchat: {
    data: 'johndoe',
    selectors: [
      'snapchat',
      'snap',
      'snapchat_url',
      'snapchaturl',
      'snapchat-url',
      'snapchat_link',
      'snapchatlink',
      'snapchat_handle',
      'snap_url'
    ]
  },

  whatsapp: {
    data: '+1-555-123-4567',
    selectors: [
      'whatsapp',
      'whats_app',
      'whats-app',
      'whatsapp_number',
      'whatsappnumber',
      'whatsapp_phone',
      'whatsappphone',
      'wa_number',
      'wa_phone'
    ]
  },

  blog: {
    data: 'https://johndoe.blog',
    selectors: ['blog', 'blog_url', 'blogurl', 'blog-url', 'blog_link', 'bloglink', 'blog_site', 'weblog']
  },

  bookingLink: {
    data: 'https://calendly.com/johndoe',
    selectors: [
      'booking_link',
      'bookinglink',
      'booking-link',
      'booking_url',
      'calendar',
      'calendar_link',
      'calendarlink',
      'appointment_link',
      'schedule_link',
      'schedulelink',
      'book',
      'booking'
    ]
  },

  // CONTENT FIELDS
  title: {
    data: 'Professional Services Available',
    selectors: [
      'title',
      'heading',
      'headline',
      'subject',
      'post_title',
      'posttitle',
      'ad_title',
      'adtitle',
      'adTitle',
      'item_title',
      'itemtitle',
      'product_title',
      'name',
      'title[en_US]',
      'title_en_us',
      'title_en',
      // WordPress & CMS specific
      'wp-title',
      'wp_title',
      'page_title',
      'page-title',
      'post-title',
      'wp-post-title',
      'wp-content-title',
      'wordpress-title',
      'content-title',
      'content_title'
    ]
  },

  description: {
    data: 'Experienced professional offering high-quality services. Contact us for more information about our offerings and competitive rates.',
    selectors: [
      'description',
      'desc',
      'details',
      'content',
      'body',
      'message',
      'text',
      'about',
      'summary',
      'info',
      'ad_description',
      'addescription',
      'adDescription',
      'post_description',
      'item_description',
      'product_description',
      'description[en_US]',
      'description_en_us',
      'description_en',
      'search_description',
      'searchdescription',
      // WordPress & CMS specific
      'wp-content',
      'wp_content',
      'post_content',
      'post-content',
      'page_content',
      'page-content',
      'wp-editor',
      'wp_editor',
      'editor-content',
      'editor_content',
      'wp-content-editor',
      'content-editor',
      'tinymce-content'
    ]
  },

  // CATEGORY & CLASSIFICATION
  category: {
    data: 'Services',
    selectors: [
      'category',
      'cat',
      'category_id',
      'categoryid',
      'catid',
      'cat_id',
      'type',
      'classification',
      'group',
      'section'
    ]
  },

  listingType: {
    data: 'premium',
    selectors: ['listing_type', 'listingtype', 'listing-type', 'type', 'plan', 'package', 'membership', 'tier']
  },

  profession: {
    data: '5',
    selectors: [
      'profession',
      'profession_id',
      'professionid',
      'profession-id',
      'industry',
      'field',
      'sector',
      'specialty'
    ]
  },

  // SECURITY & AUTHENTICATION
  password: {
    data: 'MySecurePass123!',
    selectors: [
      'password',
      'pass',
      'pwd',
      'passwd',
      'user_password',
      'userpassword',
      'user_pass',
      'ad_passcode',
      'adpasscode',
      'adPasscode',
      'passcode',
      'pin'
    ]
  },

  // ADDITIONAL FIELDS
  linkURL: {
    data: 'https://example.com',
    selectors: [
      'link_url',
      'linkurl',
      'link-url',
      'linkURL',
      'url',
      'link',
      'product_url',
      'producturl',
      'item_url',
      'itemurl',
      'external_link',
      'externallink',
      'redirect_url',
      'related_link'
    ]
  }
};

// Export for use in extension
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FIELD_MAPPINGS };
}
