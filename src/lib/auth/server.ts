import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { username } from "better-auth/plugins/username";
import prisma from "@/lib/prisma";
import { resolveNewUserUsername } from "./new-user-username.ts";
import { isValidUsername, MAX_USERNAME_LENGTH, MIN_USERNAME_LENGTH } from "./username.ts";

function optionalString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

async function isUsernameTaken(candidate: string): Promise<boolean> {
  return (await prisma.user.count({ where: { username: candidate } })) > 0;
}

export function isGithubSignInEnabled(): boolean {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
}

function githubProvider() {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return {};
  }
  return {
    github: {
      clientId,
      clientSecret,
      mapProfileToUser: (profile: { login: string }) => ({ displayUsername: profile.login }),
    },
  };
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  advanced: { database: { generateId: "serial" } },
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
  socialProviders: githubProvider(),
  plugins: [
    username({
      minUsernameLength: MIN_USERNAME_LENGTH,
      maxUsernameLength: MAX_USERNAME_LENGTH,
      usernameValidator: isValidUsername,
    }),
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          const decision = await resolveNewUserUsername(
            {
              email: user.email,
              name: user.name,
              username: optionalString(user.username),
              displayUsername: optionalString(user.displayUsername),
            },
            context?.path,
            isUsernameTaken,
          );
          switch (decision.kind) {
            case "keep":
              return;
            case "missing":
              throw new APIError("BAD_REQUEST", { message: "Username is required." });
            case "assign":
              return { data: { ...user, username: decision.username } };
            default: {
              const unhandled: never = decision;
              return unhandled;
            }
          }
        },
      },
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
