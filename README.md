# Tork AI Governance

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![VS Code](https://img.shields.io/badge/VS%20Code-1.85%2B-blue)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Real-time AI governance, PII detection, and policy validation for AI-powered applications.

![Tork VS Code Extension](resources/icon.png)

## Features

### Real-time PII Detection

Automatically detect 14+ types of personally identifiable information as you code:

- **High Severity (Errors)**
  - Social Security Numbers (SSN)
  - Credit Card Numbers
  - AWS Access Keys & Secret Keys
  - API Keys and Secrets
  - Private Keys (RSA, EC, DSA)
  - JWT Tokens
  - GitHub Personal Access Tokens
  - Slack Tokens
  - Stripe Secret Keys
  - Google API Keys

- **Medium Severity (Warnings)**
  - Email Addresses
  - Phone Numbers

- **Low Severity (Info)**
  - IP Addresses

### Governance Score

See your code's governance health at a glance with the status bar indicator:

- **Green (80-100)**: Code is clean and compliant
- **Yellow (50-79)**: Some issues detected, review recommended
- **Red (0-49)**: Critical issues found, action required

### Quick Fixes

Use VS Code's quick fix feature (Cmd/Ctrl + .) to:
- **Mask** sensitive data (e.g., `123-45-6789` → `12*****89`)
- **Redact** with placeholders (e.g., `[SSN_REDACTED]`)
- **Replace** with environment variables

### Detailed Reports

Generate comprehensive governance reports with:
- Overall governance score
- Detailed breakdown of all issues
- Location and severity information
- Actionable recommendations

### Policy Validation

Validate Tork policy files (YAML/JSON) to ensure correct syntax and structure.

## Installation

### From VS Code Marketplace

1. Open VS Code
2. Go to Extensions (Cmd+Shift+X)
3. Search for "Tork AI Governance"
4. Click Install

### From VSIX File

1. Download the `.vsix` file from [Releases](https://github.com/torkjacobs/tork-vscode/releases)
2. Open VS Code
3. Go to Extensions (Cmd+Shift+X)
4. Click "..." menu → "Install from VSIX..."
5. Select the downloaded file

## Quick Start

1. **Install the extension**
2. **Open any code file**
3. **Press `Cmd+Shift+T`** (Mac) or `Ctrl+Shift+T` (Windows/Linux) to scan
4. **View issues** in the Problems panel
5. **Click the status bar** to see the full report

## Commands

| Command | Shortcut | Description |
|---------|----------|-------------|
| `Tork: Scan Current File` | `Cmd+Shift+T` | Scan the active file for PII |
| `Tork: Evaluate Selection` | - | Scan selected text only |
| `Tork: Show Governance Report` | - | Open detailed report in side panel |
| `Tork: Configure API Key` | - | Set up Tork cloud API access |
| `Tork: Validate Policy` | - | Validate a Tork policy file |

## Configuration

Open VS Code Settings and search for "Tork" to configure:

| Setting | Default | Description |
|---------|---------|-------------|
| `tork.apiKey` | `""` | Your Tork API key for cloud features |
| `tork.autoScanOnSave` | `true` | Scan files automatically when saved |
| `tork.autoScanOnType` | `false` | Scan as you type (impacts performance) |
| `tork.serverUrl` | `https://api.tork.network` | Tork API server URL |
| `tork.enableStatusBar` | `true` | Show governance score in status bar |
| `tork.piiSeverity` | `warning` | Default severity for PII diagnostics |

## API Integration

For enhanced features, configure your Tork API key:

1. Sign up at [tork.network](https://tork.network)
2. Generate an API key in the dashboard
3. Run "Tork: Configure API Key" command
4. Enter your API key

With an API key, you get:
- Cloud-based policy evaluation
- Team policy synchronization
- Advanced compliance checks
- Audit logging

## Context Menu

Right-click in any editor to access:
- **Tork: Scan Current File** - Scan the entire file
- **Tork: Evaluate Selection** - Scan only selected text (when text is selected)

## Supported Languages

Tork works with all text-based files, but is especially useful for:
- JavaScript / TypeScript
- Python
- JSON / YAML configuration files
- Environment files
- Any file containing sensitive data

## Example

```typescript
// This code will trigger Tork warnings:
const config = {
  ssn: "123-45-6789",           // ⚠️ SSN detected
  email: "user@example.com",     // ⚠️ Email detected
  apiKey: "sk-1234567890abcdef"  // ⚠️ API Key detected
};

// Tork quick fix can transform to:
const config = {
  ssn: process.env.USER_SSN,
  email: process.env.USER_EMAIL,
  apiKey: process.env.API_KEY
};
```

## Privacy

- **Local-first**: All PII detection runs locally in your VS Code
- **No data sent**: Without an API key, no code leaves your machine
- **Opt-in cloud**: Cloud features require explicit API key configuration

## Troubleshooting

### Extension not activating?
- Ensure VS Code version is 1.85.0 or higher
- Check the Output panel (View → Output → Tork) for errors

### Status bar not showing?
- Check that `tork.enableStatusBar` is `true` in settings
- Reload VS Code window (Cmd+Shift+P → "Reload Window")

### False positives?
- Some patterns may match non-sensitive data
- Use `.torkignore` file to exclude specific patterns (coming soon)

## Contributing

Contributions are welcome! Please see our [Contributing Guide](https://github.com/torkjacobs/tork-vscode/blob/main/CONTRIBUTING.md).

## License

MIT License - see [LICENSE](LICENSE) for details.

## Links

- [Tork Website](https://tork.network)
- [Documentation](https://tork.network/docs)
- [GitHub Repository](https://github.com/torkjacobs/tork-vscode)
- [Report Issues](https://github.com/torkjacobs/tork-vscode/issues)

---

Made with ❤️ by [Tork Network](https://tork.network)
