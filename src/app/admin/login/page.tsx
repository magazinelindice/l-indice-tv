"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) { setError(signInError.message); return; }
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A252B] text-[#F8FAFC] flex items-center justify-center px-4">
      <div className="w-full max-w-md border border-[#1F5E6B] bg-[#0C2D34] p-8">
        <p className="meta-label text-[#E11D48]">L&rsquo;indice TV</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">Connexion back-office</h1>
        <p className="mt-3 font-ui text-sm text-[#A3C4CC]">Accès réservé à l&rsquo;équipe rédaction TV.</p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="meta-label text-[#A3C4CC]">Adresse e-mail</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
          </label>
          <label className="flex flex-col gap-2">
            <span className="meta-label text-[#A3C4CC]">Mot de passe</span>
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
          </label>
          {error && <p className="border border-[#990F3D] bg-[#990F3D]/10 px-4 py-3 font-ui text-sm text-[#ff8fa8]">{error}</p>}
          <button type="submit" disabled={pending} className="btn-primary justify-center disabled:opacity-60">
            {pending ? "Connexion…" : "Se connecter"}
          </button>
        </form>
        <p className="mt-6 font-ui text-xs text-[#7fa7b0]">
          <Link href="/" className="hover:text-[#F8FAFC] transition-colors">← Retour au site TV</Link>
        </p>
      </div>
    </div>
  );
}
