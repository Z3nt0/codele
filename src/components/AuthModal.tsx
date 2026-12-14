"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Github, LogOut, UserRound } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayerAvatar } from "./PlayerAvatar";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import { LogoMark, LogoWordmark } from "./Logo";

export type AuthMode = "login" | "register";

type AuthResult = { error: { message?: string } | null };

type AccountControlProps = {
  githubEnabled: boolean;
  triggerClassName?: string;
};

type AuthFormProps = {
  mode: AuthMode;
  onSuccess: () => void;
};

function formText(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value.trim() : "";
}

function submitAuth(mode: AuthMode, form: FormData): Promise<AuthResult> {
  const password = typeof form.get("password") === "string" ? String(form.get("password")) : "";
  if (mode === "register") {
    const username = formText(form, "username");
    return authClient.signUp.email({ email: formText(form, "email"), password, name: username, username });
  }
  const identifier = formText(form, "identifier");
  return identifier.includes("@")
    ? authClient.signIn.email({ email: identifier, password })
    : authClient.signIn.username({ username: identifier, password });
}

function AuthForm({ mode, onSuccess }: AuthFormProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const { error: authError } = await submitAuth(mode, new FormData(event.currentTarget));
      if (authError) {
        setError(authError.message ?? "Something went wrong. Try again.");
        return;
      }
      onSuccess();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 pt-2">
      {mode === "register" ? (
        <>
          <Field id="register-username" name="username" label="Username" autoComplete="username" placeholder="octocat"
            minLength={3} maxLength={39} pattern="[A-Za-z0-9][A-Za-z0-9_\-]{1,37}[A-Za-z0-9]"
            title="3-39 letters, digits, '_' or '-', starting and ending with a letter or digit" />
          <Field id="register-email" name="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" />
        </>
      ) : (
        <Field id="login-identifier" name="identifier" label="Email or username" autoComplete="username" placeholder="you@example.com" />
      )}
      <Field
        id={`${mode}-password`}
        name="password"
        label="Password"
        type="password"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        minLength={mode === "register" ? 8 : undefined}
      />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={pending}>
        {pending ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
      </Button>
    </form>
  );
}

type FieldProps = React.ComponentProps<typeof Input> & { id: string; label: string };

function Field({ id, label, className, ...inputProps }: FieldProps) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input id={id} required className={cn("h-11 rounded-xl", className)} {...inputProps} />
    </div>
  );
}

function GithubButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    setPending(true);
    setError(null);
    const { error: authError } = await authClient.signIn.social({ provider: "github", callbackURL: "/" });
    if (authError) {
      setError(authError.message ?? "GitHub sign-in failed. Try again.");
      setPending(false);
    }
  };

  return (
    <div className="grid gap-2">
      <Button type="button" variant="outline" size="lg" className="w-full gap-2" onClick={handleClick} disabled={pending}>
        <Github aria-hidden />
        Continue with GitHub
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}

type AuthDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  githubEnabled: boolean;
  initialMode?: AuthMode;
  description?: string;
  trigger?: ReactNode;
  onCloseAutoFocus?: (event: Event) => void;
};

export function AuthDialog({
  open,
  onOpenChange,
  githubEnabled,
  initialMode = "login",
  description = "Sign in to keep your streak across devices.",
  trigger,
  onCloseAutoFocus,
}: AuthDialogProps) {
  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="gap-6 p-8 sm:max-w-[400px]" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader className="items-center gap-3 text-center sm:text-center">
          <LogoMark className="size-12" />
          <DialogTitle>
            <LogoWordmark size="lg" />
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {githubEnabled ? <GithubButton /> : null}
        <Tabs key={initialMode} defaultValue={initialMode}>
          <TabsList className="w-full rounded-full">
            <TabsTrigger value="login" className="rounded-full">
              Sign in
            </TabsTrigger>
            <TabsTrigger value="register" className="rounded-full">
              Create account
            </TabsTrigger>
          </TabsList>
          <TabsContent value="login">
            <AuthForm mode="login" onSuccess={close} />
          </TabsContent>
          <TabsContent value="register">
            <AuthForm mode="register" onSuccess={close} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function AuthModal({ githubEnabled, triggerClassName }: AccountControlProps) {
  const [open, setOpen] = useState(false);

  return (
    <AuthDialog
      open={open}
      onOpenChange={setOpen}
      githubEnabled={githubEnabled}
      trigger={<Button size="sm" className={triggerClassName}>Sign in</Button>}
    />
  );
}

export function AccountControl({ githubEnabled, triggerClassName }: AccountControlProps) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <div aria-hidden className={cn("h-8 w-20 rounded-full bg-muted", triggerClassName)} />;
  }

  if (!session) {
    return <AuthModal githubEnabled={githubEnabled} triggerClassName={triggerClassName} />;
  }

  const username = session.user.username ?? "";
  const displayName = session.user.displayUsername ?? username;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={cn("gap-2 rounded-full pr-3 pl-1", triggerClassName)}>
          <PlayerAvatar name={displayName} image={session.user.image} size={24} />
          <span className="max-w-32 truncate">{displayName}</span>
          <ChevronDown aria-hidden className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="flex flex-col">
          <span className="font-medium">{displayName}</span>
          <span className="text-xs text-muted-foreground">@{username}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/u/${username}`}>
            <UserRound aria-hidden />
            Your profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void authClient.signOut()}>
          <LogOut aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
