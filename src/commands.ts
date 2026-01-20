import * as vscode from 'vscode';
import { piiDetector, PIIMatch } from './piiDetector';
import { torkDiagnostics } from './diagnostics';
import { torkStatusBar } from './statusBar';
import { torkClient } from './torkClient';

export async function scanFile(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('No active file to scan');
    return;
  }

  const document = editor.document;
  const matches = torkDiagnostics.updateDiagnostics(document);
  torkStatusBar.update(document);

  const score = piiDetector.calculateScore(document.getText());

  if (matches.length === 0) {
    vscode.window.showInformationMessage(`Tork: No issues found. Score: ${score}/100`);
  } else {
    const errorCount = matches.filter(m => m.severity === 'error').length;
    const warningCount = matches.filter(m => m.severity === 'warning').length;

    vscode.window.showWarningMessage(
      `Tork: Found ${matches.length} issue(s) - ${errorCount} errors, ${warningCount} warnings. Score: ${score}/100`,
      'Show Details'
    ).then(selection => {
      if (selection === 'Show Details') {
        showReport();
      }
    });
  }
}

export async function evaluateSelection(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('No active editor');
    return;
  }

  const selection = editor.selection;
  if (selection.isEmpty) {
    vscode.window.showWarningMessage('No text selected');
    return;
  }

  const selectedText = editor.document.getText(selection);
  const matches = piiDetector.scan(selectedText);
  const score = piiDetector.calculateScore(selectedText);

  if (matches.length === 0) {
    vscode.window.showInformationMessage(`Tork: Selection is clean. Score: ${score}/100`);
  } else {
    const issues = matches.map(m => `${m.type}: "${m.value.substring(0, 20)}..."`).join(', ');
    vscode.window.showWarningMessage(
      `Tork: Found ${matches.length} issue(s) in selection. Score: ${score}/100`,
      'Mask All',
      'Redact All'
    ).then(async selection => {
      if (selection === 'Mask All') {
        await maskAllInSelection(editor, matches);
      } else if (selection === 'Redact All') {
        await redactAllInSelection(editor, matches);
      }
    });
  }
}

async function maskAllInSelection(editor: vscode.TextEditor, matches: PIIMatch[]): Promise<void> {
  const edit = new vscode.WorkspaceEdit();
  const selection = editor.selection;
  const selectionStart = editor.document.offsetAt(selection.start);

  // Process in reverse order to maintain positions
  for (const match of [...matches].reverse()) {
    const startPos = editor.document.positionAt(selectionStart + match.start);
    const endPos = editor.document.positionAt(selectionStart + match.end);
    const range = new vscode.Range(startPos, endPos);
    const maskedValue = piiDetector.getMaskedValue(match);
    edit.replace(editor.document.uri, range, maskedValue);
  }

  await vscode.workspace.applyEdit(edit);
}

async function redactAllInSelection(editor: vscode.TextEditor, matches: PIIMatch[]): Promise<void> {
  const edit = new vscode.WorkspaceEdit();
  const selection = editor.selection;
  const selectionStart = editor.document.offsetAt(selection.start);

  // Process in reverse order to maintain positions
  for (const match of [...matches].reverse()) {
    const startPos = editor.document.positionAt(selectionStart + match.start);
    const endPos = editor.document.positionAt(selectionStart + match.end);
    const range = new vscode.Range(startPos, endPos);
    const redactedValue = piiDetector.getRedactedValue(match);
    edit.replace(editor.document.uri, range, redactedValue);
  }

  await vscode.workspace.applyEdit(edit);
}

export async function showReport(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('No active file to report on');
    return;
  }

  const document = editor.document;
  const text = document.getText();
  const matches = piiDetector.scan(text);
  const score = piiDetector.calculateScore(text);

  const panel = vscode.window.createWebviewPanel(
    'torkReport',
    'Tork Governance Report',
    vscode.ViewColumn.Beside,
    { enableScripts: true }
  );

  panel.webview.html = generateReportHtml(document.fileName, score, matches);
}

