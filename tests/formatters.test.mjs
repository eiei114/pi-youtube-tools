import assert from "node:assert/strict";
import test from "node:test";

const formatters = await import("../lib/formatters.ts");
const { __testing: transcriptTesting } = await import("../lib/transcript.ts");

function assertCappedOutput(text, fullOutputLength) {
  const marker = text.match(/\n\n\[truncated (\d+) chars\]$/);
  assert.ok(marker, "oversized formatter output should end with a truncation marker");
  assert.ok(text.length <= formatters.MAX_OUTPUT_CHARS);

  const retainedLength = text.length - marker[0].length;
  assert.equal(Number(marker[1]), fullOutputLength - retainedLength);
}

const MALFORMED_NUMERIC_ENTITIES = ["&#x110000;", "&#9999999999;", "&#xD800;", "&#0;", "&#-5;"];

function assertPrintable(text, context) {
  assert.doesNotMatch(
    text,
    /[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/,
    `${context} must not contain C0/C1 control characters`,
  );
  assert.doesNotMatch(text, /[\ud800-\udfff]/, `${context} must not contain lone surrogates`);
}

test("formatSearchResults renders lean markdown output", () => {
  const text = formatters.formatSearchResults("roblox", [
    {
      videoId: "abc12345678",
      title: "Roblox Gameplay",
      channelId: "chan123",
      channelTitle: "Creator",
      publishedAt: "2026-01-01T00:00:00Z",
      descriptionSnippet: "A long gameplay video about Roblox mechanics and loops.",
    },
  ]);

  assert.match(text, /YOUTUBE SEARCH/);
  assert.match(text, /abc12345678/);
  assert.match(text, /Roblox Gameplay/);
});

test("formatSearchResults caps its complete output and reports omitted characters", () => {
  const shortQuery = "q";
  const query = "q".repeat(formatters.MAX_OUTPUT_CHARS + 100);
  const emptyResultsLength =
    formatters.formatSearchResults(shortQuery, []).length + query.length - shortQuery.length;
  const results = [
    {
      videoId: "abc12345678",
      title: "Title",
      channelId: "chan1",
      channelTitle: "Creator",
      publishedAt: "2026-01-01T00:00:00Z",
      descriptionSnippet: null,
    },
  ];
  const untruncatedLength =
    formatters.formatSearchResults(shortQuery, results).length + query.length - shortQuery.length;

  assertCappedOutput(formatters.formatSearchResults(query, []), emptyResultsLength);
  assertCappedOutput(formatters.formatSearchResults(query, results), untruncatedLength);
});

test("formatIso8601Duration renders human-readable durations", () => {
  assert.equal(formatters.formatIso8601Duration("PT0S"), "0:00");
  assert.equal(formatters.formatIso8601Duration("PT45S"), "0:45");
  assert.equal(formatters.formatIso8601Duration("PT10M"), "10:00");
  assert.equal(formatters.formatIso8601Duration("PT10M30S"), "10:30");
  assert.equal(formatters.formatIso8601Duration("PT1H2M3S"), "1h 2m");
  assert.equal(formatters.formatIso8601Duration("PT"), undefined);
  assert.equal(formatters.formatIso8601Duration(null), undefined);
  assert.equal(formatters.formatIso8601Duration("not-a-duration"), undefined);
});

test("formatIso8601Duration normalizes non-canonical duration groups", () => {
  // ISO 8601 allows an overflowing seconds or minutes group; carrying the overflow
  // keeps the rendered value a readable clock duration instead of "0:90".
  assert.equal(formatters.formatIso8601Duration("PT90S"), "1:30");
  assert.equal(formatters.formatIso8601Duration("PT3600S"), "1h");
  assert.equal(formatters.formatIso8601Duration("PT1M90S"), "2:30");
  assert.equal(formatters.formatIso8601Duration("PT60M"), "1h");
  assert.equal(formatters.formatIso8601Duration("PT1H90S"), "1h 1m");
});

test("formatVideoDetailsMap renders formatted durations", () => {
  const text = formatters.formatVideoDetailsMap({
    abc12345678: {
      id: "abc12345678",
      title: "Title",
      channelId: "chan1",
      channelTitle: "Creator",
      publishedAt: "2026-01-01T00:00:00Z",
      duration: "PT10M30S",
      viewCount: 1000,
      likeCount: 50,
      commentCount: 5,
    },
  });

  assert.match(text, /duration: 10:30/);
  assert.doesNotMatch(text, /PT10M30S/);
});

test("video details normalize a non-canonical duration in text and details", () => {
  const item = {
    id: "abc12345678",
    title: "Title",
    channelId: "chan1",
    channelTitle: "Creator",
    publishedAt: "2026-01-01T00:00:00Z",
    duration: "PT1M90S",
    viewCount: 1000,
    likeCount: 50,
    commentCount: 5,
  };

  const text = formatters.formatVideoDetailsMap({ abc12345678: item });
  const compact = formatters.compactVideoDetailsMap({ abc12345678: item });

  assert.match(text, /duration: 2:30/);
  assert.doesNotMatch(text, /PT1M90S/);
  assert.doesNotMatch(text, /duration: 1:90/);
  assert.equal(compact.abc12345678?.duration, "2:30");
});

test("formatVideoDetailsMap caps its complete output and reports omitted characters", () => {
  const shortId = "short";
  const videoId = "v".repeat(formatters.MAX_OUTPUT_CHARS + 100);
  const details = {
    id: shortId,
    title: "Title",
    channelId: "chan1",
    channelTitle: "Creator",
    publishedAt: "2026-01-01T00:00:00Z",
    duration: "PT10M30S",
    viewCount: 1000,
    likeCount: 50,
    commentCount: 5,
  };
  const untruncatedLength =
    formatters.formatVideoDetailsMap({ [shortId]: details }).length + videoId.length - shortId.length;

  assertCappedOutput(formatters.formatVideoDetailsMap({ [videoId]: details }), untruncatedLength);
});

test("formatVideoDetailsMap renders details carrying out-of-range entities", () => {
  const text = formatters.formatVideoDetailsMap({
    abc12345678: {
      id: "abc12345678",
      title: "Title &#x110000;",
      channelId: "chan1",
      channelTitle: "Creator",
      publishedAt: "2026-01-01T00:00:00Z",
      duration: "PT10M30S",
      viewCount: 1000,
      likeCount: 50,
      commentCount: 5,
      description: "body &#0; tail",
    },
  });

  assert.match(text, /YOUTUBE VIDEO DETAILS/);
  assert.match(text, /duration: 10:30/);
  assert.match(text, /Title &#x110000;/);
  assert.doesNotMatch(text, /RangeError/);
  assertPrintable(text, "video details output");
});

test("truncateText appends truncation marker", () => {
  const text = formatters.truncateText("abcdefghij", 5);
  assert.match(text, /\[truncated 5 chars\]/);
});

test("truncateText ignores fake truncation markers on oversized input", () => {
  const oversized = `${"A".repeat(20)}\n\n[truncated 999 chars]`;
  const truncated = formatters.truncateText(oversized, 10);
  assert.equal(truncated, "AAAAAAAAAA\n\n[truncated 10 chars]");
});

test("truncateText preserves already-truncated output", () => {
  const original = "A".repeat(20);
  const truncated = formatters.truncateText(original, 10);
  assert.equal(formatters.truncateText(truncated, 10), truncated);
});

test("compactVideoDetailsMap uses unknown duration fallback", () => {
  const compact = formatters.compactVideoDetailsMap({
    missingDuration: {
      id: "missingDuration",
      title: "Title",
      channelId: "chan1",
      channelTitle: "Creator",
      publishedAt: "2026-01-01T00:00:00Z",
      duration: null,
      viewCount: 1,
      likeCount: 1,
      commentCount: 1,
    },
    malformedDuration: {
      id: "malformedDuration",
      title: "Title",
      channelId: "chan1",
      channelTitle: "Creator",
      publishedAt: "2026-01-01T00:00:00Z",
      duration: "PT",
      viewCount: 1,
      likeCount: 1,
      commentCount: 1,
    },
  });

  assert.equal(compact.missingDuration?.duration, "unknown");
  assert.equal(compact.malformedDuration?.duration, "unknown");
});

test("decodeHtmlEntities decodes common YouTube API entities", () => {
  assert.equal(formatters.decodeHtmlEntities("PAPA PIZZA&#39;S PRISON RUN!"), "PAPA PIZZA'S PRISON RUN!");
  assert.equal(formatters.decodeHtmlEntities("A &amp; B &lt; C"), "A & B < C");
});

test("decodeHtmlEntities keeps malformed numeric entities instead of throwing", () => {
  for (const entity of MALFORMED_NUMERIC_ENTITIES) {
    const decoded = formatters.decodeHtmlEntities(`a${entity}b`);
    assert.equal(decoded, `a${entity}b`);
    assertPrintable(decoded, `decoded "${entity}"`);
  }
});

test("decodeHtmlEntities still decodes valid entities", () => {
  assert.equal(formatters.decodeHtmlEntities("&#39;"), "'");
  assert.equal(formatters.decodeHtmlEntities("&amp;"), "&");
  assert.equal(formatters.decodeHtmlEntities("&lt;"), "<");
  assert.equal(formatters.decodeHtmlEntities("&#x1F600;"), "\u{1F600}");
});

test("formatSearchResults decodes HTML entities in titles", () => {
  const text = formatters.formatSearchResults("roblox", [
    {
      videoId: "PisjPwPA1Vo",
      title: "PAPA PIZZA&#39;S PRISON RUN!",
      channelId: "chan123",
      channelTitle: "Bacon&amp;Roblox",
      publishedAt: "2026-05-29T17:30:06Z",
      descriptionSnippet: null,
    },
  ]);

  assert.match(text, /PAPA PIZZA'S PRISON RUN!/);
  assert.doesNotMatch(text, /&#39;/);
  assert.match(text, /Bacon&Roblox/);
});

test("formatSearchResults renders results carrying out-of-range entities", () => {
  const text = formatters.formatSearchResults("roblox", [
    {
      videoId: "PisjPwPA1Vo",
      title: "A &#x110000; B",
      channelId: "chan123",
      channelTitle: "Creator &#9999999999;",
      publishedAt: "2026-05-29T17:30:06Z",
      descriptionSnippet: "snippet &#xD800; tail",
    },
  ]);

  assert.match(text, /YOUTUBE SEARCH/);
  assert.match(text, /Results: 1/);
  assert.match(text, /A &#x110000; B/);
  assert.doesNotMatch(text, /RangeError/);
  assertPrintable(text, "search output");
});

test("formatSearchResults keeps snippets compact and single-line", () => {
  const text = formatters.formatSearchResults("roblox", [
    {
      videoId: "abc12345678",
      title: "A".repeat(200),
      channelId: "chan123",
      channelTitle: "Creator",
      publishedAt: "2026-01-01T00:00:00Z",
      descriptionSnippet: `first line\n${"B".repeat(300)}`,
    },
  ]);

  const snippetLine = text.split("\n").find((line) => line.includes("snippet:"));
  assert.ok(snippetLine);
  assert.ok(snippetLine.length < 150);
  assert.doesNotMatch(snippetLine, /\[truncated/);
});

test("compactTranscriptDetails caps raw full-text details", () => {
  const compact = formatters.compactTranscriptDetails({
    abc12345678: {
      format: "full_text",
      text: "A".repeat(formatters.MAX_TRANSCRIPT_CHARS + 50),
    },
  });

  assert.match(compact.abc12345678.text, /\[truncated 50 chars\]/);

  const formatted = formatters.formatTranscriptMap(compact);
  assert.equal(formatted.match(/\[truncated 50 chars\]/g)?.length, 1);
  assert.doesNotMatch(formatted, /\[truncated \d+ chars\][\s\S]*\[truncated \d+ chars\]/);
});

test("formatTranscriptMap renders an empty outro as one explicit line", () => {
  const text = formatters.formatTranscriptMap({
    test1234567: {
      format: "key_segments",
      hook: "short video opening",
      outro: "",
    },
  });

  const lines = text.split("\n");
  assert.ok(lines.includes("outro: nothing after the hook window"));
  assert.ok(!lines.some((line) => line.trim() === "outro:"), "no outro heading over a blank block");
  assert.ok(!/outro: nothing after the hook window\n/.test(text), "the empty-outro line carries no block after it");
  assert.match(text, /hook:\nshort video opening/);
});

test("formatTranscriptMap keeps a non-empty outro unchanged", () => {
  const text = formatters.formatTranscriptMap({
    test1234567: {
      format: "key_segments",
      hook: "opening",
      outro: "closing",
    },
  });

  assert.match(text, /outro:\nclosing/);
  assert.doesNotMatch(text, /nothing after the hook window/);
});

test("formatTranscriptMap decodes HTML entities in transcript text", () => {
  const text = formatters.formatTranscriptMap({
    test1234567: {
      format: "key_segments",
      hook: "you&#39;re not subscribed",
      outro: "I&#39;m out.",
    },
  });

  assert.match(text, /you're not subscribed/);
  assert.match(text, /I'm out\./);
  assert.doesNotMatch(text, /&#39;/);
});

test("formatTranscriptMap renders transcripts carrying out-of-range entities", () => {
  const text = formatters.formatTranscriptMap({
    abc12345678: {
      format: "full_text",
      text: "bad &#x110000; entity &#9999999999;",
    },
  });

  assert.match(text, /YOUTUBE TRANSCRIPTS/);
  assert.match(text, /format: full_text/);
  assert.match(text, /bad &#x110000; entity &#9999999999;/);
  assert.doesNotMatch(text, /RangeError/);
  assertPrintable(text, "transcript output");
});

test("formatTranscriptMap caps its complete output and reports omitted characters", () => {
  const shortId = "short";
  const videoId = "t".repeat(formatters.MAX_OUTPUT_CHARS + 100);
  const transcript = { format: "full_text", text: "Transcript text." };
  const untruncatedLength =
    formatters.formatTranscriptMap({ [shortId]: transcript }).length + videoId.length - shortId.length;

  assertCappedOutput(formatters.formatTranscriptMap({ [videoId]: transcript }), untruncatedLength);
});

test("formatTranscriptMap renders unavailable diagnostics in mixed transcript output", () => {
  const text = formatters.formatTranscriptMap(
    {
      success1234: {
        format: "key_segments",
        hook: "intro",
        outro: "outro",
      },
      missing1234: null,
    },
    {
      missing1234: {
        reasonCode: "language_unavailable",
        lang: "ja",
        message: "Transcript language \"ja\" is unavailable. Available languages include en.",
        nextAction: "Retry with an available caption language.",
        availableLangs: ["en"],
      },
    },
  );

  assert.match(text, /## success1234/);
  assert.match(text, /format: key_segments/);
  assert.match(text, /## missing1234/);
  assert.match(text, /transcript unavailable/);
  assert.match(text, /lang: ja/);
  assert.match(text, /reason: language_unavailable/);
  assert.match(text, /next action: Retry with an available caption language\./);
});

test("extractHook keeps only early segments", () => {
  const segments = [
    { offset: 0, duration: 1, text: "intro" },
    { offset: 35, duration: 1, text: "still hook" },
    { offset: 45, duration: 1, text: "body" },
  ];
  assert.equal(transcriptTesting.extractHook(segments), "intro still hook");
});

test("extractOutro keeps trailing segments", () => {
  const segments = [
    { offset: 0, duration: 1, text: "start" },
    { offset: 120, duration: 1, text: "ending soon" },
    { offset: 130, duration: 1, text: "final CTA" },
  ];
  assert.equal(transcriptTesting.extractOutro(segments), "ending soon final CTA");
});

test("extractOutro preserves input order for unsorted segments", () => {
  const segments = [
    { offset: 130, text: "last" },
    { offset: 0, text: "outside outro" },
    { offset: 120, text: "ending soon" },
  ];

  assert.equal(transcriptTesting.extractOutro(segments), "last ending soon");
});
