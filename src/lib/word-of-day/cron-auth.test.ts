import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isAuthorizedCronRequest } from "./cron-auth.ts";

const SECRET = "a-sufficiently-long-cron-secret";

describe("isAuthorizedCronRequest", () => {
  it("accepts the exact bearer secret", () => {
    assert.equal(isAuthorizedCronRequest(`Bearer ${SECRET}`, SECRET), true);
  });

  it("rejects a missing or wrong authorization header", () => {
    assert.equal(isAuthorizedCronRequest(null, SECRET), false);
    assert.equal(isAuthorizedCronRequest(`Bearer ${SECRET}x`, SECRET), false);
    assert.equal(isAuthorizedCronRequest(SECRET, SECRET), false);
  });

  it("fails closed when the secret is not configured or too short", () => {
    assert.equal(isAuthorizedCronRequest("Bearer ", undefined), false);
    assert.equal(isAuthorizedCronRequest("Bearer ", ""), false);
    assert.equal(isAuthorizedCronRequest("Bearer short", "short"), false);
  });
});
