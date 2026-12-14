import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveNewUserUsername } from "./new-user-username.ts";

const free = async () => false;

describe("resolveNewUserUsername", () => {
  it("keeps a username the user chose", async () => {
    const result = await resolveNewUserUsername({ username: "z3nt0", email: "a@b.co" }, "/sign-up/email", free);
    assert.deepEqual(result, { kind: "keep" });
  });

  it("rejects an email sign-up without a username", async () => {
    for (const username of [undefined, null, ""]) {
      const result = await resolveNewUserUsername({ username, email: "a@b.co", name: "Ann" }, "/sign-up/email", free);
      assert.deepEqual(result, { kind: "missing" }, String(username));
    }
  });

  it("derives a username from the GitHub login carried in displayUsername", async () => {
    const result = await resolveNewUserUsername(
      { displayUsername: "Octo-Cat", name: "The Octocat", email: "octo@github.com" },
      "/callback/:id",
      free,
    );
    assert.deepEqual(result, { kind: "assign", username: "octo-cat" });
  });

  it("falls back to the name, then the email, when there is no login", async () => {
    assert.deepEqual(await resolveNewUserUsername({ name: "Jane Doe", email: "j@x.io" }, "/callback/:id", free), {
      kind: "assign",
      username: "jane-doe",
    });
    assert.deepEqual(await resolveNewUserUsername({ name: "", email: "dev.ops@x.io" }, "/callback/:id", free), {
      kind: "assign",
      username: "dev-ops",
    });
  });

  it("adds a numeric suffix when the derived username is taken", async () => {
    const taken = new Set(["octo-cat"]);
    const result = await resolveNewUserUsername(
      { displayUsername: "octo-cat", email: "o@x.io" },
      "/callback/:id",
      async (name) => taken.has(name),
    );
    assert.deepEqual(result, { kind: "assign", username: "octo-cat-2" });
  });

  it("derives a username for creations outside an HTTP request", async () => {
    const result = await resolveNewUserUsername({ email: "ops@x.io" }, undefined, free);
    assert.deepEqual(result, { kind: "assign", username: "ops" });
  });
});
