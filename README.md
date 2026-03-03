# Changelog

Custom VS Code extension focused on one rule: show and edit only the root `CHANGELOG.md` of the current project.

## Behavior

- Reads only:
  - `<workspaceRoot>/CHANGELOG.md`
  - fallback: `<workspaceRoot>/changelog.md`
- Does not scan subfolders.
- Any `### ...` heading is treated as a section.
- `## ...` is treated as a version.
- `- ...` is treated as an item.

## UI

- Activity bar container: **Changelog**
- View title actions:
  - **Add** (`+`)
  - **Refresh**

- Section row inline action:
  - **+** adds a new item directly to that section.
- Version row inline action:
  - **+** continues top-add flow for the selected version (type + item text), without version prompt.
- Clicking a version, section, or item navigates to the corresponding line in `CHANGELOG.md`.

## Add flow

- **Top Add (+) always creates a new version**
	- asks for version label first (pre-filled with auto-increment suggestion from latest numeric version)
	- asks for section type (`Added`, `Changed`, `Fixed`, `TODO`, etc. or custom)
	- asks for item text
	- inserts version block at top of changelog entries
	- does not inject arbitrary default section text; only the selected type is created

- **Section inline +**
  - asks for item text
  - appends the item into that section

- **Version inline +**
  - asks for section type and item text
  - appends a new section block (`### Type` + `- item`) into that selected version

## Section icons

- Added, Changed, Fixed, TODO, Deprecated, Removed, Security, Docs, Performance are mapped to dedicated icons and colors.

## Packaging / install

From this extension folder:

```bash
npx @vscode/vsce package --allow-missing-repository
code --install-extension changelog-<version>.vsix --force
```

## Versioning rule

Every extension change must bump `package.json` version.

## Notes

- Top-level add is version-first by design.
- Section inline add is item-only by design.
