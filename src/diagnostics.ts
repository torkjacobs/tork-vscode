import * as vscode from 'vscode';
import { PIIMatch, piiDetector, PII_PATTERNS } from './piiDetector';

export class TorkDiagnostics {
  private diagnosticCollection: vscode.DiagnosticCollection;
  private codeActionProvider: vscode.Disposable | undefined;

  constructor() {
    this.diagnosticCollection = vscode.languages.createDiagnosticCollection('tork');
  }

  public updateDiagnostics(document: vscode.TextDocument): PIIMatch[] {
    const text = document.getText();
    const matches = piiDetector.scan(text);
    const diagnostics: vscode.Diagnostic[] = [];

    for (const match of matches) {
      const range = new vscode.Range(
        new vscode.Position(match.line, match.column),
        new vscode.Position(match.line, match.column + match.value.length)
      );

      const severity = this.getSeverity(match.severity);
      const patternDef = PII_PATTERNS.find(p => p.name === match.type);
      const message = patternDef?.description || `${match.type} detected`;

      const diagnostic = new vscode.Diagnostic(range, message, severity);
      diagnostic.code = match.type;
      diagnostic.source = 'Tork';

      diagnostics.push(diagnostic);
    }

    this.diagnosticCollection.set(document.uri, diagnostics);
    return matches;
  }

  public clearDiagnostics(document: vscode.TextDocument): void {
    this.diagnosticCollection.delete(document.uri);
  }

  public clearAllDiagnostics(): void {
    this.diagnosticCollection.clear();
  }

  private getSeverity(severity: 'error' | 'warning' | 'info'): vscode.DiagnosticSeverity {
    switch (severity) {
      case 'error':
        return vscode.DiagnosticSeverity.Error;
      case 'warning':
        return vscode.DiagnosticSeverity.Warning;
      case 'info':
        return vscode.DiagnosticSeverity.Information;
    }
  }

  public registerCodeActions(context: vscode.ExtensionContext): void {
    this.codeActionProvider = vscode.languages.registerCodeActionsProvider(
      { scheme: 'file' },
      new TorkCodeActionProvider(),
      {
        providedCodeActionKinds: TorkCodeActionProvider.providedCodeActionKinds
      }
    );
    context.subscriptions.push(this.codeActionProvider);
  }

  public dispose(): void {
    this.diagnosticCollection.dispose();
    if (this.codeActionProvider) {
      this.codeActionProvider.dispose();
    }
  }
}

class TorkCodeActionProvider implements vscode.CodeActionProvider {
  public static readonly providedCodeActionKinds = [
    vscode.CodeActionKind.QuickFix
  ];

  public provideCodeActions(
    document: vscode.TextDocument,
    range: vscode.Range | vscode.Selection,
    context: vscode.CodeActionContext
  ): vscode.CodeAction[] {
    const actions: vscode.CodeAction[] = [];

    for (const diagnostic of context.diagnostics) {
      if (diagnostic.source !== 'Tork') {
        continue;
      }

      const piiType = diagnostic.code as string;
      const piiValue = document.getText(diagnostic.range);

      // Mask action
      const maskAction = new vscode.CodeAction(
        `Mask ${piiType}`,
        vscode.CodeActionKind.QuickFix
      );
      maskAction.edit = new vscode.WorkspaceEdit();
      const maskedValue = this.getMaskedValue(piiValue);
      maskAction.edit.replace(document.uri, diagnostic.range, maskedValue);
      maskAction.diagnostics = [diagnostic];
      maskAction.isPreferred = true;
      actions.push(maskAction);

      // Redact action
      const redactAction = new vscode.CodeAction(
        `Redact ${piiType}`,
        vscode.CodeActionKind.QuickFix
      );
      redactAction.edit = new vscode.WorkspaceEdit();
      redactAction.edit.replace(document.uri, diagnostic.range, `[${piiType}_REDACTED]`);
      redactAction.diagnostics = [diagnostic];
      actions.push(redactAction);

      // Environment variable action
      const envAction = new vscode.CodeAction(
        `Replace with env variable`,
        vscode.CodeActionKind.QuickFix
      );
      envAction.edit = new vscode.WorkspaceEdit();
      const envName = piiType.toUpperCase().replace(/\s+/g, '_');
      envAction.edit.replace(document.uri, diagnostic.range, `process.env.${envName}`);
      envAction.diagnostics = [diagnostic];
      actions.push(envAction);
    }

    return actions;
  }

  private getMaskedValue(value: string): string {
    if (value.length <= 4) {
      return '*'.repeat(value.length);
    }
    return value.substring(0, 2) + '*'.repeat(value.length - 4) + value.substring(value.length - 2);
  }
}

export const torkDiagnostics = new TorkDiagnostics();
