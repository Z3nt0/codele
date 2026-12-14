import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { keyboardCommand, type KeyInput } from "./keyboard-command.ts";

const press = (key: string, overrides: Partial<KeyInput> = {}): KeyInput => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  isComposing: false,
  repeat: false,
  focusOwnsKeys: false,
  ...overrides,
});

describe("keyboardCommand", () => {
  it("maps letters to uppercase in either case", () => {
    assert.equal(keyboardCommand(press("a")), "A");
    assert.equal(keyboardCommand(press("Z")), "Z");
  });

  it("maps Enter to ENTER and Backspace or Delete to DEL", () => {
    assert.equal(keyboardCommand(press("Enter")), "ENTER");
    assert.equal(keyboardCommand(press("Backspace")), "DEL");
    assert.equal(keyboardCommand(press("Delete")), "DEL");
  });

  it("ignores keys that are not part of the game", () => {
    for (const key of ["1", " ", "Tab", "Escape", "ArrowLeft", "é", "Shift", "F5"]) {
      assert.equal(keyboardCommand(press(key)), null, key);
    }
  });

  it("leaves shortcuts with Ctrl, Cmd or Alt to the browser", () => {
    assert.equal(keyboardCommand(press("r", { ctrlKey: true })), null);
    assert.equal(keyboardCommand(press("c", { metaKey: true })), null);
    assert.equal(keyboardCommand(press("Enter", { altKey: true })), null);
  });

  it("ignores keys typed into a text field or dialog", () => {
    assert.equal(keyboardCommand(press("a", { focusOwnsKeys: true })), null);
    assert.equal(keyboardCommand(press("Enter", { focusOwnsKeys: true })), null);
  });

  it("ignores IME composition", () => {
    assert.equal(keyboardCommand(press("a", { isComposing: true })), null);
  });

  it("ignores auto-repeat except for deleting", () => {
    assert.equal(keyboardCommand(press("Enter", { repeat: true })), null);
    assert.equal(keyboardCommand(press("a", { repeat: true })), null);
    assert.equal(keyboardCommand(press("Backspace", { repeat: true })), "DEL");
  });
});
