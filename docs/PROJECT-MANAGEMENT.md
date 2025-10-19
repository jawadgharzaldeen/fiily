# Project Management Guide

**Last Updated:** October 19, 2025

---

## Table of Contents
- [Overview](#overview)
- [Backlog Management](#backlog-management)
- [Sprint Planning](#sprint-planning)
- [Issue Tracking](#issue-tracking)
- [Definition of Done](#definition-of-done)
- [Code Review Process](#code-review-process)
- [Release Process](#release-process)
- [Team Workflow](#team-workflow)

---

## Overview

This project uses an Agile methodology with 2-week sprints to manage the comprehensive refactor and enhancement of the Universal Form Auto-Filler extension.

### Key Metrics
- **Total Backlog:** 48 issues
- **Total Story Points:** 264
- **Sprint Length:** 2 weeks
- **Target Velocity:** 8-12 story points per sprint
- **Estimated Timeline:** 16-20 weeks

---

## Backlog Management

### Backlog Location
- **Master Backlog:** `BACKLOG.md` (comprehensive list of all 48 issues)
- **GitHub Issues:** Create issues from backlog for active work
- **Project Board:** Use GitHub Projects for sprint planning

### Priority Levels

#### Critical (16 points)
Issues that **must** be addressed immediately. They represent:
- Security vulnerabilities (XSS protection)
- Data corruption risks (race conditions)
- Severe performance issues (800ms-2s delays)

**Action:** Pull into Sprint 1, drop other work if needed.

#### High (23 points)
Important issues that significantly impact:
- User experience
- Extension stability
- Developer productivity
- Security posture

**Action:** Address in Sprint 2 after Critical items.

#### Medium (53 points)
Valuable improvements that:
- Improve code quality
- Add testing infrastructure
- Enhance user features
- Improve maintainability

**Action:** Schedule for Sprint 3-4.

#### Low (172 points)
Nice-to-have features and optimizations:
- Advanced features (ML detection, API)
- Cross-browser support
- Analytics and tracking
- UI polish

**Action:** Schedule for future sprints after Medium priority completed.

### Story Point Scale

| Points | Complexity | Time Estimate | Examples |
|--------|-----------|---------------|----------|
| 1 | Trivial | 1-2 hours | Documentation update |
| 2 | Simple | 2-4 hours | Remove dead code |
| 3 | Small | 4-8 hours | Add JSDoc comments |
| 5 | Medium | 1-2 days | Integration tests |
| 8 | Large | 3-5 days | TypeScript migration |
| 13 | Very Large | 1-2 weeks | ML field detection |

---

## Sprint Planning

### Sprint Structure

#### Sprint Duration
- **Length:** 2 weeks (10 working days)
- **Planning:** 2 hours at sprint start
- **Daily Standup:** 15 minutes
- **Review:** 1 hour at sprint end
- **Retrospective:** 1 hour at sprint end

#### Sprint Capacity
- **Ideal Velocity:** 10-12 story points per developer
- **Buffer:** Leave 20% capacity for bugs/support
- **Max Velocity:** Don't exceed 15 points to maintain quality

### Sprint 1-2 (Critical Path - 4 weeks)

**Goal:** Eliminate critical security vulnerabilities and performance bottlenecks

**Issues:**
1. ⚡ Performance Optimization - DOM Query Reduction (5 points)
2. 🐛 Race Condition in Storage Controller (3 points)
3. 🔒 XSS Protection via Content Security Policy (8 points)

**Total: 16 points**

**Success Criteria:**
- [ ] Form fill time reduced from 800ms to <100ms
- [ ] Zero race condition errors in automated tests
- [ ] DOMPurify integrated and all inputs sanitized
- [ ] CSP policy configured in manifest.json

### Sprint 3-4 (High Priority - 4 weeks)

**Goal:** Improve stability, error handling, and security hardening

**Issues:**
4. 🐛 Improve Error Handling in FormAutomation (3 points)
5. ⚡ Optimize Storage Access Pattern (5 points)
6. 🔒 Restrict Content Script Permissions (3 points)
7. 🐛 Add Health Check for Background Worker (5 points)
8. 🔒 Add Permission Validation on Message Passing (3 points)
9. ♻️ Refactor to Modular Architecture (8 points)

**Total: 27 points (split across 2 sprints)**

### Sprint 5-8 (Medium Priority - 8 weeks)

**Goal:** Code quality, testing infrastructure, and TypeScript migration

**Issues:** 10-23 (see BACKLOG.md)
**Total: 53 points (split across 4 sprints)**

---

## Issue Tracking

### Creating Issues

#### From Backlog
1. Open `BACKLOG.md`
2. Find the issue to work on
3. Copy the issue details
4. Create GitHub issue using appropriate template
5. Add labels, milestone, and epic

#### New Issues
Use GitHub issue templates:
- **Bug Report** - For unexpected behavior
- **Feature Request** - For new functionality
- **Refactor Task** - For technical debt

### Issue Labels

#### Type Labels
- `bug` - Something isn't working
- `enhancement` - New feature or request
- `refactor` - Code improvement without behavior change
- `security` - Security vulnerability or hardening
- `performance` - Performance optimization
- `documentation` - Documentation update

#### Priority Labels
- `priority-critical` - Drop everything
- `priority-high` - Next sprint
- `priority-medium` - Planned work
- `priority-low` - Backlog

#### Epic Labels
- `epic-core-engine` - Form detection and filling logic
- `epic-security` - Security hardening
- `epic-data-layer` - Storage and data management
- `epic-error-handling` - Error handling and recovery
- `epic-code-quality` - Code quality improvements
- `epic-testing` - Testing infrastructure
- `epic-ui-ux` - User interface and experience
- `epic-performance` - Performance optimization

#### Status Labels
- `status-backlog` - Not yet started
- `status-in-progress` - Currently being worked on
- `status-blocked` - Blocked by dependency
- `status-review` - In code review
- `status-testing` - Being tested
- `status-done` - Completed

### Issue Workflow

```
Backlog → In Progress → Review → Testing → Done
   ↓           ↓           ↓         ↓
  Plan     Implement    Review     Test
```

1. **Backlog**: Issue created, not yet started
2. **In Progress**: Developer actively working
3. **Review**: Pull request created, awaiting review
4. **Testing**: Changes deployed to test, being verified
5. **Done**: Merged to main, tested, documented

---

## Definition of Done

An issue is considered "Done" when ALL of the following are complete:

### Code Quality
- [ ] Code follows style guide (ESLint passes)
- [ ] Code is properly formatted (Prettier)
- [ ] No console warnings or errors
- [ ] No TODO comments left in code
- [ ] No dead code or commented-out sections

### Testing
- [ ] Unit tests written (if applicable)
- [ ] Integration tests written (if applicable)
- [ ] All tests pass locally
- [ ] Manual testing completed on test forms
- [ ] Edge cases tested and handled

### Documentation
- [ ] JSDoc comments added to new functions
- [ ] README updated (if user-facing change)
- [ ] CHANGELOG.md updated
- [ ] Code comments explain complex logic
- [ ] Migration guide written (if breaking change)

### Review
- [ ] Pull request created with detailed description
- [ ] Code review completed by peer
- [ ] All review comments addressed
- [ ] Approved by at least one reviewer
- [ ] No merge conflicts

### Verification
- [ ] Changes tested on Chrome (latest)
- [ ] Changes tested on sample forms (docs/ex.html)
- [ ] No regressions in existing functionality
- [ ] Performance impact measured (if relevant)
- [ ] Security implications reviewed

### Release
- [ ] Branch merged to main
- [ ] Version number bumped (if needed)
- [ ] Release notes drafted
- [ ] Extension reloaded and tested in browser

---

## Code Review Process

### Pull Request Guidelines

#### PR Title Format
```
[TYPE] Brief description (#issue-number)

Examples:
[BUG] Fix race condition in storage controller (#2)
[FEATURE] Add keyboard shortcuts for fill actions (#38)
[REFACTOR] Split content.js into modular components (#9)
```

#### PR Description Template
```markdown
## Summary
Brief description of changes

## Related Issue
Closes #XX

## Changes Made
- Change 1
- Change 2
- Change 3

## Testing
How to test these changes:
1. Step 1
2. Step 2
3. Expected result

## Screenshots (if applicable)
Before: [image]
After: [image]

## Performance Impact
- Before: X ms
- After: Y ms
- Improvement: Z%

## Breaking Changes
- [ ] Yes (describe below)
- [x] No

## Checklist
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] ESLint passes
- [ ] Manually tested
- [ ] No console errors
```

### Review Process

1. **Self-Review** (Author)
   - Review your own code first
   - Run all tests locally
   - Check ESLint/Prettier
   - Verify functionality manually

2. **Peer Review** (Reviewer)
   - Check code quality and style
   - Verify logic correctness
   - Look for edge cases
   - Test changes locally
   - Provide constructive feedback

3. **Address Feedback** (Author)
   - Respond to all comments
   - Make requested changes
   - Re-request review

4. **Approval** (Reviewer)
   - Approve PR when satisfied
   - No outstanding concerns

5. **Merge** (Author)
   - Squash and merge (for small PRs)
   - Merge commit (for large features)
   - Delete branch after merge

### Review Checklist

#### Code Quality
- [ ] Follows project conventions
- [ ] No code duplication
- [ ] Functions are small and focused
- [ ] Variable names are descriptive
- [ ] Complex logic is commented

#### Security
- [ ] No XSS vulnerabilities
- [ ] User input is sanitized
- [ ] No hardcoded secrets
- [ ] Permissions are minimal
- [ ] Message passing is validated

#### Performance
- [ ] No unnecessary DOM queries
- [ ] Efficient algorithms used
- [ ] No memory leaks
- [ ] Async operations are optimized
- [ ] Large operations are batched

#### Testing
- [ ] Tests are comprehensive
- [ ] Edge cases are covered
- [ ] Tests are maintainable
- [ ] Mocks are used appropriately
- [ ] Tests run quickly

---

## Release Process

### Version Numbering

Follow Semantic Versioning (MAJOR.MINOR.PATCH):

- **MAJOR** (1.0.0 → 2.0.0): Breaking changes
- **MINOR** (1.0.0 → 1.1.0): New features (backward compatible)
- **PATCH** (1.0.0 → 1.0.1): Bug fixes

### Release Checklist

#### Pre-Release
- [ ] All sprint issues completed
- [ ] All tests passing
- [ ] Code reviewed and merged
- [ ] Documentation updated
- [ ] CHANGELOG.md updated with changes
- [ ] Version bumped in manifest.json

#### Testing
- [ ] Load unpacked extension in Chrome
- [ ] Test on all sample forms (docs/ex.html, docs/usa.html)
- [ ] Test import/export functionality
- [ ] Test storage operations
- [ ] Verify no console errors
- [ ] Check extension popup UI
- [ ] Check options/settings pages

#### Release
- [ ] Create release branch (release/v1.X.X)
- [ ] Build extension package (.zip)
- [ ] Create GitHub release with notes
- [ ] Tag commit (v1.X.X)
- [ ] Upload to Chrome Web Store (when ready)
- [ ] Monitor for issues

#### Post-Release
- [ ] Merge release branch to main
- [ ] Monitor error reports
- [ ] Update project board
- [ ] Plan next sprint

### Release Notes Template

```markdown
# Version 1.X.X - Release Title

**Release Date:** YYYY-MM-DD

## 🎉 Highlights
- Major feature/improvement 1
- Major feature/improvement 2

## ✨ New Features
- Feature 1 (#issue)
- Feature 2 (#issue)

## 🐛 Bug Fixes
- Fix 1 (#issue)
- Fix 2 (#issue)

## ⚡ Performance Improvements
- Improvement 1 (#issue)
- Improvement 2 (#issue)

## 🔒 Security
- Security fix 1 (#issue)

## 📚 Documentation
- Doc update 1
- Doc update 2

## 🔧 Internal Changes
- Refactor 1 (#issue)
- Refactor 2 (#issue)

## 🚨 Breaking Changes
- Breaking change 1 (migration guide: link)

## 📦 Dependencies
- Updated dependency X to vY.Z
- Added dependency A at vB.C

## 🙏 Contributors
- @username1
- @username2
```

---

## Team Workflow

### Daily Workflow

#### Morning
1. Check GitHub notifications
2. Review assigned issues
3. Update issue status
4. Daily standup (if team)

#### During Work
1. Create feature branch from main
2. Make focused commits
3. Write tests as you go
4. Push commits regularly
5. Update issue with progress

#### Before EOD
1. Push all changes
2. Update issue comments
3. Create PR if ready for review
4. Plan next day's work

### Branch Naming

```
type/issue-number-short-description

Examples:
feature/38-keyboard-shortcuts
bugfix/2-race-condition-storage
refactor/9-modular-architecture
hotfix/critical-xss-vulnerability
```

### Commit Messages

Follow Conventional Commits:

```
type(scope): subject

body (optional)

footer (optional)

Examples:
feat(popup): add keyboard shortcuts for fill actions

- Add Ctrl+Shift+F for fill form
- Add Ctrl+Shift+S for scan
- Add settings page for customization

Closes #38

fix(storage): prevent race condition in concurrent loads

Add promise queue to ensure sequential processing
of storage operations.

Closes #2

refactor(content): split FormAutomation into modules

- Create FormDetector module
- Create FieldFiller module
- Create EventHandler module
- Update manifest for ES6 modules

Closes #9
```

### Communication

#### Issue Comments
- Use `@mentions` to notify team members
- Update progress regularly
- Ask questions early
- Share blockers immediately

#### Pull Request Reviews
- Be constructive and specific
- Suggest improvements, don't demand
- Approve when satisfied
- Use GitHub's suggestion feature

#### Sprint Ceremonies
- **Planning**: Commit to sprint goals together
- **Daily Standup**: Share progress and blockers
- **Review**: Demo completed work
- **Retrospective**: Discuss what went well/poorly

---

## Tools & Resources

### Project Management
- **GitHub Projects**: Sprint board and backlog
- **GitHub Issues**: Issue tracking
- **GitHub Milestones**: Sprint milestones

### Development
- **VS Code**: Primary IDE
- **Chrome DevTools**: Debugging and profiling
- **ESLint + Prettier**: Code quality
- **Jest**: Testing framework

### Documentation
- **BACKLOG.md**: Master issue list
- **README.md**: User guide
- **docs/**: Technical documentation
- **.github/copilot-instructions.md**: AI coding guide

### Communication
- **GitHub Discussions**: Design discussions
- **Issue Comments**: Task-specific communication
- **Pull Request Reviews**: Code feedback

---

## Getting Started

### For New Contributors

1. **Read Documentation**
   - Start with `docs/START-HERE.md`
   - Review `docs/RULES.md`
   - Read `.github/copilot-instructions.md`

2. **Set Up Environment**
   - Clone repository
   - Install dependencies (if any)
   - Load extension in Chrome
   - Test on sample forms

3. **Pick First Issue**
   - Look for `good-first-issue` label
   - Start with Low priority items
   - Ask questions in issue comments

4. **Make First Contribution**
   - Create branch
   - Make small, focused changes
   - Write tests
   - Submit PR

### For Maintainers

1. **Sprint Planning**
   - Review backlog weekly
   - Assign issues to sprints
   - Create milestones
   - Update project board

2. **Code Review**
   - Review PRs within 24 hours
   - Provide constructive feedback
   - Approve or request changes
   - Merge when ready

3. **Release Management**
   - Plan releases at sprint end
   - Follow release checklist
   - Create release notes
   - Monitor post-release

---

## Questions?

- Review documentation in `docs/`
- Check existing issues for similar questions
- Create new issue with question
- Tag maintainers for urgent matters

---

**Last Updated:** October 19, 2025  
**Next Review:** Sprint 1 Planning
