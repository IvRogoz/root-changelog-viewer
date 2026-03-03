const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

function sectionIcon(title) {
  const key = String(title || '').trim().toLowerCase();
  if (key.includes('add')) {
    return new vscode.ThemeIcon('add', new vscode.ThemeColor('charts.green'));
  }
  if (key.includes('change')) {
    return new vscode.ThemeIcon('edit', new vscode.ThemeColor('charts.blue'));
  }
  if (key.includes('fix')) {
    return new vscode.ThemeIcon('debug', new vscode.ThemeColor('charts.green'));
  }
  if (key.includes('todo')) {
    return new vscode.ThemeIcon('checklist', new vscode.ThemeColor('charts.yellow'));
  }
  if (key.includes('deprecat')) {
    return new vscode.ThemeIcon('discard', new vscode.ThemeColor('charts.purple'));
  }
  if (key.includes('remove')) {
    return new vscode.ThemeIcon('circle-slash', new vscode.ThemeColor('charts.red'));
  }
  if (key.includes('security')) {
    return new vscode.ThemeIcon('warning', new vscode.ThemeColor('charts.orange'));
  }
  if (key.includes('docs') || key.includes('doc')) {
    return new vscode.ThemeIcon('book', new vscode.ThemeColor('charts.foreground'));
  }
  if (key.includes('performance') || key.includes('perf')) {
    return new vscode.ThemeIcon('pulse', new vscode.ThemeColor('charts.yellow'));
  }
  return new vscode.ThemeIcon('list-tree', new vscode.ThemeColor('charts.foreground'));
}

class NodeItem extends vscode.TreeItem {
  constructor(label, kind, collapsibleState, payload) {
    super(label, collapsibleState);
    this.kind = kind;
    this.payload = payload;
    this.contextValue = kind;
    if (kind === 'version') {
      this.iconPath = new vscode.ThemeIcon('versions');
    } else if (kind === 'section') {
      this.iconPath = sectionIcon(payload && payload.title);
      if (payload && Array.isArray(payload.items)) {
        this.description = `(${payload.items.length})`;
      }
    } else if (kind === 'item') {
      this.iconPath = new vscode.ThemeIcon(
        'circle-small-filled',
        new vscode.ThemeColor('charts.yellow')
      );
    } else if (kind === 'info') {
      this.iconPath = new vscode.ThemeIcon('info');
    }

    if (payload && payload.filePath && Number.isInteger(payload.line)) {
      this.command = {
        command: 'changelog.goToLocation',
        title: 'Open Changelog at Entry',
        arguments: [payload.filePath, payload.line]
      };
    }
  }
}

class ChangelogProvider {
  constructor() {
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
  }

  refresh() {
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element) {
    return element;
  }

  getChildren(element) {
    const parsed = this._parseRootChangelog();

    if (!element) {
      if (parsed.error) {
        return [
          new NodeItem(parsed.error, 'info', vscode.TreeItemCollapsibleState.None)
        ];
      }

      return parsed.versions.map((v) =>
        new NodeItem(
          v.title,
          'version',
          vscode.TreeItemCollapsibleState.Collapsed,
          { ...v, filePath: parsed.filePath, line: v.startLine }
        )
      );
    }

    if (element.kind === 'version') {
      return element.payload.sections.map((s) =>
        new NodeItem(
          s.title,
          'section',
          vscode.TreeItemCollapsibleState.Collapsed,
          {
            ...s,
            filePath: element.payload.filePath,
            line: s.startLine
          }
        )
      );
    }

    if (element.kind === 'section') {
      return element.payload.items.map((it) =>
        new NodeItem(it.text, 'item', vscode.TreeItemCollapsibleState.None, {
          ...it,
          filePath: element.payload.filePath,
          line: it.line
        })
      );
    }

    return [];
  }

  _parseRootChangelog() {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return { error: 'Open a project folder first.' };
    }

    const root = workspaceFolders[0].uri.fsPath;
    const upper = path.join(root, 'CHANGELOG.md');
    const lower = path.join(root, 'changelog.md');
    const filePath = fs.existsSync(upper) ? upper : lower;

    if (!filePath || !fs.existsSync(filePath)) {
      return { error: 'No CHANGELOG.md found in project root.' };
    }

    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    const versions = [];
    let currentVersion = undefined;
    let currentSection = undefined;

