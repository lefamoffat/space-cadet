import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button, ButtonSize, ButtonVariant } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient, authEnabled } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({ component: Login });

enum AuthFormMode {
  SignIn = "sign-in",
  SignUp = "sign-up",
}

function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState(AuthFormMode.SignIn);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const isSignUp = mode === AuthFormMode.SignUp;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      if (isSignUp) {
        const { error: signUpError } = await authClient.signUp.email({
          email,
          password,
          name: name.trim() || email.split("@")[0] || "Cadet",
        });
        if (signUpError) throw new Error(signUpError.message ?? "Sign-up failed");
      } else {
        const { error: signInError } = await authClient.signIn.email({
          email,
          password,
        });
        if (signInError) throw new Error(signInError.message ?? "Sign-in failed");
      }
      await navigate({ to: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="relative min-h-dvh bg-bg text-fg">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-40"
        style={{ backgroundImage: "url(/art/nebula.jpg)" }}
      />
      <div className="relative mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-5">
        <Link to="/" className="text-sm font-semibold text-muted hover:text-fg">
          Back to academy
        </Link>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent">Star Cadet</p>
          <h1 className="mt-2 font-display text-3xl">{isSignUp ? "Create account" : "Sign in"}</h1>
          <p className="mt-2 text-sm text-muted">
            Sign-in is free. Save campaign stars and post scores to the academy board. Play as a
            guest any time.
          </p>
        </div>
        {authEnabled ? (
          <form className="grid gap-3" onSubmit={(event) => void onSubmit(event)}>
            {isSignUp && (
              <Field.Root>
                <Field.Label>Cadet name</Field.Label>
                <Field.Control
                  render={<Input autoComplete="nickname" />}
                  value={name}
                  onValueChange={setName}
                />
              </Field.Root>
            )}
            <Field.Root>
              <Field.Label>Email</Field.Label>
              <Field.Control
                render={<Input type="email" autoComplete="email" required />}
                value={email}
                onValueChange={setEmail}
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>Password</Field.Label>
              <Field.Control
                render={
                  <Input
                    type="password"
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    required
                    minLength={8}
                  />
                }
                value={password}
                onValueChange={setPassword}
              />
            </Field.Root>
            {error && <p className="text-sm text-danger">{error}</p>}
            <Button type="submit" size={ButtonSize.Lg} disabled={pending} focusableWhenDisabled>
              {pending ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
            </Button>
            <Button
              variant={ButtonVariant.Ghost}
              className="border-0 text-muted hover:text-fg"
              onClick={() => {
                setError(null);
                setMode(isSignUp ? AuthFormMode.SignIn : AuthFormMode.SignUp);
              }}
            >
              {isSignUp ? "Already enlisted? Sign in" : "New cadet? Create an account"}
            </Button>
          </form>
        ) : (
          <p className="text-sm text-muted">Sign-in is disabled.</p>
        )}
      </div>
    </main>
  );
}
