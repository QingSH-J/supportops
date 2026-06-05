"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { loginUser, readToken, saveToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (readToken()) {
      router.replace("/dashboard");
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const token = await loginUser({ email, password });
      saveToken(token.access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to log in");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
      <section className="flex flex-col justify-between border-r border-[var(--line)] px-5 py-6 sm:px-10">
        <Link href="/dashboard" className="text-lg font-semibold">
          SupportOps Agent
        </Link>
        <div className="hidden max-w-lg pb-10 lg:block">
          <p className="text-sm font-medium uppercase text-[var(--accent)]">
            Auth is live
          </p>
          <h1 className="mt-5 text-5xl font-medium leading-tight">
            Return to your support workspace.
          </h1>
          <p className="mt-6 text-lg leading-8 text-[var(--ink-soft)]">
            Sign in with the FastAPI JWT auth flow and continue into the
            product dashboard.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <p className="text-sm font-medium uppercase text-[var(--accent)]">
            Log in
          </p>
          <h2 className="mt-4 text-4xl font-medium">Access workspace</h2>
          <form onSubmit={handleSubmit} className="mt-10 space-y-5">
            <label className="block">
              <span className="text-sm font-medium">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-sm border border-[var(--line)] bg-[var(--panel)] px-4 py-3 transition focus:border-[var(--foreground)]"
                placeholder="you@company.com"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium">Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-sm border border-[var(--line)] bg-[var(--panel)] px-4 py-3 transition focus:border-[var(--foreground)]"
                placeholder="Your password"
              />
            </label>
            {error ? (
              <p className="rounded-sm border border-[var(--accent)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--accent)]">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-sm bg-[var(--foreground)] px-5 py-3 text-sm font-medium text-[var(--background)] transition hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Logging in..." : "Log in"}
            </button>
          </form>
          <p className="mt-6 text-sm text-[var(--ink-soft)]">
            No account yet?{" "}
            <Link href="/register" className="font-medium text-[var(--foreground)]">
              Create one
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
