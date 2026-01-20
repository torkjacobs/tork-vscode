# Changelog

All notable changes to the Tork AI Governance VS Code extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-01-20

### Added

- **PII Detection Engine**
  - Real-time detection of 14+ PII types
  - Social Security Numbers (SSN)
  - Credit Card Numbers
  - Email Addresses
  - Phone Numbers
  - IP Addresses
  - AWS Access Keys and Secret Keys
  - Generic API Keys and Secrets
  - Private Keys (RSA, EC, DSA, OpenSSH)
  - JWT Tokens
  - GitHub Personal Access Tokens
  - Slack Tokens
  - Stripe Secret Keys
  - Google API Keys

- **VS Code Integration**
  - Problems panel integration with severity levels
  - Status bar showing governance score (0-100)
  - Color-coded score indicator (green/yellow/red)
  - Context menu actions for quick access
  - Keyboard shortcut (Cmd+Shift+T / Ctrl+Shift+T)

- **Quick Fix Actions**
  - Mask sensitive data in-place
  - Redact with type-specific placeholders
  - Replace with environment variable references

- **Governance Reports**
  - Webview-based detailed reports
  - Score breakdown with issue counts
  - Location and severity information
  - Actionable recommendations

- **Auto-Scan Options**
  - Scan on file save (enabled by default)
  - Scan on type (disabled by default, opt-in)

- **Tork API Integration**
  - Optional cloud-based policy evaluation
  - API key configuration command
  - Fallback to local-only mode when not configured

- **Policy Validation**
  - YAML policy file validation
  - JSON policy file validation
  - Syntax and schema error reporting

### Technical Details

- Minimum VS Code version: 1.85.0
- TypeScript-based implementation
- Local-first architecture (no data sent without API key)
- Debounced real-time scanning for performance

---

## [Unreleased]

### Planned

- `.torkignore` file support for pattern exclusions
- Inline decorations for detected PII
- Workspace-wide scanning
- Git pre-commit hook integration
- Custom PII pattern definitions
- Team policy synchronization
