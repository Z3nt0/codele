const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{1,37}[a-z0-9]$/i;
export const MIN_USERNAME_LENGTH = 3;
export const MAX_USERNAME_LENGTH = 39;
const FALLBACK_USERNAME = "player";
const MAX_SUFFIX_ATTEMPTS = 50;

export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value);
}

function trimEdges(value: string): string {
  return value.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
}

export function usernameSeed(source: string): string {
  const localPart = source.includes("@") ? source.slice(0, source.indexOf("@")) : source;
  const cleaned = trimEdges(localPart.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/-{2,}/g, "-"));
  if (cleaned.length === 0) {
    return FALLBACK_USERNAME;
  }
  if (cleaned.length < MIN_USERNAME_LENGTH) {
    return `${cleaned}-${FALLBACK_USERNAME}`;
  }
  return trimEdges(cleaned.slice(0, MAX_USERNAME_LENGTH));
}

function withSuffix(seed: string, suffix: number): string {
  const tail = `-${suffix}`;
  return `${trimEdges(seed.slice(0, MAX_USERNAME_LENGTH - tail.length))}${tail}`;
}

export async function pickAvailableUsername(seed: string, isTaken: (username: string) => Promise<boolean>): Promise<string> {
  if (!(await isTaken(seed))) {
    return seed;
  }
  for (let suffix = 2; suffix <= MAX_SUFFIX_ATTEMPTS + 1; suffix++) {
    const candidate = withSuffix(seed, suffix);
    if (!(await isTaken(candidate))) {
      return candidate;
    }
  }
  throw new Error(`No available username for "${seed}" after ${MAX_SUFFIX_ATTEMPTS} attempts.`);
}
