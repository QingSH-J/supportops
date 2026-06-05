"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { loginUser, readToken, registerUser, saveToken } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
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
      await registerUser({ username, email, password });
      const token = await loginUser({ email, password });
      saveToken(token.access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/dashboard" className="text-lg font-semibold">
            SupportOps Agent
          </Link>
          <p className="mt-12 text-sm font-medium uppercase text-[var(--accent)]">
            Create account
          </p>
          <h1 className="mt-4 text-4xl font-medium">Start the workspace</h1>
          <form onSubmit={handleSubmit} className="mt-10 space-y-5">
            <label className="block">
              <span className="text-sm font-medium">Username</span>
              <input
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="mt-2 w-full rounded-sm border border-[var(--line)] bg-[var(--panel)] px-4 py-3 transition focus:border-[var(--foreground)]"
                placeholder="support-lead"
              />
            </label>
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
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-sm border border-[var(--line)] bg-[var(--panel)] px-4 py-3 transition focus:border-[var(--foreground)]"
                placeholder="At least 6 characters"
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
              {isLoading ? "Creating..." : "Create account"}
            </button>
          </form>
          <p className="mt-6 text-sm text-[var(--ink-soft)]">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[var(--foreground)]">
              Log in
            </Link>
          </p>
        </div>
      </section>

      <section className="hidden border-l border-[var(--line)] bg-[var(--foreground)] p-10 text-[var(--background)] lg:flex lg:flex-col lg:justify-between">
        <p className="text-sm uppercase text-[var(--muted-strong)]">
          Built from the project guide
        </p>
        <div>
          <h2 className="max-w-xl text-5xl font-medium leading-tight">
            Auth first, then knowledge, retrieval, review, and evaluation.
          </h2>
          <div className="mt-10 grid grid-cols-2 gap-px bg-[var(--muted-strong)]">
            {["JWT", "pgvector", "Citations", "Tickets"].map((item) => (
              <div key={item} className="bg-[var(--foreground)] p-5">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
