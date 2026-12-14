import { createHash, timingSafeEqual } from "node:crypto";

const MINIMUM_SECRET_LENGTH = 16;

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function isAuthorizedCronRequest(authorizationHeader: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < MINIMUM_SECRET_LENGTH || authorizationHeader === null) {
    return false;
  }
  return timingSafeEqual(digest(authorizationHeader), digest(`Bearer ${secret}`));
}
