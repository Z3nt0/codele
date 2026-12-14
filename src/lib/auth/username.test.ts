import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidUsername, pickAvailableUsername, usernameSeed } from "./username.ts";

describe("isValidUsername", () => {
  it("accepts 3-39 letters, digits, '_' or '-' that start and end with a letter or digit, in any case", () => {
    for (const username of ["abc", "Z3nt0_dev", "octo-cat", "a".repeat(39)]) {
      assert.equal(isValidUsername(username), true, username);
    }
  });

  it("rejects other lengths, characters, and edges", () => {
    for (const username of ["ab", "a".repeat(40), "has space", "émile", "dot.name", "-lead", "trail_", ""]) {
      assert.equal(isValidUsername(username), false, username);
    }
  });
});

describe("usernameSeed", () => {
  it("keeps a valid GitHub login, lowercased", () => {
    assert.equal(usernameSeed("Octo-Cat"), "octo-cat");
  });

  it("turns a display name or email into a valid base", () => {
    assert.equal(usernameSeed("Jane Q. Public"), "jane-q-public");
    assert.equal(usernameSeed("jane.doe+tag@example.com"), "jane-doe-tag");
    assert.equal(usernameSeed("__Émile__"), "mile");
  });

  it("pads seeds that are too short and trims seeds that are too long", () => {
    assert.equal(usernameSeed("ab"), "ab-player");
    assert.equal(usernameSeed("x"), "x-player");
    assert.equal(usernameSeed("!!!"), "player");
    assert.equal(usernameSeed("a".repeat(50)).length, 39);
    assert.equal(isValidUsername(usernameSeed(`${"a".repeat(38)}-b`)), true);
  });
});

describe("pickAvailableUsername", () => {
  it("returns the seed when it is free", async () => {
    assert.equal(await pickAvailableUsername("octo", async () => false), "octo");
  });

  it("appends the lowest free numeric suffix when the seed is taken", async () => {
    const taken = new Set(["octo", "octo-2", "octo-3"]);
    assert.equal(await pickAvailableUsername("octo", async (name) => taken.has(name)), "octo-4");
  });

  it("keeps suffixed names within the length limit", async () => {
    const seed = "a".repeat(39);
    const result = await pickAvailableUsername(seed, async (name) => name === seed);
    assert.equal(result, `${"a".repeat(37)}-2`);
    assert.equal(isValidUsername(result), true);
  });

  it("gives up after a bounded number of attempts", async () => {
    await assert.rejects(pickAvailableUsername("octo", async () => true), /No available username/);
  });
});
