"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type Mode = "login" | "signup" | "confirm";

export default function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      throw Object.assign(new Error(typeof data.error === "string" ? data.error : "Something went wrong."), {
        needsConfirmation: data.needsConfirmation === true,
      });
    }
    return data;
  }

  function goTo(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
    setCode("");
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      await post("/api/auth/login", { email, password });
      router.push(nextPath);
      router.refresh();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Sign in failed.";
      const needsConfirmation =
        caught instanceof Error && "needsConfirmation" in caught && caught.needsConfirmation === true;
      if (needsConfirmation) {
        setMode("confirm");
        setNotice("This account still needs confirmation. Enter the code from your email.");
      } else {
        setError(message);
      }
    } finally {
      setPending(false);
    }
  }

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const data = await post("/api/auth/signup", { email, password, name });
      if (data.userConfirmed === true) {
        await post("/api/auth/login", { email, password });
        router.push(nextPath);
        router.refresh();
        return;
      }
      setMode("confirm");
      setNotice(`We sent a confirmation code to ${email}. Enter it below to finish.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create the account.");
    } finally {
      setPending(false);
    }
  }

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await post("/api/auth/confirm", { email, code });
      await post("/api/auth/login", { email, password });
      router.push(nextPath);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not confirm the account.");
    } finally {
      setPending(false);
    }
  }

  const inputClass =
    "mt-2 w-full border border-rule bg-paper px-3.5 py-2.5 text-[0.95rem] text-ink placeholder:text-muted focus:border-rust focus:outline-none";
  const labelClass = "eyebrow block text-muted";

  return (
    <div className="border border-rule bg-paper-raised p-6 sm:p-8">
      {mode !== "confirm" ? (
        <div className="flex gap-6 border-b border-rule pb-4">
          <button
            type="button"
            onClick={() => goTo("login")}
            className={`eyebrow cursor-pointer pb-1 transition-colors ${
              mode === "login"
                ? "border-b-2 border-rust text-rust"
                : "text-muted hover:text-ink"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => goTo("signup")}
            className={`eyebrow cursor-pointer pb-1 transition-colors ${
              mode === "signup"
                ? "border-b-2 border-rust text-rust"
                : "text-muted hover:text-ink"
            }`}
          >
            Create account
          </button>
        </div>
      ) : (
        <div>
          <p className="eyebrow text-rust">One more step</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Confirming <strong className="font-semibold text-ink">{email}</strong>
          </p>
        </div>
      )}

      {error ? (
        <p
          role="alert"
          className="mt-5 border border-rust/30 bg-rust/5 px-4 py-3 text-sm text-rust-deep"
        >
          {error}
        </p>
      ) : null}

      {notice ? (
        <p
          aria-live="polite"
          className="mt-5 border border-moss/30 bg-moss/5 px-4 py-3 text-sm text-moss"
        >
          {notice}
        </p>
      ) : null}

      {mode === "login" ? (
        <form onSubmit={handleLogin} className="mt-6 space-y-5">
          <label className={labelClass}>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
              className={`${inputClass} font-sans`}
            />
          </label>
          <label className={labelClass}>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
              className={`${inputClass} font-sans`}
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full cursor-pointer bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      ) : null}

      {mode === "signup" ? (
        <form onSubmit={handleSignup} className="mt-6 space-y-5">
          <label className={labelClass}>
            Display name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={100}
              autoComplete="name"
              placeholder="How your byline should read"
              className={`${inputClass} font-sans`}
            />
          </label>
          <label className={labelClass}>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
              className={`${inputClass} font-sans`}
            />
          </label>
          <label className={labelClass}>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={10}
              autoComplete="new-password"
              className={`${inputClass} font-sans`}
            />
            <span className="mt-2 block text-xs font-normal tracking-normal text-muted">
              At least 10 characters, with upper and lower case letters and a
              number.
            </span>
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full cursor-pointer bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Creating account…" : "Create account"}
          </button>
        </form>
      ) : null}

      {mode === "confirm" ? (
        <form onSubmit={handleConfirm} className="mt-6 space-y-5">
          <label className={labelClass}>
            Confirmation code
            <input
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              className={`${inputClass} font-sans tracking-[0.3em]`}
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="w-full cursor-pointer bg-ink px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-paper-raised transition-colors hover:bg-rust disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Confirming…" : "Confirm and sign in"}
          </button>
          <button
            type="button"
            onClick={() => goTo("login")}
            className="eyebrow w-full cursor-pointer text-center text-muted transition-colors hover:text-rust"
          >
            Use a different account
          </button>
        </form>
      ) : null}
    </div>
  );
}
