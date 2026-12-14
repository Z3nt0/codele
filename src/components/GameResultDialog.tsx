import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/Confetti";
import { cn } from "@/lib/utils";

export type GameOutcome = "won" | "lost";

interface GameResultDialogProps {
  isOpen: boolean;
  onClose: () => void;
  outcome: GameOutcome;
  guessCount: number;
  maxGuesses: number;
  word: string;
  definition: string;
  funFact: string | null;
}

export function GameResultDialog({
  isOpen,
  onClose,
  outcome,
  guessCount,
  maxGuesses,
  word,
  definition,
  funFact,
}: GameResultDialogProps) {
  const won = outcome === "won";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-6 p-8 sm:max-w-[420px]">
        <DialogHeader className="items-center gap-2 text-center sm:text-center">
          <DialogTitle className="font-display text-3xl font-semibold tracking-tight">
            {won ? "Solved." : "So close."}
          </DialogTitle>
          <DialogDescription>
            {won
              ? `You got it in ${guessCount} of ${maxGuesses}.`
              : "Today's word was"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center gap-1.5" aria-label={`The word was ${word}`}>
          {word.split("").map((letter, index) => (
            <span
              key={index}
              className={cn(
                "flex size-11 items-center justify-center rounded-lg text-xl font-bold",
                won ? "bg-correct text-correct-foreground" : "bg-primary text-primary-foreground",
              )}
            >
              {letter}
            </span>
          ))}
        </div>

        <div className="grid gap-3 text-center">
          <p className="text-[15px] leading-relaxed text-foreground">{definition}</p>
          {funFact && (
            <p className="rounded-2xl bg-secondary px-4 py-3 text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Fun fact</span> · {funFact}
            </p>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground">Come back tomorrow for a new word.</p>

        <DialogClose asChild>
          <Button size="lg" className="w-full">
            Done
          </Button>
        </DialogClose>

        {won && <Confetti />}
      </DialogContent>
    </Dialog>
  );
}
