import * as vscode from 'vscode';
import { piiDetector } from './piiDetector';

export class TorkStatusBar {
  private statusBarItem: vscode.StatusBarItem;
  private currentScore: number = 100;
  private issueCount: number = 0;

  constructor() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'tork.showReport';
    this.updateDisplay();
  }

  public show(): void {
    const config = vscode.workspace.getConfiguration('tork');
    if (config.get<boolean>('enableStatusBar', true)) {
      this.statusBarItem.show();
    }
  }

  public hide(): void {
    this.statusBarItem.hide();
  }

  public update(document: vscode.TextDocument): void {
    const text = document.getText();
    const matches = piiDetector.scan(text);
    this.currentScore = piiDetector.calculateScore(text);
    this.issueCount = matches.length;
    this.updateDisplay();
  }

  public updateWithScore(score: number, issueCount: number): void {
    this.currentScore = score;
    this.issueCount = issueCount;
    this.updateDisplay();
  }

  private updateDisplay(): void {
    const icon = this.getIcon();
    const color = this.getColor();

    this.statusBarItem.text = `${icon} Tork: ${this.currentScore}/100`;
    this.statusBarItem.backgroundColor = undefined;

    if (this.currentScore < 50) {
      this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
    } else if (this.currentScore < 80) {
      this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    }

    this.statusBarItem.tooltip = this.getTooltip();
  }

  private getIcon(): string {
    if (this.currentScore >= 80) {
      return '$(shield)';
    } else if (this.currentScore >= 50) {
      return '$(warning)';
    } else {
      return '$(error)';
    }
  }

  private getColor(): string {
    if (this.currentScore >= 80) {
      return '#22c55e'; // green
    } else if (this.currentScore >= 50) {
      return '#eab308'; // yellow
    } else {
      return '#ef4444'; // red
    }
  }

  private getTooltip(): string {
    let tooltip = `Tork Governance Score: ${this.currentScore}/100\n`;

    if (this.issueCount === 0) {
      tooltip += '✓ No issues detected';
    } else {
      tooltip += `⚠ ${this.issueCount} issue${this.issueCount === 1 ? '' : 's'} detected\n`;
      tooltip += 'Click for details';
    }

    return tooltip;
  }

  public getScore(): number {
    return this.currentScore;
  }

  public getIssueCount(): number {
    return this.issueCount;
  }

  public dispose(): void {
    this.statusBarItem.dispose();
  }
}

export const torkStatusBar = new TorkStatusBar();
