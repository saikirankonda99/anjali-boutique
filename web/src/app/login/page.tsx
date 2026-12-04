"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { login } from "@/lib/api";
import { useAuthStore } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(email, password);
      setAuth(data.user, data.access_token);
      router.push("/");
    } catch {
      setError("That email or password is not right. Check both and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="font-display text-4xl">Log in</h1>
      <p className="mt-2 text-muted">Welcome back to Anjali Boutique.</p>
      <div className="panel mt-8 p-6 sm:p-8">
        {error && (
          <p role="alert" className="mb-5 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="field-label">Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                required autoComplete="email" placeholder="you@example.com" className="field" />
            </div>
            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                required autoComplete="current-password" className="field" />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full py-3.5">
              {loading ? "Logging in" : "Log in"}
            </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          New here?{" "}
            <Link href="/register" className="font-medium text-ink underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
