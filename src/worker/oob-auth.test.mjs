import assert from "node:assert/strict";
import test from "node:test";
import { verifyViewer } from "./oob-auth.ts";

const credentials = {
  OOB_VIEW_USERNAME: "owner",
  OOB_VIEW_PASSWORD: "owner-test-password",
  OOB_VIEW_WORK_USERNAME: "colleague",
  OOB_VIEW_WORK_PASSWORD: "colleague-test-password",
  OOB_VIEW_WORK_EXPIRES_AT: "2026-12-30T00:00:00Z",
};

test("primary and temporary accounts work before expiry", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  assert.equal(verifyViewer("owner", "owner-test-password", credentials, now), true);
  assert.equal(verifyViewer("colleague", "colleague-test-password", credentials, now), true);
  assert.equal(verifyViewer("colleague", "wrong", credentials, now), false);
});

test("temporary account expires without affecting the primary account", () => {
  const now = Date.parse(credentials.OOB_VIEW_WORK_EXPIRES_AT);
  assert.equal(verifyViewer("colleague", "colleague-test-password", credentials, now), false);
  assert.equal(verifyViewer("owner", "owner-test-password", credentials, now), true);
});

test("incomplete or invalid temporary configuration cannot authenticate", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  assert.equal(verifyViewer("colleague", "colleague-test-password", { ...credentials, OOB_VIEW_WORK_EXPIRES_AT: undefined }, now), false);
  assert.equal(verifyViewer("colleague", "colleague-test-password", { ...credentials, OOB_VIEW_WORK_PASSWORD: undefined }, now), false);
});
