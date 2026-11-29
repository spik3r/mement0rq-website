import assert from "node:assert/strict";
import test from "node:test";
import { FeedError, lookupCollectorHits } from "./collector-lookup.ts";

const token = "a".repeat(24);
const response = JSON.stringify({ hits: [
  { timestamp: "2026-11-29T00:00:00Z", method: "GET", path: `/oob/${token}`, event_type: "callback_hit", headers_present: ["accept"] },
  { timestamp: "2026-11-29T00:00:00Z", method: "GET", path: `/oob/hits?token=${token}`, event_type: "hits_query" },
] });

test("private feed failure falls back to public callback records", async () => {
  const calls = [];
  const readFeed = async (url, credential) => {
    calls.push({ url, credential });
    if (calls.length === 1) throw new FeedError(401);
    return response;
  };
  const result = await lookupCollectorHits(token, "admin-token", readFeed);
  assert.match(result.source, /public metadata; full details unavailable/);
  assert.equal(result.hits.length, 1);
  assert.equal(result.hits[0].eventType, "callback_hit");
  assert.equal(new URL(calls[0].url).pathname, "/oob/admin/hits");
  assert.equal(calls[0].credential, "admin-token");
  assert.equal(new URL(calls[1].url).pathname, "/oob/hits");
  assert.equal(calls[1].credential, undefined);
});

test("collector token rejection is not retried as an outage", async () => {
  let calls = 0;
  await assert.rejects(() => lookupCollectorHits(token, "admin-token", async () => {
    calls += 1;
    throw new FeedError(400);
  }), { status: 400 });
  assert.equal(calls, 1);
});
