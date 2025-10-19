#!/usr/bin/env python3
"""
Remove location-related fields from field-mappings files.
Removes: address, address2, city, state, country, zipCode
"""

import json
import re

# Fields to remove
FIELDS_TO_REMOVE = ['address', 'address2', 'city', 'state', 'country', 'zipCode']

def clean_json_file():
    """Remove location fields from JSON file"""
    json_path = r'c:\Users\jawad\Desktop\1\config\field-mappings.json'
    
    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    # Remove location fields
    for field in FIELDS_TO_REMOVE:
        if field in data:
            print(f"Removing '{field}' from JSON")
            del data[field]
    
    # Write back
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Cleaned {json_path}")

def clean_js_file():
    """Remove location fields from JS file"""
    js_path = r'c:\Users\jawad\Desktop\1\field-mappings.js'
    
    with open(js_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Remove each field block using regex
    for field in FIELDS_TO_REMOVE:
        # Pattern to match field definition with all its content
        # Matches: fieldName: { ... },
        pattern = rf'  {field}:\s*\{{[^}}]*\}},?\s*\n'
        content = re.sub(pattern, '', content, flags=re.DOTALL)
        
        # Also remove comment lines about address fields
        if field == 'address':
            content = re.sub(r'  // ADDRESS FIELDS\s*\n', '', content)
    
    # Clean up any double commas or trailing commas before closing brace
    content = re.sub(r',(\s*,)+', ',', content)
    content = re.sub(r',(\s*)\}', r'\1}', content)
    
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"✅ Cleaned {js_path}")

if __name__ == '__main__':
    print("🧹 Removing location fields...")
    clean_json_file()
    clean_js_file()
    print("✅ Done! Location fields removed from both files.")
