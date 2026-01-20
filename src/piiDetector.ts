import * as vscode from 'vscode';

export interface PIIMatch {
  type: string;
  value: string;
  start: number;
  end: number;
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'info';
}

export interface PIIPattern {
  name: string;
  pattern: RegExp;
  severity: 'error' | 'warning' | 'info';
  description: string;
}

export const PII_PATTERNS: PIIPattern[] = [
  {
    name: 'SSN',
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g,
    severity: 'error',
    description: 'Social Security Number detected'
  },
  {
    name: 'Credit Card',
    pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    severity: 'error',
    description: 'Credit card number detected'
  },
  {
    name: 'Email',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    severity: 'warning',
    description: 'Email address detected'
  },
  {
    name: 'Phone',
    pattern: /\b(\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
    severity: 'warning',
    description: 'Phone number detected'
  },
  {
    name: 'IP Address',
    pattern: /\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g,
    severity: 'info',
    description: 'IP address detected'
  },
  {
    name: 'AWS Access Key',
    pattern: /AKIA[0-9A-Z]{16}/g,
    severity: 'error',
    description: 'AWS Access Key ID detected'
  },
  {
    name: 'AWS Secret Key',
    pattern: /(?<![A-Za-z0-9/+=])[A-Za-z0-9/+=]{40}(?![A-Za-z0-9/+=])/g,
    severity: 'error',
    description: 'Potential AWS Secret Key detected'
  },
  {
    name: 'API Key',
    pattern: /(['"]?(?:api[_-]?key|apikey|secret[_-]?key)['"]?\s*[:=]\s*['"][^'"]{20,}['"])/gi,
    severity: 'error',
    description: 'API key or secret detected in code'
  },
  {
    name: 'Private Key',
    pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
    severity: 'error',
    description: 'Private key header detected'
  },
  {
    name: 'JWT Token',
    pattern: /eyJ[A-Za-z0-9-_]+\.eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_.+/=]*/g,
    severity: 'error',
    description: 'JWT token detected'
  },
  {
    name: 'GitHub Token',
    pattern: /gh[pousr]_[A-Za-z0-9_]{36,}/g,
    severity: 'error',
    description: 'GitHub personal access token detected'
  },
  {
    name: 'Slack Token',
    pattern: /xox[baprs]-[0-9]{10,13}-[0-9]{10,13}[a-zA-Z0-9-]*/g,
    severity: 'error',
    description: 'Slack token detected'
  },
  {
    name: 'Stripe Key',
    pattern: /sk_(?:live|test)_[0-9a-zA-Z]{24,}/g,
    severity: 'error',
    description: 'Stripe secret key detected'
  },
  {
    name: 'Google API Key',
    pattern: /AIza[0-9A-Za-z-_]{35}/g,
    severity: 'error',
    description: 'Google API key detected'
  }
];

export class PIIDetector {
  private patterns: PIIPattern[];

  constructor() {
    this.patterns = PII_PATTERNS;
  }

  public scan(text: string): PIIMatch[] {
    const matches: PIIMatch[] = [];
    const lines = text.split('\n');

    for (const patternDef of this.patterns) {
      // Reset regex lastIndex
      const regex = new RegExp(patternDef.pattern.source, patternDef.pattern.flags);
      let match;

      while ((match = regex.exec(text)) !== null) {
        // Calculate line and column
        const beforeMatch = text.substring(0, match.index);
        const linesBefore = beforeMatch.split('\n');
        const line = linesBefore.length - 1;
        const column = linesBefore[linesBefore.length - 1].length;

        matches.push({
          type: patternDef.name,
          value: match[0],
          start: match.index,
          end: match.index + match[0].length,
          line,
          column,
          severity: patternDef.severity
        });
      }
    }

    // Sort by position
    matches.sort((a, b) => a.start - b.start);

    return matches;
  }

  public calculateScore(text: string): number {
    const matches = this.scan(text);

    if (matches.length === 0) {
      return 100;
    }

    // Deduct points based on severity
    let deduction = 0;
    for (const match of matches) {
      switch (match.severity) {
        case 'error':
          deduction += 15;
          break;
        case 'warning':
          deduction += 5;
          break;
        case 'info':
          deduction += 2;
          break;
      }
    }

    return Math.max(0, 100 - deduction);
  }

  public getMaskedValue(match: PIIMatch): string {
    const value = match.value;
    if (value.length <= 4) {
      return '*'.repeat(value.length);
    }
    return value.substring(0, 2) + '*'.repeat(value.length - 4) + value.substring(value.length - 2);
  }

  public getRedactedValue(match: PIIMatch): string {
    return `[${match.type}_REDACTED]`;
  }
}

export const piiDetector = new PIIDetector();
