import test from "node:test";
import assert from "node:assert/strict";

import {
  CONSENT_STORAGE_KEY,
  buildAnalyticsEventParams,
  createSearchTracker,
  isLoopbackHost,
  sanitizeSearchTerm,
} from "../src/client/analytics.mjs";

test("isLoopbackHost skips local development hosts and permits production domains", () => {
  assert.equal(isLoopbackHost("localhost"), true);
  assert.equal(isLoopbackHost("127.0.0.1"), true);
  assert.equal(isLoopbackHost("[::1]"), true);
  assert.equal(isLoopbackHost(""), true);
  assert.equal(isLoopbackHost("langhebogdan.github.io"), false);
});

test("sanitizeSearchTerm normalizes whitespace, limits length, and redacts emails", () => {
  assert.equal(sanitizeSearchTerm("  creamed   spinach  "), "creamed spinach");
  assert.equal(
    sanitizeSearchTerm("contact me@example.com for soup"),
    "contact [redacted] for soup",
  );
  assert.equal(sanitizeSearchTerm("a".repeat(150)).length, 100);
});

test("createSearchTracker debounces, deduplicates, flags zero_results, and supports flush/cancel", () => {
  const events = [];
  const timers = new Map();
  let nextId = 1;

  const tracker = createSearchTracker({
    onTrack: (payload) => events.push(payload),
    delayMs: 800,
    minLength: 2,
    setTimeoutFn: (fn) => {
      const id = nextId++;
      timers.set(id, fn);
      return id;
    },
    clearTimeoutFn: (id) => {
      timers.delete(id);
    },
  });

  // Below minLength is ignored
  tracker.schedule({ query: "s", resultsCount: 3, category: "", tag: "" });
  assert.equal(timers.size, 0);

  // Rapid typing replaces timer; only latest term fires
  tracker.schedule({ query: "sp", resultsCount: 2, category: "", tag: "" });
  tracker.schedule({ query: "spinach", resultsCount: 1, category: "Sides", tag: "" });
  assert.equal(timers.size, 1);

  for (const fn of timers.values()) fn();
  timers.clear();

  assert.deepEqual(events, [
    {
      search_term: "spinach",
      results_count: 1,
      zero_results: false,
      category_filter: "Sides",
      tag_filter: "(all)",
    },
  ]);

  // Duplicate search does not emit twice
  tracker.schedule({ query: "Spinach", resultsCount: 1, category: "Sides", tag: "" });
  assert.equal(tracker.flush(), false);
  assert.equal(events.length, 1);

  // Zero-result search is flagged cleanly on flush
  tracker.schedule({ query: "lasagna", resultsCount: 0, category: "", tag: "" });
  assert.equal(tracker.flush(), true);
  assert.equal(events.length, 2);
  assert.equal(events[1].search_term, "lasagna");
  assert.equal(events[1].zero_results, true);

  // Cancel prevents scheduled send
  tracker.schedule({ query: "tiramisu", resultsCount: 0, category: "", tag: "" });
  tracker.cancel();
  assert.equal(tracker.flush(), false);
  assert.equal(events.length, 2);
});

test("preserves lbl_analytics_consent storage key and attaches content_language to event params", () => {
  assert.equal(CONSENT_STORAGE_KEY, "lbl_analytics_consent");
  assert.deepEqual(
    buildAnalyticsEventParams({ recipe_slug: "scovergi-vegan-romanian-doughnuts" }, "ro"),
    {
      content_language: "ro",
      recipe_slug: "scovergi-vegan-romanian-doughnuts",
    },
  );
  assert.deepEqual(
    buildAnalyticsEventParams({ content_language: "en", recipe_slug: "pancakes" }, "ro"),
    {
      content_language: "en",
      recipe_slug: "pancakes",
    },
  );
});
