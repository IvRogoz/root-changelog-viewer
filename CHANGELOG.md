# Changelog

## [0.0.15] - 2026-03-02
### Changed
- Set extension app icon in manifest to use `media/changelog.png`.

## [0.0.14] - 2026-03-02
### Fixed
- Updated command icon declarations to plain string paths to satisfy VS Code manifest validation.

## [0.0.13] - 2026-03-02
### Added
- Inline `+` action on version rows to continue add flow for selected version (type + item), skipping version input.

## [0.0.12] - 2026-03-02
### Added
- Clicking any version, section, or item in the tree now jumps to that exact location in `CHANGELOG.md`.

## [0.0.11] - 2026-03-02
### Changed
- Clarified README: top `+` creates only the user-selected section type and item for the new version (no arbitrary default section).

## [0.0.10] - 2026-03-02
### Changed
- Updated README to document the current add flow and auto-increment version prefill.
- Clarified top-level add (new version) vs section inline add (new item).

## [0.0.9] - 2026-03-02
### Changed
- Top `+` flow now prompts in this order: version -> section type -> item text.

## [0.0.8] - 2026-03-02
### Changed
- Top `+` version input now pre-fills with the detected next version.

## [0.0.7] - 2026-03-02
### Added
- Inline `+` action for section rows.

## [0.0.6] - 2026-03-02
### Changed
- Top `+` now creates versions only.

## [0.0.5] - 2026-03-02
### Changed
- Renamed refresh command title to `Refresh`.

## [0.0.4] - 2026-03-02
### Changed
- Removed open-file action.
- Top `+` initializes `CHANGELOG.md` if missing.

## [0.0.3] - 2026-03-02
### Changed
- Added explicit light/dark add icon assets for command visibility.

## [0.0.2] - 2026-03-02
### Added
- Added extension README.

## [0.0.1] - 2026-03-02
### Added
- Initial local extension implementation.
