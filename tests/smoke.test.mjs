import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const changelog = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");

test("package declares pi resources", () => {
  assert.deepEqual(packageJson.pi.extensions, ["./extensions"]);
  assert.equal(packageJson.pi.skills, undefined);
  assert.equal(packageJson.pi.prompts, undefined);
  assert.equal(packageJson.pi.themes, undefined);
});

test("package is discoverable as a Pi package", () => {
  assert.ok(packageJson.keywords.includes("pi-package"));
});

test("package uses public publish config", () => {
  assert.equal(packageJson.publishConfig.access, "public");
});

test("package declares a Node.js runtime floor aligned with CI", () => {
  assert.equal(packageJson.engines?.node, ">=20");
});

test("CHANGELOG documents the current package version", () => {
  const versionPattern = new RegExp(`^## \\[${packageJson.version.replace(/\./g, "\\.")}\\] - \\d{4}-\\d{2}-\\d{2}`, "m");
  assert.match(changelog, versionPattern, `CHANGELOG.md must include a dated section for version ${packageJson.version}`);
});

test("CHANGELOG has no placeholder release dates", () => {
  assert.doesNotMatch(changelog, /YYYY-MM-DD/, "CHANGELOG.md must not contain placeholder release dates");
});

test("CHANGELOG keeps one preamble under the title and one bracketed Unreleased section", () => {
  const lines = changelog.split("\n");
  const preambleLines = [
    "All notable changes to this project will be documented in this file.",
    "",
    "This project follows semantic versioning.",
  ];

  assert.equal(lines[0], "# Changelog", "CHANGELOG.md must start with the file title");
  assert.equal(lines[1], "", "the title must be followed by a blank line");
  assert.deepEqual(
    lines.slice(2, 5),
    preambleLines,
    "the preamble must sit directly under the title, above the Unreleased section",
  );
  assert.equal(lines[6], "## [Unreleased]", "the bracketed Unreleased section must follow the preamble");
  assert.equal(lines[5], "", "the preamble must be followed by a blank line");

  for (const preambleLine of [preambleLines[0], preambleLines[2]]) {
    const occurrences = changelog.split(preambleLine).length - 1;
    assert.equal(occurrences, 1, `preamble line must appear exactly once: ${preambleLine}`);
  }

  const headings = lines.filter((line) => line.startsWith("## "));
  const unreleasedHeadings = headings.filter((line) => line.includes("Unreleased"));

  assert.equal(unreleasedHeadings.length, 1, "CHANGELOG.md must contain exactly one Unreleased heading");
  assert.equal(unreleasedHeadings[0], "## [Unreleased]", "the Unreleased heading must be bracketed");
  assert.equal(headings[0], "## [Unreleased]", "the Unreleased section must precede the first dated release");
});

test("CHANGELOG release headings all use the bracketed version and date form", () => {
  const releaseHeadings = changelog
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .slice(1);

  assert.ok(releaseHeadings.length > 0, "CHANGELOG.md must contain dated release sections");

  for (const heading of releaseHeadings) {
    assert.match(
      heading,
      /^## \[\d+\.\d+\.\d+\] - \d{4}-\d{2}-\d{2}$/,
      `every release heading must be bracketed and dated: ${heading}`,
    );
  }
});

const youtubeToolsSource = await readFile(new URL("../extensions/youtube-tools.ts", import.meta.url), "utf8");
const { MAX_DESCRIPTION_CHARS } = await import("../lib/formatters.ts");

test("youtube_video_details schema documents the description truncation cap", () => {
  const includeDescriptionSchema = youtubeToolsSource.match(
    /includeDescription:\s*Type\.Optional\(\s*Type\.Boolean\(\{[\s\S]*?\}\),\s*\)/,
  )?.[0];

  assert.ok(
    includeDescriptionSchema,
    "youtube_video_details must register an includeDescription parameter",
  );
  assert.match(
    includeDescriptionSchema,
    /MAX_DESCRIPTION_CHARS/,
    "includeDescription description must reference MAX_DESCRIPTION_CHARS",
  );
  assert.match(
    includeDescriptionSchema,
    /up to \$\{MAX_DESCRIPTION_CHARS\} chars per video/,
    "includeDescription description must use MAX_DESCRIPTION_CHARS template to avoid stale limits",
  );
  assert.doesNotMatch(
    includeDescriptionSchema,
    /up to 500 chars/,
    "includeDescription description must not retain the stale 500-char limit",
  );
  assert.equal(MAX_DESCRIPTION_CHARS, 300, "MAX_DESCRIPTION_CHARS export must be 300");
});