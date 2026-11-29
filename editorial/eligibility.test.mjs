import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { validate } from "./generated/validator.ts";

const cases = JSON.parse(readFileSync(new URL("./testdata/eligibility.json", import.meta.url), "utf8"));
for (const { name, input, want } of cases) {
  test(name, () => assert.equal(validate(input), want));
}
