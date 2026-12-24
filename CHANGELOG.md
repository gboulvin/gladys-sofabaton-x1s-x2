# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- Sofabaton X1S / X2 hub over the local network: one switch per activity, a power-off button, a connection test action.
- Scene triggers `activity_changed` and `hub_connection_changed`; scene actions `start_activity`, `power_off` and `send_command`; dashboard widget `hub_status`.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Removed

- The demo devices, weather provider, and their manifest entries, tests and documentation, from the template.

### Changed

- The SDK is at its latest version (`@gladysassistant/integration-sdk` 0.16.1, already current).

[Unreleased]: https://github.com/gboulvin/gladys-sofabaton-x1s-x2/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-sofabaton-x1s-x2/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-sofabaton-x1s-x2/releases/tag/v1.1.0
