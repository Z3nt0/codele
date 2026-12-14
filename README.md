# Codele

## Features
- Generate a new word each day and store it in the database
- Leaderboard to track top players
- Improved and responsive user interface
- IT-themed gameplay experience

## Tech Stack
- Next.js 15.4.1
- Tailwind CSS v4 
- TypeScript
- shadcn/ui
- PostgreSQL + Prisma ORM
- Motion.dev for animations
- Google Gemini (`@google/genai`) for AI-generated words, hints, and fun facts

## How the daily word works

The puzzle day is the calendar date in Asia/Manila, computed on the server.

1. **AI prefill.** `GET /api/cron/prefill-words` runs daily (see `vercel.json`). It asks Gemini for candidate
   words with a definition, a hint, and a fun fact, screens them in code (exactly five letters A-Z, never used,
   not in the curated list, hint does not reveal the word, no control characters), confirms each word has an
   entry in the Free Dictionary API (dictionaryapi.dev) just before assigning it, and assigns the survivors to
   any of the next 7 days that have no word yet. Days it cannot fill are left empty. If the dictionary is
   unreachable, the candidate is rejected rather than trusted.
2. **Curated fallback.** `GET /api/word-of-day` returns the day's stored word. If the day has none, it assigns
   the next unused word from `src/lib/word-of-day/word-list.ts`. The game never waits on the AI, and a word
   is never repeated.

The database's unique constraints on `WordOfDay.date` and `WordOfDay.word` keep concurrent requests and
overlapping cron runs from assigning two words to one day.

## Guess validation

Pressing Enter checks the guess in the browser, with no network call (`src/lib/game/guess-check.ts`):

- Fewer than five letters: "Not enough letters", the row shakes, and the guess is not used.
- Not a known word: "Not in word list", the row shakes, and the guess is not used.
- Otherwise the guess is submitted.

A guess is a known word if it is today's answer or appears in the allowed-guess list. The list is every
five-letter word in the public-domain [ENABLE](https://github.com/dolph/dictionary) word list
(`src/lib/game/enable-five-letter-words.ts`) plus a few IT words it lacks. Today's answer is always accepted,
so an AI-generated word that is missing from the list can still be guessed. A test keeps every word in the
curated fallback list in the allowed-guess list.

To regenerate the ENABLE data: download `enable1.txt`, keep the lines matching `^[a-z]{5}$`, uppercase and
sort them.

## Accounts

Authentication uses [Better Auth](https://www.better-auth.com) with its Prisma adapter, mounted at
`/api/auth/*` (`src/lib/auth/server.ts`). Players can:

- **Create an account** with email, password (8+ characters) and a username, and sign in with either the email
  or the username.
- **Continue with GitHub**, shown only when the GitHub variables are set. The username defaults to the GitHub
  login; if that is taken or invalid, a numeric suffix or a cleaned-up version is used.

Usernames are 3-39 letters, digits, `_` or `-`, start and end with a letter or digit, and are stored lowercase.
`/api/game-result` reads the player from the session cookie; it never trusts a user ID in the request body.

To enable GitHub sign-in, create an OAuth app at GitHub → Settings → Developer settings → OAuth Apps with the
callback URL `<BETTER_AUTH_URL>/api/auth/callback/github`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | yes | Random string of at least 32 characters, used to sign session cookies. Generate with `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | yes | The app's public base URL, e.g. `http://localhost:3000` locally. |
| `GITHUB_CLIENT_ID` | for GitHub sign-in | Client ID of the GitHub OAuth app. |
| `GITHUB_CLIENT_SECRET` | for GitHub sign-in | Client secret of the GitHub OAuth app. |
| `GEMINI_API_KEY` | for AI words | Google AI Studio API key. Without it, every day uses the curated list. |
| `GEMINI_MODEL` | no | Gemini model ID. Defaults to `gemini-3.8-flash`. |
| `CRON_SECRET` | for AI words | Random string of at least 16 characters. Vercel sends it as `Authorization: Bearer <secret>`; the prefill endpoint rejects every other request. |

On the Gemini free tier, Google may use prompts and responses to improve its products. The prompts contain only
game words, never player data.

To run the prefill manually:

```sh
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/prefill-words
```

## Scripts

- `npm run dev` / `npm run build` / `npm run lint`
- `npm test` runs the unit tests with Node's built-in test runner
- `npx prisma migrate deploy` applies database migrations