function generateReportHtml(fileName: string, score: number, matches: PIIMatch[]): string {
  const scoreColor = score >= 80 ? '#22c55e' : score >= 50 ? '#eab308' : '#ef4444';
  const scoreIcon = score >= 80 ? '✓' : score >= 50 ? '⚠' : '✗';

  const issueRows = matches.map(m => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #333;">${m.type}</td>
      <td style="padding: 8px; border-bottom: 1px solid #333; font-family: monospace;">${escapeHtml(m.value.substring(0, 30))}${m.value.length > 30 ? '...' : ''}</td>
      <td style="padding: 8px; border-bottom: 1px solid #333;">Line ${m.line + 1}, Col ${m.column + 1}</td>
      <td style="padding: 8px; border-bottom: 1px solid #333;">
        <span style="color: ${m.severity === 'error' ? '#ef4444' : m.severity === 'warning' ? '#eab308' : '#3b82f6'}">
          ${m.severity.toUpperCase()}
        </span>
      </td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background: #1a1a1a;
          color: #fff;
          padding: 20px;
          margin: 0;
        }
        .header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid #333;
        }
        .score-circle {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: ${scoreColor}22;
          border: 3px solid ${scoreColor};
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: bold;
          color: ${scoreColor};
        }
        .title {
          flex: 1;
        }
        .title h1 {
          margin: 0 0 4px 0;
          font-size: 24px;
        }
        .title p {
          margin: 0;
          color: #888;
          font-size: 14px;
        }
        .section {
          margin-bottom: 24px;
        }
        .section h2 {
          font-size: 18px;
          margin-bottom: 12px;
          color: #CB7443;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          background: #222;
          border-radius: 8px;
          overflow: hidden;
        }
        th {
          text-align: left;
          padding: 12px 8px;
          background: #333;
          font-weight: 600;
        }
        .summary-card {
          display: inline-block;
          padding: 16px 24px;
          background: #222;
          border-radius: 8px;
          margin-right: 12px;
          margin-bottom: 12px;
        }
        .summary-card .value {
          font-size: 32px;
          font-weight: bold;
        }
        .summary-card .label {
          color: #888;
          font-size: 14px;
        }
        .no-issues {
          text-align: center;
          padding: 40px;
          color: #22c55e;
        }
        .no-issues svg {
          width: 64px;
          height: 64px;
          margin-bottom: 16px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="score-circle">${score}</div>
        <div class="title">
          <h1>Tork Governance Report</h1>
          <p>${fileName.split('/').pop()}</p>
        </div>
      </div>

      <div class="section">
        <div class="summary-card">
          <div class="value" style="color: ${scoreColor}">${scoreIcon} ${score}/100</div>
          <div class="label">Governance Score</div>
        </div>
        <div class="summary-card">
          <div class="value">${matches.length}</div>
          <div class="label">Issues Found</div>
        </div>
        <div class="summary-card">
          <div class="value" style="color: #ef4444">${matches.filter(m => m.severity === 'error').length}</div>
          <div class="label">Errors</div>
        </div>
        <div class="summary-card">
          <div class="value" style="color: #eab308">${matches.filter(m => m.severity === 'warning').length}</div>
          <div class="label">Warnings</div>
        </div>
      </div>

      <div class="section">
        <h2>Issues Detected</h2>
        ${matches.length > 0 ? `
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Value</th>
                <th>Location</th>
                <th>Severity</th>
              </tr>
            </thead>
            <tbody>
              ${issueRows}
            </tbody>
          </table>
        ` : `
          <div class="no-issues">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
            <div>No issues detected!</div>
            <div style="color: #888; margin-top: 8px;">Your code looks clean and governance-compliant.</div>
          </div>
        `}
      </div>

      <div class="section">
        <h2>Recommendations</h2>
        <ul style="color: #888; line-height: 1.8;">
          ${matches.length > 0 ? `
            <li>Review and address all detected PII before committing</li>
            <li>Consider using environment variables for sensitive data</li>
            <li>Use the quick fix actions to mask or redact detected values</li>
          ` : `
            <li>Continue following best practices for data protection</li>
            <li>Consider enabling auto-scan on save for continuous monitoring</li>
          `}
        </ul>
      </div>

      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #333; text-align: center; color: #666;">
        <a href="https://tork.network" style="color: #CB7443; text-decoration: none;">Tork AI Governance</a>
        • Powered by tork.network
      </div>
    </body>
    </html>
  `;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function configureApiKey(): Promise<void> {
  const apiKey = await vscode.window.showInputBox({
    prompt: 'Enter your Tork API key',
    password: true,
    placeHolder: 'tork_xxxxxxxxxxxxxxxxxxxxxxxx',
    validateInput: (value) => {
      if (value && !value.startsWith('tork_') && value.length < 20) {
        return 'API key should start with "tork_" and be at least 20 characters';
      }
      return null;
    }
  });

  if (apiKey !== undefined) {
    const config = vscode.workspace.getConfiguration('tork');
    await config.update('apiKey', apiKey, vscode.ConfigurationTarget.Global);
    torkClient.loadConfiguration();

    if (apiKey) {
      vscode.window.showInformationMessage('Tork API key configured successfully');
    } else {
      vscode.window.showInformationMessage('Tork API key cleared. Using local-only mode.');
    }
  }
}

export async function validatePolicy(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('No active file');
    return;
  }

  const document = editor.document;
  const fileName = document.fileName.toLowerCase();

  // Check if file is a policy file
  if (!fileName.endsWith('.yaml') && !fileName.endsWith('.yml') && !fileName.endsWith('.json')) {
    vscode.window.showWarningMessage('Policy validation only works on YAML or JSON files');
    return;
  }

  const format = fileName.endsWith('.json') ? 'json' : 'yaml';
  const content = document.getText();

  try {
    const result = await torkClient.validatePolicy(content, format);

    if (result.valid && result.warnings.length === 0) {
      vscode.window.showInformationMessage('Tork: Policy is valid!');
    } else if (result.valid) {
      vscode.window.showWarningMessage(
        `Tork: Policy is valid with ${result.warnings.length} warning(s)`,
        'Show Warnings'
      ).then(selection => {
        if (selection === 'Show Warnings') {
          const warnings = result.warnings.map(w => `• ${w.path}: ${w.message}`).join('\n');
          vscode.window.showInformationMessage(warnings, { modal: true });
        }
      });
    } else {
      const errors = result.errors.map(e => `• ${e.path}: ${e.message}`).join('\n');
      vscode.window.showErrorMessage(`Tork: Policy validation failed:\n${errors}`);
    }
  } catch (error: any) {
    vscode.window.showErrorMessage(`Tork: Validation error: ${error.message}`);
  }
}
