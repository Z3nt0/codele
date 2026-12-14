import { DailyGame } from "@/components/DailyGame";
import { isGithubSignInEnabled } from "@/lib/auth/server";

export default function HomePage() {
  return <DailyGame githubEnabled={isGithubSignInEnabled()} />;
}
