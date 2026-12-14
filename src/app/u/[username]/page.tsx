import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AnimatedCount } from "@/components/AnimatedCount";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { StreakCalendar } from "@/components/profile/StreakCalendar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { auth } from "@/lib/auth/server";
import { isValidUsername } from "@/lib/auth/username";
import { getPlayerProfile, type PlayerProfile } from "@/lib/game/player-results";
import { addDays, manilaDayKey } from "@/lib/word-of-day/day-key";

type ProfilePageProps = {
  params: Promise<{ username: string }>;
};

const joinedFormatter = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

function calendarSummary(profile: PlayerProfile, todayKey: string, isOwnProfile: boolean): string {
  if (profile.summary.played === 0) {
    return isOwnProfile
      ? "Your first square appears when you finish a daily word while signed in."
      : `${profile.displayName} hasn’t finished a daily word yet.`;
  }
  const since = addDays(todayKey, -364);
  const recent = profile.results.filter((result) => result.dayKey >= since);
  const solved = recent.filter((result) => result.won).length;
  return `${plural(recent.length, "day", "days")} played in the past year, ${solved} solved.`;
}

function Stat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="order-2 text-sm text-muted-foreground">{label}</dt>
      <dd className="order-1 font-display text-2xl font-semibold tracking-tight tabular-nums">
        {value}
        {unit ? <span className="ml-1 text-base font-normal text-muted-foreground">{unit}</span> : null}
      </dd>
    </div>
  );
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  return { title: `${decodeURIComponent(username)} · Codele` };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const username = decodeURIComponent((await params).username);
  if (!isValidUsername(username)) {
    notFound();
  }

  const todayKey = manilaDayKey(new Date());
  const [profile, session] = await Promise.all([
    getPlayerProfile(username, todayKey),
    auth.api.getSession({ headers: await headers() }),
  ]);
  if (!profile) {
    notFound();
  }

  const isOwnProfile = session?.user.username === profile.username;
  const { summary } = profile;
  const winRate = summary.played === 0 ? 0 : Math.round((summary.won / summary.played) * 100);
  const playedToday = profile.results.some((result) => result.dayKey === todayKey);

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex items-center gap-5">
        <PlayerAvatar name={profile.displayName} image={profile.image} size={72} />
        <div className="min-w-0">
          <h1 className="truncate font-display text-3xl font-semibold tracking-tight sm:text-4xl">{profile.displayName}</h1>
          <p className="mt-1 text-muted-foreground">
            @{profile.username} · Joined {joinedFormatter.format(new Date(`${profile.joinedOn}T00:00:00Z`))}
          </p>
        </div>
      </header>

      <Card className="gap-0 py-0 sm:flex-row">
        <div className="flex flex-col justify-center gap-1 border-b px-6 py-6 sm:w-64 sm:border-r sm:border-b-0">
          <p className="font-display text-5xl font-semibold tracking-tight tabular-nums">
            <AnimatedCount value={summary.currentStreak} />
            <span className="ml-2 text-lg font-normal text-muted-foreground">{summary.currentStreak === 1 ? "day" : "days"}</span>
          </p>
          <p className="text-sm text-muted-foreground">Current streak</p>
          {isOwnProfile && !playedToday && summary.currentStreak > 0 ? (
            <p className="mt-2 text-sm">Solve today&apos;s word to keep it going.</p>
          ) : null}
        </div>
        <dl className="grid flex-1 grid-cols-3 gap-4 px-6 py-6">
          <Stat value={String(summary.maxStreak)} unit={summary.maxStreak === 1 ? "day" : "days"} label="Best streak" />
          <Stat value={String(summary.played)} label="Played" />
          <Stat value={summary.played === 0 ? "–" : `${winRate}%`} label="Solved" />
        </dl>
      </Card>

      <Card className="gap-5 px-6">
        <h2 className="font-display text-lg font-semibold tracking-tight">Daily history</h2>
        <StreakCalendar results={profile.results} todayKey={todayKey} summary={calendarSummary(profile, todayKey, isOwnProfile)} />
        {isOwnProfile && summary.played === 0 ? (
          <Button asChild size="sm" className="self-start">
            <Link href="/">Play today&apos;s word</Link>
          </Button>
        ) : null}
      </Card>
    </div>
  );
}
