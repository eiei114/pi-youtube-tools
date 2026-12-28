# Changelog

All notable changes to this project will be documented in this file.

This project follows semantic versioning.

## [Unreleased]

### Fixed

- Keep opening transcript captions starting before 40 seconds in input order, even when the provider returns captions out of chronological order.

## [0.1.28] - 2026-12-29

### Changed

- Dependabot: chore(deps-dev): bump the pi-sdk group with 4 updates (#109).

## [0.1.27] - 2026-12-22

### Changed

- Dependabot: chore(deps-dev): bump the npm-dependencies group across 1 directory with 2 updates (#107).

## [0.1.26] - 2026-12-16

### Fixed

- Keep `youtube_transcript` `key_segments` sections disjoint: the `outro` window now starts no earlier than the 40-second hook window ends, so a video shorter than 70 seconds returns its captions once in `hook` and an empty `outro` instead of repeating them. An empty outro renders as one explicit `outro: nothing after the hook window` line rather than a heading over a blank block.

## [0.1.25] - 2026-12-11

### Changed

- Verify extension compatibility with Pi SDK 1.8.0: the pinned `@earendil-works` 1.8.0 group keeps every extension path this package uses (`registerTool`, `registerCommand`, `ctx.ui.notify`, `ctx.ui.input`), and the Pi SDK smoke record is regenerated from a real Windows host run.

## [0.1.24] - 2026-12-10

### Fixed

- Normalize non-canonical ISO 8601 durations in `youtube_video_details` output: an overflowing seconds or minutes group now carries into the next unit, so `PT90S` renders `1:30`, `PT1M90S` renders `2:30`, `PT3600S` and `PT60M` render `1h`, and `PT1H90S` renders `1h 1m` instead of impossible values such as `0:90` or `60:00`.

## [0.1.23] - 2026-12-10

### Fixed

- Decode HTML entities without throwing on out-of-range numeric references: malformed numeric entities stay verbatim in search, video details, and transcript output instead of raising `RangeError` or emitting control characters and lone surrogates.

## [0.1.22] - 2026-12-07

### Changed

- Refresh README to the Pi extension template section set: add a `Features` section and rename `Package layout` to `Package contents`.

## [0.1.21] - 2026-12-02

### Changed

- Verify extension compatibility with Pi SDK 1.6.0.

## [0.1.20] - 2026-11-08

### Changed

- Verify extension compatibility with Pi SDK 1.5.0.

## [0.1.19] - 2026-11-05

### Fixed

- Report the human-readable duration in `youtube_video_details` text output instead of `unknown`, and keep the text and `details` payload consistent for durations and HTML-encoded fields.

## [0.1.18] - 2026-11-02

### Fixed

- Read Pi SDK smoke versions from the manifest pins so compatible SDK updates do not fail on stale hard-coded versions.

## [0.1.17] - 2026-10-27

### Changed

- Extract key-segment outros from the transcript tail instead of scanning all caption segments.

## [0.1.16] - 2026-10-18

### Changed

- Centralize video ID input resolution shared by video details and transcript tools.

## [0.1.15] - 2026-10-16

### Changed

- Verify extension compatibility with the Pi SDK 1.2.0 release.

## [0.1.14] - 2026-10-12

### Fixed

- Avoid allocating intermediate copies of transcript segments when generating key segments.

### Changed

- Verify extension compatibility with the Pi SDK 1.1.0 release.

## [0.1.13] - 2026-09-30

### Changed

- Update `@earendil-works/pi-*` dependencies to `0.99.1`.

## [0.1.12] - 2026-09-27

- chore: periodic patch bump after 7+ days without npm publish

## [0.1.11] - 2026-09-27

- chore: periodic patch bump after 7+ days without npm publish

## [0.1.10] - 2026-09-27

- chore: periodic patch bump after 7+ days without npm publish

## [0.1.9] - 2026-09-27

- chore: periodic patch bump after 7+ days without npm publish

## [0.1.8] - 2026-09-27

- chore: periodic patch bump after 7+ days without npm publish

## [0.1.7] - 2026-08-25

### Changed

- Added patch-level transcript unavailable diagnostics with bounded reason codes, attempted language, and next-action hints while preserving `transcripts[id] === null` fallbacks.

## [0.1.6] - 2026-08-22

### Changed

- Merge the 2026-08-22 managed OSS dependency and maintenance PR batch.

## [0.1.5] - 2026-08-04

### Changed

- Bump package version for the Discord release webhook verification.

## [0.1.4] - 2026-07-20

### Changed

- Reconciled CHANGELOG release history: dated `[0.1.3]` sponsor entry and `[0.1.0] - 2026-06-01`.
- Added `ROADMAP.md` for maintenance seeding and technical-debt tracking.

## [0.1.3] - 2026-07-04

### Changed

- Add Buy Me a Coffee sponsor button to README and native GitHub funding link via `.github/FUNDING.yml`.

## [0.1.2] - 2026-06-18

### Changed

- Rewrote README and public examples to match the shipped 3-tool native Pi extension.
- Documented API key precedence, slash commands, output guards, and the search → details → transcript workflow.
- Removed stale template and "planned" wording from user-facing docs.

## [0.1.1] - 2026-06-01

### Fixed

- Reduced YouTube tool output volume so large search, details, and transcript responses are less likely to overflow Pi clipboard/TUI buffers.
- Capped default search breadth and returned compact tool details to keep agent context lean.

### Changed

- `youtube_search` now defaults to 5 results and caps requested results at 10.
- Transcript and description formatting now use stricter truncation limits.

## [0.1.0] - 2026-06-01

### Added

- Initial Pi package template.
- Example extension, Agent Skill, prompt, and theme.
- CI and npm Trusted Publishing workflow.