    const ensureVersion = (lineIndex) => {
      if (versions.length === 0) {
        const v = {
          title: '(No Version Heading)',
          sections: [],
          startLine: lineIndex,
          endLine: lineIndex
        };
        versions.push(v);
        currentVersion = v;
      }
      return versions[versions.length - 1];
    };

    const ensureSection = (lineIndex) => {
      const version = ensureVersion(lineIndex);
      if (version.sections.length === 0) {
        const s = {
          title: '(Unsectioned)',
          items: [],
          startLine: lineIndex,
          endLine: lineIndex
        };
        version.sections.push(s);
        currentSection = s;
      }
      return version.sections[version.sections.length - 1];
    };

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const line = rawLine.trim();
      if (!line) {
        continue;
      }

      if (line.startsWith('## ')) {
        if (currentSection) {
          currentSection.endLine = i - 1;
        }
        if (currentVersion) {
          currentVersion.endLine = i - 1;
        }
        const v = { title: line.substring(3).trim(), sections: [], startLine: i, endLine: i };
        versions.push(v);
        currentVersion = v;
        currentSection = undefined;
        continue;
      }

      if (line.startsWith('### ')) {
        const version = ensureVersion(i);
        if (currentSection) {
          currentSection.endLine = i - 1;
        }
        const s = { title: line.substring(4).trim(), items: [], startLine: i, endLine: i };
        version.sections.push(s);
        currentSection = s;
        continue;
      }

      if (line.startsWith('- ')) {
        const section = ensureSection(i);
        section.items.push({ text: line.substring(2).trim(), line: i });
        section.endLine = i;
        if (currentVersion) {
          currentVersion.endLine = i;
        }
      }
    }

    if (currentSection) {
      currentSection.endLine = lines.length - 1;
    }
    if (currentVersion) {
      currentVersion.endLine = lines.length - 1;
    }

    if (versions.length === 0) {
      return { error: 'CHANGELOG.md has no parseable entries.' };
    }

    return { versions, filePath };
  }

  getChangelogPath() {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return undefined;
    }
    const root = workspaceFolders[0].uri.fsPath;
    const upper = path.join(root, 'CHANGELOG.md');
    const lower = path.join(root, 'changelog.md');
    if (fs.existsSync(upper)) {
      return upper;
    }
    if (fs.existsSync(lower)) {
      return lower;
    }
    return undefined;
  }
}

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

function detectNextVersion(lines) {
  const headings = lines
    .map((l) => l.trim())
    .filter((l) => l.startsWith('## '))
    .map((l) => {
      const m = l.match(/^##\s*\[([^\]]+)\]/);
      return m ? m[1].trim() : undefined;
    })
    .filter(Boolean);

  for (const label of headings) {
    const m = String(label).match(/^(\d+(?:\.\d+)*)$/);
    if (!m) {
      continue;
    }
    const parts = m[1].split('.').map((x) => parseInt(x, 10));
    if (parts.some((x) => Number.isNaN(x))) {
      continue;
    }
    parts[parts.length - 1] += 1;
    return parts.join('.');
  }

  return '0.0.1';
}

async function promptSectionTitle() {
  const predefined = [
    'Added',
    'Changed',
    'Fixed',
    'TODO',
    'Deprecated',
    'Removed',
    'Security',
    'Docs',
    'Performance',
    'Custom...'
  ];

  const picked = await vscode.window.showQuickPick(predefined, {
    placeHolder: 'Select section type'
  });

  if (!picked) {
    return undefined;
  }

  if (picked !== 'Custom...') {
    return picked;
  }

  const custom = await vscode.window.showInputBox({
    prompt: 'Section title (### ...)',
    value: 'Added',
    ignoreFocusOut: true
  });

  return custom && custom.trim() ? custom.trim() : undefined;
}

function getOrCreateChangelogPath() {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return undefined;
  }

  const root = workspaceFolders[0].uri.fsPath;
  const upper = path.join(root, 'CHANGELOG.md');
  const lower = path.join(root, 'changelog.md');

  if (fs.existsSync(upper)) {
    return upper;
  }
  if (fs.existsSync(lower)) {
    return lower;
  }

  fs.writeFileSync(upper, '# Changelog\n\n', 'utf8');
  return upper;
}

