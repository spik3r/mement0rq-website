#!/usr/bin/env bash
# Run in a disposable checkout. Only the Vite client environment is built.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
model=src/react-app/site-model.json
temp=$(mktemp -d)
cp "$model" "$temp/site-model.json"
server_pid=
cleanup() {
  if [[ -n "$server_pid" ]]; then kill "$server_pid" 2>/dev/null || true; fi
  cp "$temp/site-model.json" "$model"
  rm -f "$temp/site-model.json" "$temp/origin"
  rmdir "$temp"
}
trap cleanup EXIT

go version
go -C editorial test -count=1 ./...
test "$(go -C editorial run . ../src/react-app/site-model.json)" = '["AiRecon","GettingStarted"]'
node --test editorial/eligibility.test.mjs
npm run model:check
node node_modules/typescript/bin/tsc -b
if [[ -n "${CHROMIUM_EXECUTABLE:-}" ]]; then "$CHROMIUM_EXECUTABLE" --version; fi

build() {
  node --input-type=module <<'JS'
import { createBuilder } from 'vite';
const builder = await createBuilder({ mode: 'production' });
const client = builder.environments.client;
if (!client || client.config.consumer !== 'client') throw new Error('Missing Vite client environment');
await builder.build(client);
JS
}

observe() {
  : > "$temp/origin"
  node editorial/acceptance/serve.mjs dist/client > "$temp/origin" &
  server_pid=$!
  for _ in {1..50}; do
    [[ -s "$temp/origin" ]] && break
    kill -0 "$server_pid"
    sleep 0.1
  done
  origin=$(cat "$temp/origin")
  [[ "$origin" =~ ^http://127\.0\.0\.1:[0-9]+$ ]]
  node editorial/acceptance/browser-run.mjs "$origin" "$1"
  kill "$server_pid"
  wait "$server_pid" 2>/dev/null || true
  server_pid=
}

build
# This expected manifest was frozen outside the checkout by an independent build.
(cd dist/client && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) |
  diff -u editorial/acceptance/clean-client.sha256 -
node scripts/verify-site-acceptance.mjs
observe clean

# Mutate only a disposable input; the EXIT trap restores it even on failure.
node --input-type=module - "$model" <<'JS'
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
const path = process.argv[2];
const model = JSON.parse(readFileSync(path, 'utf8'));
const matches = model.articles.filter(article => article.id === 'GettingStarted');
assert.equal(matches.length, 1);
assert.equal(matches[0].editoriallyReviewed, true);
matches[0].editoriallyReviewed = false;
writeFileSync(path, JSON.stringify(model));
JS
build
observe disabled
