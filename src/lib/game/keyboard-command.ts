export type KeyboardCommand = "ENTER" | "DEL" | string;

export interface KeyInput {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly isComposing: boolean;
  readonly repeat: boolean;
  readonly focusOwnsKeys: boolean;
}

const LETTER = /^[a-z]$/i;

export function keyboardCommand(input: KeyInput): KeyboardCommand | null {
  if (input.ctrlKey || input.metaKey || input.altKey || input.isComposing || input.focusOwnsKeys) {
    return null;
  }
  if (input.key === "Backspace" || input.key === "Delete") {
    return "DEL";
  }
  if (input.repeat) {
    return null;
  }
  if (input.key === "Enter") {
    return "ENTER";
  }
  return LETTER.test(input.key) ? input.key.toUpperCase() : null;
}
