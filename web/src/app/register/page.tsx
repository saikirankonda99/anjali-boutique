"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SilkCanvas from "@/components/SilkCanvas";
import DressFormCanvas from "@/components/DressFormCanvas";
import { Bangles, Jhumka, SpinningButton } from "@/components/BoutiqueObjects";
import { Mandala, Toranam } from "@/components/Motifs";
import { register } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import GoogleButton from "@/components/GoogleButton";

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
    <div className="grid min-h-[calc(100svh-4.25rem)] lg:grid-cols-2">
      {/* The doorway: dark silk under a string of mango leaves */}
      <aside className="silk-night relative h-44 overflow-hidden text-cotton sm:h-56 lg:h-auto">
        <div className="absolute inset-0 opacity-90">
          <SilkCanvas />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2b0a12] via-[#2b0a12]/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-[22%] top-[14%] hidden lg:block">
          <div className="floor-glow absolute inset-x-[22%] bottom-[2%] h-[12%] rounded-[50%]" />
          <DressFormCanvas />
        </div>
        <Jhumka className="left-[10%] top-[2.6rem]" size={38} />
        <Jhumka className="right-[12%] top-[2.6rem]" size={34} seconds={3.2} />
        <Bangles className="right-[8%] top-[30%] hidden lg:block" size={86} />
        <SpinningButton className="left-[9%] top-[38%] hidden lg:block" size={44} />
        <Toranam className="pointer-events-none absolute inset-x-0 top-0" />
        <div className="absolute inset-x-0 bottom-0 hidden p-12 lg:block">
          <p className="font-display text-6xl leading-[0.95]">
            <span className="text-zari">Anjali</span> Boutique
          </p>
          <p className="mt-4 max-w-sm text-lg text-cotton/85">
            Sarees, lehengas, kurtas and tailoring, all in one place.
          </p>
        </div>
      </aside>

      <div className="relative flex items-center justify-center overflow-hidden px-4 py-10 sm:py-16">
        <Mandala className="slow-spin pointer-events-none absolute -right-28 -top-28 h-96 w-96 opacity-[0.16]" color="#7a1f2b" />
        <div className="relative w-full max-w-md">
          <h1 className="font-display text-5xl leading-tight">Join the boutique</h1>
          <p className="mt-2 text-lg text-muted">Create an account to keep your cart and follow your orders.</p>
          <div className="mt-8 overflow-hidden rounded-2xl bg-white shadow-[0_30px_70px_-35px_rgb(42_10_16/0.55)] ring-1 ring-thread">
            <div className="h-1.5 bg-gradient-to-r from-arakku via-zari to-leaf" />
            <div className="p-6 sm:p-8">
        {error && (
          <p role="alert" className="mb-5 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
            {error}
          </p>
        )}
        <GoogleButton onError={setError} />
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
            <button type="submit" disabled={loading} className="btn btn-gold w-full py-3.5 text-lg">
              {loading ? "Creating your account" : "Create account"}
            </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
            <Link href="/login" className="font-medium text-ink underline">Log in</Link>
        </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
