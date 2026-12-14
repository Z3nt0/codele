import { pickAvailableUsername, usernameSeed } from "./username.ts";

export const EMAIL_SIGN_UP_PATH = "/sign-up/email";

export interface NewUserIdentity {
  readonly email: string;
  readonly username?: string | null;
  readonly displayUsername?: string | null;
  readonly name?: string | null;
}

export type NewUserUsername =
  | { readonly kind: "keep" }
  | { readonly kind: "missing" }
  | { readonly kind: "assign"; readonly username: string };

function firstPresent(...values: ReadonlyArray<string | null | undefined>): string {
  return values.find((value): value is string => typeof value === "string" && value.trim().length > 0) ?? "";
}

export async function resolveNewUserUsername(
  user: NewUserIdentity,
  path: string | undefined,
  isTaken: (username: string) => Promise<boolean>,
): Promise<NewUserUsername> {
  if (user.username) {
    return { kind: "keep" };
  }
  if (path === EMAIL_SIGN_UP_PATH) {
    return { kind: "missing" };
  }
  const seed = usernameSeed(firstPresent(user.displayUsername, user.name, user.email));
  return { kind: "assign", username: await pickAvailableUsername(seed, isTaken) };
}
