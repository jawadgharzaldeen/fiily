# Example Field Mappings for Storage Manager

Copy and paste these into your Storage Manager → Field Mappings tab

## 🌍 Location Fields

```json
{
  "countryId": "US",
  "country": "United States",
  "regionId": "California",
  "state": "California",
  "cityId": "Los Angeles",
  "city": "Los Angeles",
  "zip": "90001",
  "zipCode": "90001",
  "postalCode": "90001"
}
```

## 📧 Contact Information

```json
{
  "name": "John Doe",
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "phone": "(555) 123-4567",
  "phoneNumber": "(555) 123-4567",
  "mobile": "(555) 987-6543"
}
```

## 🏠 Address Fields

```json
{
  "address": "123 Main Street",
  "address1": "123 Main Street",
  "address2": "Apt 4B",
  "street": "123 Main Street",
  "streetAddress": "123 Main Street",
  "suite": "Apt 4B",
  "apartment": "Apt 4B"
}
```

## 💼 Business Information

```json
{
  "company": "Acme Corporation",
  "companyName": "Acme Corporation",
  "businessName": "Acme Corporation",
  "website": "https://www.example.com",
  "url": "https://www.example.com"
}
```

## 📝 Listing/Form Specific (from your example form)

```json
{
  "catId": "130",
  "title": "Professional Legal Services",
  "description": "Experienced injury lawyer providing professional legal services across California.",
  "price": "0",
  "currency": "USD"
}
```

## 🎯 Complete Example for "Publish a listing" Form

All fields combined:

```json
{
  "catId": "130",
  "title": "Professional Legal Services - California",
  "description": "Experienced injury lawyer with 15+ years of practice. Serving Los Angeles and surrounding areas. Free consultation available.",
  "price": "0",
  "currency": "USD",
  "countryId": "US",
  "regionId": "California",
  "cityId": "Los Angeles",
  "name": "John Doe",
  "email": "john.doe@example.com",
  "phone": "(555) 123-4567",
  "address": "123 Main Street, Apt 4B",
  "zip": "90001"
}
```

## 📋 How to Use

### Method 1: Add Individual Fields
1. Open Storage Manager
2. Go to "Field Mappings" tab
3. Enter field name (e.g., `regionId`)
4. Enter value (e.g., `California`)
5. Click "Add Mapping"
6. Repeat for each field
7. Click "Save All Mappings"

### Method 2: Bulk Import (if supported)
1. Copy the JSON above
2. Open Storage Manager
3. Use import feature (if available)
4. Or manually add each field

## ⚙️ Field Name Variations

The extension detects multiple variations:

### State/Region:
- `regionId`, `region`, `state`, `stateId`
- Any field with `id*="region"` or `id*="state"`

### City:
- `cityId`, `city`, `town`, `townId`
- Any field with `id*="city"`

### ZIP Code:
- `zip`, `zipCode`, `postalCode`, `postal_code`

### Phone:
- `phone`, `phoneNumber`, `telephone`, `tel`, `mobile`

### Email:
- `email`, `emailAddress`, `email_address`

## 🔍 Finding Field Names

1. Right-click on the field → "Inspect"
2. Look for:
   - `name="..."` attribute
   - `id="..."` attribute
3. Use that value in Field Mappings


Example:
```html
<input name="firstName" id="fname" type="text">
```
Use field name: `firstName` or `fname`

## 💡 Pro Tips

### For Testing:
```javascript
// Console command to test specific field
document.querySelector('#firstName').value = 'John';
document.querySelector('#firstName').dispatchEvent(new Event('input'));
```

### For Debugging:
- Open browser console (F12)
- Look for form automation messages
- Check which fields were detected and filled

---

**Ready to use!** Add these mappings to your Storage Manager and start auto-filling forms! 🚀
