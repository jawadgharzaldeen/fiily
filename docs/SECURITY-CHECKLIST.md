# Security Checklist

**Version**: 1.0  
**Last Updated**: October 19, 2025  
**Related Issue**: #13 - XSS Protection Hardening

## Purpose

This checklist ensures that security best practices are followed during development, code review, and deployment of the Form Auto-Filler Chrome Extension.

---

## Table of Contents

1. [Pre-Commit Security Checks](#pre-commit-security-checks)
2. [Code Review Security Checklist](#code-review-security-checklist)
3. [Input Validation Checklist](#input-validation-checklist)
4. [XSS Prevention Checklist](#xss-prevention-checklist)
5. [Security Testing Checklist](#security-testing-checklist)
6. [Deployment Security Checklist](#deployment-security-checklist)
7. [Quarterly Security Audit](#quarterly-security-audit)

---

## 1. Pre-Commit Security Checks

Run these checks before committing code:

### Automated Checks (Pre-Commit Hook)

- [ ] **Linting passes**: `npm run lint` shows 0 errors
- [ ] **All tests pass**: `npm test` shows 128/128 passing
- [ ] **No console errors**: Check browser console for errors
- [ ] **Formatting applied**: `npm run format:check` passes

### Manual Security Checks

- [ ] **No hardcoded secrets**: Check for API keys, passwords, tokens
- [ ] **No eval() usage**: Search for `eval(`, `Function(`, `setTimeout(string`
- [ ] **No unsafe innerHTML**: Check innerHTML assignments with user data
- [ ] **Input sanitization**: All user inputs use InputSanitizer
- [ ] **URL validation**: All URLs use `sanitizeURL()` method
- [ ] **Message validation**: Runtime messages use MessageValidator
- [ ] **Error handling**: Try-catch blocks around risky operations

### Quick Commands

```bash
# Run all checks
npm run lint && npm test

# Search for security issues
git diff --staged | Select-String -Pattern "eval\(|innerHTML\s*=|Function\(|setTimeout\(['\"]"

# Check for hardcoded secrets
git diff --staged | Select-String -Pattern "password|apikey|secret|token" -CaseSensitive
```

---

## 2. Code Review Security Checklist

Use this checklist when reviewing pull requests:

### General Security

- [ ] **No new permissions added** without justification
- [ ] **CSP not weakened** (no 'unsafe-inline', 'unsafe-eval')
- [ ] **Error messages safe** (no sensitive data exposed)
- [ ] **Logging safe** (no passwords/tokens logged)

### Input Handling

- [ ] **All user inputs sanitized** using InputSanitizer
- [ ] **Form values sanitized** before filling
- [ ] **Storage data sanitized** before rendering
- [ ] **URL parameters validated** (if applicable)
- [ ] **Message payloads validated** using MessageValidator

### DOM Manipulation

- [ ] **No unsafe innerHTML** with user data
- [ ] **Uses .value or .textContent** for setting content
- [ ] **createElement preferred** over string templates
- [ ] **Event listeners safe** (no user data in event handlers)

### API Usage

- [ ] **chrome.storage** operations wrapped in try-catch
- [ ] **Message sender validated** (sender.id check)
- [ ] **Callback errors handled** properly
- [ ] **Promises have .catch()** handlers

### Dependencies

- [ ] **No new external dependencies** without security review
- [ ] **DOMPurify version pinned** (no automatic updates)
- [ ] **npm audit** shows no high/critical vulnerabilities

### Testing

- [ ] **Security tests added** for new features
- [ ] **Attack scenarios tested** (XSS, injection)
- [ ] **Edge cases covered** (null, undefined, empty string)
- [ ] **Test coverage maintained** (>90%)

---

## 3. Input Validation Checklist

Apply this checklist to all user input handling code:

### Identify Input Sources

- [ ] Form field values
- [ ] Configuration data (storage)
- [ ] Message passing payloads
- [ ] URL parameters
- [ ] File uploads
- [ ] External API responses

### Validation Rules

- [ ] **Type validation**: Confirm expected data type
- [ ] **Length validation**: Enforce reasonable limits
- [ ] **Format validation**: Regex patterns for structured data
- [ ] **Whitelist validation**: Allow only known-good values
- [ ] **Sanitization**: Remove/escape dangerous characters

### Implementation Pattern

```javascript
// ✅ GOOD: Validate and sanitize
async fillField(element, value, options = {}) {
  // 1. Type check
  if (typeof value !== 'string') {
    throw new TypeError('Value must be a string');
  }
  
  // 2. Length check
  if (value.length > 10000) {
    throw new RangeError('Value too long');
  }
  
  // 3. Sanitize
  const sanitizedValue = this.inputSanitizer
    ? this.inputSanitizer.sanitizeText(value)
    : value;
  
  // 4. Safe assignment
  element.value = sanitizedValue;
}

// ❌ BAD: No validation or sanitization
element.innerHTML = userInput; // NEVER DO THIS
```

### Testing Input Validation

- [ ] **Test with null/undefined**: Ensure no crashes
- [ ] **Test with empty string**: Ensure proper handling
- [ ] **Test with very long string**: Check length limits
- [ ] **Test with XSS payloads**: Ensure sanitization works
- [ ] **Test with special characters**: Ensure proper escaping

---

## 4. XSS Prevention Checklist

Follow these rules to prevent XSS vulnerabilities:

### Golden Rules

1. **NEVER trust user input**
2. **ALWAYS sanitize before rendering**
3. **USE safe DOM APIs** (.value, .textContent, createElement)
4. **AVOID innerHTML** with user data
5. **VALIDATE URLs** before setting src/href

### Sanitization Requirements

- [ ] **Text content**: Use `InputSanitizer.sanitizeText()`
- [ ] **HTML content**: Use `InputSanitizer.sanitizeHTML()` (currently strips all)
- [ ] **URLs**: Use `InputSanitizer.sanitizeURL()`
- [ ] **Before storage**: Sanitize before saving to chrome.storage
- [ ] **After storage**: Sanitize after reading from chrome.storage
- [ ] **Message payloads**: Sanitize message data before use

### Safe Coding Patterns

```javascript
// ✅ SAFE: Using .value property
element.value = sanitizedValue;

// ✅ SAFE: Using .textContent
element.textContent = sanitizedValue;

// ✅ SAFE: Using createElement
const div = document.createElement('div');
div.textContent = sanitizedValue;
parent.appendChild(div);

// ❌ UNSAFE: innerHTML with user data
element.innerHTML = userInput; // XSS vulnerability!

// ❌ UNSAFE: Template literals in innerHTML
element.innerHTML = `<div>${userInput}</div>`; // XSS vulnerability!

// ❌ UNSAFE: Event handlers with user data
element.setAttribute('onclick', userInput); // XSS vulnerability!
```

### URL Handling

```javascript
// ✅ SAFE: Validate protocol
const safeUrl = this.inputSanitizer.sanitizeURL(userProvidedUrl);
if (safeUrl) {
  element.href = safeUrl;
}

// ❌ UNSAFE: Direct assignment
element.href = userProvidedUrl; // javascript: protocol vulnerability!
```

### Common XSS Attack Vectors

Test your code against these attack patterns:

- [ ] `<script>alert(1)</script>` - Basic script injection
- [ ] `<img src=x onerror="alert(1)">` - Event handler injection
- [ ] `javascript:alert(1)` - JavaScript protocol
- [ ] `data:text/html,<script>alert(1)</script>` - Data URI
- [ ] `<iframe src="javascript:alert(1)">` - Frame injection
- [ ] `<svg onload="alert(1)">` - SVG injection
- [ ] `<scr<script>ipt>alert(1)</script>` - Nested tag bypass
- [ ] `<ScRiPt>alert(1)</ScRiPt>` - Mixed case bypass

---

## 5. Security Testing Checklist

Ensure comprehensive security test coverage:

### Test Categories

- [ ] **XSS attack tests** (script injection, event handlers)
- [ ] **Input validation tests** (null, undefined, long strings)
- [ ] **Sanitization tests** (verify DOMPurify removes threats)
- [ ] **URL validation tests** (dangerous protocols blocked)
- [ ] **Message validation tests** (invalid messages rejected)
- [ ] **Permission tests** (unauthorized access prevented)
- [ ] **Error handling tests** (no sensitive data in errors)

### Test Coverage Goals

- [ ] **Overall coverage**: >90%
- [ ] **Security-critical code**: 100%
- [ ] **Input handling**: 100%
- [ ] **Sanitization methods**: 100%
- [ ] **Message handlers**: 100%

### Running Security Tests

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific security test suite
npm test -- xss-protection.test.js

# Check coverage report
npm test -- --coverage --coverageReporters=text-summary
```

### Manual Testing

- [ ] **Test in incognito mode**: No cached data
- [ ] **Test with malicious website**: See docs/ex.html
- [ ] **Test with real forms**: Various websites
- [ ] **Test error scenarios**: Network errors, invalid data
- [ ] **Test performance**: Large forms, many fields
- [ ] **Test multi-tab scenarios**: Race conditions

---

## 6. Deployment Security Checklist

Complete these checks before publishing to Chrome Web Store:

### Pre-Deployment

- [ ] **All tests passing**: 128/128 tests green
- [ ] **Linting passing**: 0 errors
- [ ] **Security audit complete**: No critical issues
- [ ] **npm audit clean**: No high/critical vulnerabilities
- [ ] **Version bumped**: package.json and manifest.json match
- [ ] **Changelog updated**: RELEASE-NOTES updated

### Manifest Validation

- [ ] **Manifest version**: Using Manifest V3
- [ ] **Permissions minimal**: Only necessary permissions
- [ ] **CSP configured**: No 'unsafe-inline' or 'unsafe-eval'
- [ ] **host_permissions**: Only required domains (if any)
- [ ] **web_accessible_resources**: Minimal exposure
- [ ] **update_url**: Not present (Chrome Web Store handles updates)

### Content Security Policy

```json
{
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'"
  }
}
```

Verify:
- [ ] **script-src 'self'**: Only extension scripts allowed
- [ ] **No 'unsafe-inline'**: Inline scripts blocked
- [ ] **No 'unsafe-eval'**: eval() blocked
- [ ] **No external CDNs**: All resources bundled

### File Review

- [ ] **No debug code**: Remove console.log, debugger statements
- [ ] **No test files**: Exclude __tests__ from package
- [ ] **No sensitive data**: No API keys, passwords, tokens
- [ ] **No commented code**: Remove unused code
- [ ] **Documentation current**: README and docs up to date

### Build Process

```bash
# Clean build
npm run lint:fix
npm run format
npm test
npm audit

# Create package
# (Exclude: __tests__, node_modules, .git, docs, archive)
```

### Post-Deployment

- [ ] **Test installed extension**: Install from .zip
- [ ] **Verify functionality**: Core features work
- [ ] **Check permissions**: Confirm only requested permissions active
- [ ] **Monitor errors**: Check for error reports
- [ ] **Review ratings**: Address user feedback

---

## 7. Quarterly Security Audit

Perform a comprehensive security audit every 3 months:

### Dependency Audit

- [ ] **Run npm audit**: Check for known vulnerabilities
- [ ] **Update DOMPurify**: Check for security updates
- [ ] **Review dependencies**: Justify all dependencies
- [ ] **Check for abandonware**: Ensure dependencies maintained

```bash
npm audit
npm outdated
npm audit fix  # Only if safe
```

### Code Audit

- [ ] **Search for eval()**: `git grep "eval("`
- [ ] **Search for innerHTML**: `git grep "innerHTML.*="`
- [ ] **Search for Function()**: `git grep "Function("`
- [ ] **Search for setTimeout(string)**: `git grep 'setTimeout.*["\x60]'`
- [ ] **Review new files**: Security review of new code
- [ ] **Check permissions**: Confirm still minimal

### Security Testing

- [ ] **Run full test suite**: All 128+ tests passing
- [ ] **Manual XSS testing**: Test attack vectors manually
- [ ] **Penetration testing**: Use browser security tools
- [ ] **Chrome DevTools audit**: Run Lighthouse security audit

### Documentation Review

- [ ] **Update XSS-SECURITY-AUDIT.md**: Reflect current state
- [ ] **Update SECURITY-CHECKLIST.md**: Add new items
- [ ] **Review CODING-CONVENTIONS.md**: Update security section
- [ ] **Check TODO comments**: Address security TODOs

### Compliance Check

- [ ] **Chrome Web Store policies**: Review latest policies
- [ ] **OWASP guidelines**: Confirm compliance
- [ ] **Privacy policy**: Update if data handling changed
- [ ] **Permissions**: Justify all requested permissions

### Report Creation

- [ ] **Security audit report**: Document findings
- [ ] **Risk assessment**: Identify new risks
- [ ] **Action items**: Create issues for improvements
- [ ] **Communication**: Share results with team/users

---

## Quick Reference: Common Security Issues

### Issue: XSS via innerHTML

**Symptoms**: User input rendered as HTML, scripts execute  
**Detection**: Search for `innerHTML =` with user data  
**Fix**: Use `.textContent` or sanitize with DOMPurify

```javascript
// ❌ BAD
element.innerHTML = userInput;

// ✅ GOOD
element.textContent = userInput;
// OR
element.innerHTML = DOMPurify.sanitize(userInput);
```

### Issue: JavaScript Protocol Injection

**Symptoms**: Links execute JavaScript instead of navigating  
**Detection**: Links with `javascript:` protocol  
**Fix**: Validate URLs with `sanitizeURL()`

```javascript
// ❌ BAD
element.href = userInput;

// ✅ GOOD
const safeUrl = inputSanitizer.sanitizeURL(userInput);
if (safeUrl) element.href = safeUrl;
```

### Issue: Event Handler Injection

**Symptoms**: Event handlers contain user input  
**Detection**: `setAttribute('onclick', ...)` with user data  
**Fix**: Use `addEventListener()` instead

```javascript
// ❌ BAD
element.setAttribute('onclick', userInput);

// ✅ GOOD
element.addEventListener('click', () => {
  // Safe handler
});
```

### Issue: eval() Usage

**Symptoms**: Dynamic code execution  
**Detection**: Search for `eval(`, `Function(`, `setTimeout(string`  
**Fix**: Avoid eval(), use JSON.parse() for data

```javascript
// ❌ BAD
eval(userInput);
new Function(userInput)();
setTimeout(userInput, 1000);

// ✅ GOOD
JSON.parse(userInput);
setTimeout(() => { /* safe code */ }, 1000);
```

### Issue: Unvalidated Message Data

**Symptoms**: Messages accepted from any sender  
**Detection**: No sender validation in onMessage  
**Fix**: Use MessageValidator

```javascript
// ❌ BAD
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Process message without validation
});

// ✅ GOOD
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return;
  const validation = messageValidator.validate(message);
  if (!validation.valid) return;
  // Process validated message
});
```

---

## Resources

### Internal Documentation

- **XSS Security Audit**: `docs/XSS-SECURITY-AUDIT.md`
- **Coding Conventions**: `docs/CODING-CONVENTIONS.md`
- **Testing Guide**: `docs/TESTING.md`
- **Input Sanitizer**: `input-sanitizer.js`
- **Message Validator**: `message-validator.js`

### External Resources

- **OWASP XSS Prevention**: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- **Chrome Extension Security**: https://developer.chrome.com/docs/extensions/mv3/security/
- **DOMPurify Documentation**: https://github.com/cure53/DOMPurify
- **CSP Reference**: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP

---

**Last Updated**: October 19, 2025  
**Maintained By**: Development Team  
**Review Frequency**: Quarterly (every 3 months)
