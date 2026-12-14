"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HintRevealProps {
  hint: string;
}

export function HintReveal({ hint }: HintRevealProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  if (isRevealed) {
    return (
      <p
        className="max-w-xs rounded-2xl bg-muted px-4 py-2.5 text-center text-sm text-muted-foreground animate-in fade-in-0 zoom-in-95"
        aria-live="polite"
      >
        <span className="font-medium text-foreground">Hint</span> · {hint}
      </p>
    );
  }

  return (
    <Button variant="secondary" size="sm" onClick={() => setIsRevealed(true)}>
      <Lightbulb aria-hidden="true" />
      Show hint
    </Button>
  );
}
