"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { register } from "@/lib/api";
import { useAuthStore } from "@/lib/store";

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await register(email, password, name, phone || undefined);
      setAuth(data.user, data.access_token);
      router.push("/");
    } catch {
      setError("We could not create the account. This email may already be registered.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="font-display text-4xl">Create an account</h1>
      <p className="mt-2 text-muted">It takes a minute, and saves your cart and orders.</p>
      <div className="panel mt-8 p-6 sm:p-8">
        {error && (
          <p role="alert" className="mb-5 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="name" className="field-label">Full name</label>
              <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)}
                required autoComplete="name" className="field" />
            </div>
            <div>
              <label htmlFor="email" className="field-label">Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                required autoComplete="email" placeholder="you@example.com" className="field" />
            </div>
            <div>
              <label htmlFor="phone" className="field-label">
                Phone <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id="phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel" placeholder="+91 98765 43210" className="field" />
            </div>
            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                required minLength={6} autoComplete="new-password" className="field" />
              <p className="mt-1.5 text-sm text-muted">At least 6 characters.</p>
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full py-3.5">
              {loading ? "Creating your account" : "Create account"}
            </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
            <Link href="/login" className="font-medium text-ink underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
