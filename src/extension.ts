import * as vscode from 'vscode';
import { torkDiagnostics } from './diagnostics';
import { torkStatusBar } from './statusBar';
import { torkClient } from './torkClient';
import {
  scanFile,
  evaluateSelection,
  showReport,
  configureApiKey,
  validatePolicy
} from './commands';

let debounceTimer: NodeJS.Timeout | undefined;

export function activate(context: vscode.ExtensionContext) {
  console.log('Tork AI Governance extension is now active');

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('tork.scanFile', scanFile),
    vscode.commands.registerCommand('tork.evaluateSelection', evaluateSelection),
    vscode.commands.registerCommand('tork.showReport', showReport),
    vscode.commands.registerCommand('tork.configureApiKey', configureApiKey),
    vscode.commands.registerCommand('tork.validatePolicy', validatePolicy)
  );

  // Register code actions
  torkDiagnostics.registerCodeActions(context);

  // Show status bar
  torkStatusBar.show();
  context.subscriptions.push({ dispose: () => torkStatusBar.dispose() });

  // Initialize with current document
  if (vscode.window.activeTextEditor) {
    updateCurrentDocument(vscode.window.activeTextEditor.document);
  }

  // Listen for active editor changes
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) {
        updateCurrentDocument(editor.document);
      }
    })
  );

  // Listen for document saves
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      const config = vscode.workspace.getConfiguration('tork');
      if (config.get<boolean>('autoScanOnSave', true)) {
        updateCurrentDocument(document);
      }
    })
  );

  // Listen for document changes (with debounce)
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      const config = vscode.workspace.getConfiguration('tork');
      if (config.get<boolean>('autoScanOnType', false)) {
        if (debounceTimer) {
          clearTimeout(debounceTimer);
        }
        debounceTimer = setTimeout(() => {
          updateCurrentDocument(event.document);
        }, 500);
      }
    })
  );

  // Listen for configuration changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('tork')) {
        torkClient.loadConfiguration();

        // Update status bar visibility
        const config = vscode.workspace.getConfiguration('tork');
        if (config.get<boolean>('enableStatusBar', true)) {
          torkStatusBar.show();
        } else {
          torkStatusBar.hide();
        }
      }
    })
  );

  // Clean up diagnostics when document is closed
  context.subscriptions.push(
    vscode.workspace.onDidCloseTextDocument((document) => {
      torkDiagnostics.clearDiagnostics(document);
    })
  );

  // Show welcome message on first activation
  const hasShownWelcome = context.globalState.get<boolean>('tork.hasShownWelcome', false);
  if (!hasShownWelcome) {
    vscode.window.showInformationMessage(
      'Tork AI Governance is now active! Press Cmd+Shift+T to scan the current file.',
      'Configure API Key',
      'Learn More'
    ).then(selection => {
      if (selection === 'Configure API Key') {
        vscode.commands.executeCommand('tork.configureApiKey');
      } else if (selection === 'Learn More') {
        vscode.env.openExternal(vscode.Uri.parse('https://tork.network/docs'));
      }
    });
    context.globalState.update('tork.hasShownWelcome', true);
  }
}

function updateCurrentDocument(document: vscode.TextDocument) {
  // Skip non-file documents
  if (document.uri.scheme !== 'file') {
    return;
  }

  // Skip very large files
  if (document.lineCount > 10000) {
    return;
  }

  // Update diagnostics and status bar
  torkDiagnostics.updateDiagnostics(document);
  torkStatusBar.update(document);
}

export function deactivate() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  torkDiagnostics.clearAllDiagnostics();
  torkStatusBar.dispose();
}