async function addToChangelog(provider) {
  const changelogPath = getOrCreateChangelogPath();
  if (!changelogPath) {
    vscode.window.showWarningMessage('Open a project folder first.');
    return;
  }

  const lines = fs.readFileSync(changelogPath, 'utf8').split(/\r?\n/);
  const suggestedVersion = detectNextVersion(lines);
  const versionLabelInput = await vscode.window.showInputBox({
    prompt: 'Version label (without brackets)',
    value: suggestedVersion,
    ignoreFocusOut: true
  });
  if (!versionLabelInput || !versionLabelInput.trim()) {
    return;
  }
  const versionLabel = versionLabelInput.trim();

  const sectionTitle = await promptSectionTitle();
  if (!sectionTitle) {
    return;
  }

  const itemText = await vscode.window.showInputBox({
    prompt: 'Item text',
    ignoreFocusOut: true
  });
  if (!itemText || !itemText.trim()) {
    return;
  }

  const firstVersionIndex = lines.findIndex((l) => l.trim().startsWith('## '));
  const insertAt = firstVersionIndex >= 0 ? firstVersionIndex : lines.length;
  const block = [
    `## [${versionLabel}] - ${todayYmd()}`,
    `### ${sectionTitle}`,
    `- ${itemText.trim()}`,
    ''
  ];

  lines.splice(insertAt, 0, ...block);
  fs.writeFileSync(changelogPath, lines.join('\n'));
  provider.refresh();
}

async function addItemToSection(provider, sectionNode) {
  if (!sectionNode || sectionNode.kind !== 'section' || !sectionNode.payload) {
    return;
  }

  const changelogPath = getOrCreateChangelogPath();
  if (!changelogPath) {
    vscode.window.showWarningMessage('Open a project folder first.');
    return;
  }

  const itemText = await vscode.window.showInputBox({
    prompt: `Add item to ${sectionNode.label}`,
    ignoreFocusOut: true
  });
  if (!itemText || !itemText.trim()) {
    return;
  }

  const lines = fs.readFileSync(changelogPath, 'utf8').split(/\r?\n/);
  const endLine = Number.isInteger(sectionNode.payload.endLine)
    ? sectionNode.payload.endLine
    : sectionNode.payload.startLine;
  const insertAt = Math.max(0, endLine + 1);

  lines.splice(insertAt, 0, `- ${itemText.trim()}`);
  fs.writeFileSync(changelogPath, lines.join('\n'));
  provider.refresh();
}

async function addToVersion(provider, versionNode) {
  if (!versionNode || versionNode.kind !== 'version') {
    return;
  }

  const parsed = provider._parseRootChangelog();
  if (parsed.error || !parsed.filePath) {
    vscode.window.showWarningMessage(parsed.error || 'No CHANGELOG.md found in project root.');
    return;
  }

  const version = parsed.versions.find((v) => v.title === versionNode.label);
  if (!version) {
    vscode.window.showWarningMessage('Selected version no longer exists. Refresh and try again.');
    return;
  }

  const sectionTitle = await promptSectionTitle();
  if (!sectionTitle) {
    return;
  }

  const itemText = await vscode.window.showInputBox({
    prompt: `Item text for ${version.title}`,
    ignoreFocusOut: true
  });
  if (!itemText || !itemText.trim()) {
    return;
  }

  const lines = fs.readFileSync(parsed.filePath, 'utf8').split(/\r?\n/);
  const endLine = Number.isInteger(version.endLine) ? version.endLine : lines.length - 1;
  const insertAt = Math.max(0, endLine + 1);

  lines.splice(insertAt, 0, `### ${sectionTitle}`, `- ${itemText.trim()}`, '');
  fs.writeFileSync(parsed.filePath, lines.join('\n'));
  provider.refresh();
}

async function openAtLocation(filePath, line) {
  if (!filePath) {
    return;
  }
  const doc = await vscode.workspace.openTextDocument(filePath);
  const editor = await vscode.window.showTextDocument(doc);
  const lineIndex = Math.max(0, Number(line) || 0);
  const position = new vscode.Position(lineIndex, 0);
  editor.selection = new vscode.Selection(position, position);
  editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
}

function activate(context) {
  const provider = new ChangelogProvider();

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('changelogView', provider),
    vscode.commands.registerCommand('changelog.refresh', () => provider.refresh()),
    vscode.commands.registerCommand('changelog.add', () => addToChangelog(provider)),
    vscode.commands.registerCommand('changelog.addToSection', (node) =>
      addItemToSection(provider, node)
    ),
    vscode.commands.registerCommand('changelog.addToVersion', (node) =>
      addToVersion(provider, node)
    ),
    vscode.commands.registerCommand('changelog.goToLocation', (filePath, line) =>
      openAtLocation(filePath, line)
    )
  );
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};
