"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateFrontend } from "@/lib/admin/actions";

type LiveSettings = {
  tv_live_enabled: boolean;
  tv_live_title: string;
  tv_live_url: string;
};

export function LivePanel() {
  const [values, setValues] = useState<LiveSettings>({ tv_live_enabled: false, tv_live_title: "", tv_live_url: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data, error } = await supabase
          .from("site_settings")
          .select("id,tv_live_enabled,tv_live_title,tv_live_url")
          .eq("id", 1)
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (!active) return;
        if (data) {
          const row = data as Record<string, unknown>;
          setValues({
            tv_live_enabled: Boolean(row.tv_live_enabled),
            tv_live_title: String(row.tv_live_title ?? ""),
            tv_live_url: String(row.tv_live_url ?? ""),
          });
        }
      } catch (e) {
        if (active) setMessage(e instanceof Error ? e.message : "Chargement impossible.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const payload = {
        tv_live_enabled: values.tv_live_enabled,
        tv_live_title: values.tv_live_title.trim() || null,
        tv_live_url: values.tv_live_url.trim() || null,
        updated_at: new Date().toISOString(),
      };
      const { data: existing } = await supabase.from("site_settings").select("id").eq("id", 1).maybeSingle();
      const { error } = existing
        ? await supabase.from("site_settings").update(payload).eq("id", 1)
        : await supabase.from("site_settings").insert({ id: 1, ...payload });
      if (error) throw new Error(error.message);
      await revalidateFrontend();
      setMessage("Réglages du direct enregistrés.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Enregistrement impossible. Vérifiez que les colonnes tv_live_* existent dans site_settings (voir tv-schema.sql).");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="h-40 animate-pulse bg-[#0C2D34] border border-[#1F5E6B]" />;

  return (
    <div className="space-y-6 max-w-3xl">
      {message && <p className="border border-[#1F5E6B] bg-[#0C2D34] px-4 py-3 font-ui text-sm text-[#F8FAFC]">{message}</p>}

      <div className="border border-[#1F5E6B] bg-[#0C2D34] p-5 sm:p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="meta-label text-[#E11D48]">Diffusion</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[#F8FAFC]">Direct TV</h2>
            <p className="mt-2 font-ui text-sm text-[#A3C4CC] leading-relaxed">Activez le bandeau « EN DIRECT » sur la page d&rsquo;accueil et renseignez le flux (YouTube Live, Vimeo, ou URL HLS/MP4).</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={values.tv_live_enabled}
            onClick={() => setValues((v) => ({ ...v, tv_live_enabled: !v.tv_live_enabled }))}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${values.tv_live_enabled ? "bg-[#990F3D] border-[#E11D48]" : "bg-[#113E47] border-[#1F5E6B]"}`}
          >
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${values.tv_live_enabled ? "translate-x-6" : "translate-x-1"}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5">
          <label className="flex flex-col gap-2">
            <span className="meta-label text-[#A3C4CC]">Titre du direct</span>
            <input className="input" value={values.tv_live_title} onChange={(e) => setValues({ ...values, tv_live_title: e.target.value })} placeholder="Le Journal du soir — Édition spéciale" />
          </label>
          <label className="flex flex-col gap-2">
            <span className="meta-label text-[#A3C4CC]">URL du flux (YouTube Live / Vimeo / HLS / MP4)</span>
            <input className="input" value={values.tv_live_url} onChange={(e) => setValues({ ...values, tv_live_url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." />
          </label>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button type="button" onClick={save} disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Enregistrement…" : "Enregistrer"}</button>
          <span className="font-ui text-xs text-[#7fa7b0]">
            État : {values.tv_live_enabled ? <span className="text-[#ff8fa8]">Direct activé</span> : <span>Direct désactivé</span>}
          </span>
        </div>
      </div>

      <div className="border border-[#1F5E6B] bg-[#081d22] p-4">
        <p className="meta-label text-[#A3C4CC]">Note SQL</p>
        <p className="mt-2 font-ui text-xs text-[#A3C4CC] leading-relaxed">
          Si l&rsquo;enregistrement échoue, exécutez <code className="text-[#F8FAFC]">tv-schema.sql</code> dans le SQL Editor Supabase pour ajouter les colonnes <code className="text-[#F8FAFC]">tv_live_*</code> et la table <code className="text-[#F8FAFC]">tv_shows</code>.
        </p>
      </div>
    </div>
  );
}
