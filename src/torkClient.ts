import * as vscode from 'vscode';
import * as https from 'https';
import * as http from 'http';

export interface EvaluationResult {
  score: number;
  passed: boolean;
  violations: Violation[];
  piiDetected: PIIDetection[];
  recommendations: string[];
}

export interface Violation {
  rule: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  location?: {
    start: number;
    end: number;
  };
}

export interface PIIDetection {
  type: string;
  value: string;
  masked: string;
  start: number;
  end: number;
}

export interface PolicyValidationResult {
  valid: boolean;
  errors: PolicyError[];
  warnings: PolicyWarning[];
}

export interface PolicyError {
  path: string;
  message: string;
  line?: number;
}

export interface PolicyWarning {
  path: string;
  message: string;
  suggestion?: string;
}

export class TorkClient {
  private apiKey: string = '';
  private serverUrl: string = 'https://api.tork.network';

  constructor() {
    this.loadConfiguration();
  }

  public loadConfiguration(): void {
    const config = vscode.workspace.getConfiguration('tork');
    this.apiKey = config.get<string>('apiKey', '');
    this.serverUrl = config.get<string>('serverUrl', 'https://api.tork.network');
  }

  public isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  public async evaluate(text: string, options?: { policy?: string }): Promise<EvaluationResult> {
    if (!this.isConfigured()) {
      // Return local-only evaluation if not configured
      return this.localEvaluate(text);
    }

    try {
      const response = await this.request('/v1/evaluate', 'POST', {
        text,
        policy: options?.policy
      });

      return response as EvaluationResult;
    } catch (error) {
      // Fall back to local evaluation on error
      console.error('Tork API error, falling back to local evaluation:', error);
      return this.localEvaluate(text);
    }
  }

  public async validatePolicy(policyContent: string, format: 'yaml' | 'json'): Promise<PolicyValidationResult> {
    if (!this.isConfigured()) {
      return this.localValidatePolicy(policyContent, format);
    }

    try {
      const response = await this.request('/v1/policies/validate', 'POST', {
        content: policyContent,
        format
      });

      return response as PolicyValidationResult;
    } catch (error) {
      console.error('Tork API error, falling back to local validation:', error);
      return this.localValidatePolicy(policyContent, format);
    }
  }

  private localEvaluate(text: string): EvaluationResult {
    // Import PII detector for local evaluation
    const { piiDetector, PIIMatch } = require('./piiDetector');
    const matches = piiDetector.scan(text);
    const score = piiDetector.calculateScore(text);

    const piiDetected: PIIDetection[] = matches.map((m: any) => ({
      type: m.type,
      value: m.value,
      masked: piiDetector.getMaskedValue(m),
      start: m.start,
      end: m.end
    }));

    const violations: Violation[] = matches
      .filter((m: any) => m.severity === 'error')
      .map((m: any) => ({
        rule: `pii-${m.type.toLowerCase().replace(/\s+/g, '-')}`,
        severity: m.severity,
        message: `${m.type} detected in code`,
        location: { start: m.start, end: m.end }
      }));

    const recommendations: string[] = [];
    if (piiDetected.length > 0) {
      recommendations.push('Consider using environment variables for sensitive data');
      recommendations.push('Review detected PII and mask or remove before committing');
    }

    return {
      score,
      passed: score >= 80,
      violations,
      piiDetected,
      recommendations
    };
  }

  private localValidatePolicy(content: string, format: 'yaml' | 'json'): PolicyValidationResult {
    const errors: PolicyError[] = [];
    const warnings: PolicyWarning[] = [];

    try {
      if (format === 'json') {
        JSON.parse(content);
      } else {
        // Basic YAML validation - just check for common issues
        if (!content.includes(':')) {
          errors.push({ path: '', message: 'Invalid YAML: no key-value pairs found' });
        }
      }
    } catch (e: any) {
      errors.push({ path: '', message: `Parse error: ${e.message}` });
    }

    // Check for required fields
    if (!content.includes('name')) {
      warnings.push({ path: 'name', message: 'Policy should have a name field', suggestion: 'Add a descriptive name for your policy' });
    }

    if (!content.includes('rules') && !content.includes('actions')) {
      warnings.push({ path: 'rules', message: 'Policy should define rules or actions', suggestion: 'Add rules to define governance behavior' });
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  private request(path: string, method: string, body?: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const url = new URL(path, this.serverUrl);
      const isHttps = url.protocol === 'https:';
      const lib = isHttps ? https : http;

      const options = {
        hostname: url.hostname,
        port: url.port || (isHttps ? 443 : 80),
        path: url.pathname,
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'User-Agent': 'Tork-VSCode/1.0.0'
        }
      };

      const req = lib.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
              resolve(parsed);
            } else {
              reject(new Error(parsed.message || `HTTP ${res.statusCode}`));
            }
          } catch (e) {
            reject(new Error('Invalid JSON response'));
          }
        });
      });

      req.on('error', reject);

      if (body) {
        req.write(JSON.stringify(body));
      }

      req.end();
    });
  }
}

export const torkClient = new TorkClient();
