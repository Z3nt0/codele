export function Footer() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-1 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <p>A new word every day.</p>
        <p>&copy; {new Date().getFullYear()} Codele</p>
      </div>
    </footer>
  );
}
