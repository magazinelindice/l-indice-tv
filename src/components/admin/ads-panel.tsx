/* eslint-disable react-hooks/set-state-in-effect */
﻿"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateFrontend } from "@/lib/admin/actions";
import { AD_SLOTS, AD_SLOT_LABEL, type Ad, type AdSlot } from "@/lib/types";

type Draft = {
  id?: string;
  name: string;
  slot: AdSlot;
  image_url: string;
  href: string;
  is_active: boolean;
};

const EMPTY: Draft = { name: "", slot: "tv_home_banner", image_url: "", href: "", is_active: true };

export function AdsPanel() {
  const [items, setItems] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.from("ads").select("*").order("created_at", { ascending: false });
    if (error) setMessage(error.message);
    setItems(((data ?? []) as Ad[]).filter((a) => (AD_SLOTS as string[]).includes(a.slot) || String(a.slot).startsWith("tv_")));
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  function openNew() { setEditing({ ...EMPTY }); setFile(null); setMessage(null); }
  function openEdit(ad: Ad) { setEditing({ id: ad.id, name: ad.name, slot: ad.slot, image_url: ad.image_url, href: ad.href, is_active: ad.is_active }); setFile(null); setMessage(null); }

  async function save() {
    if (!editing) return;
    if (!editing.name.trim() || !editing.href.trim()) { setMessage("Nom et lien sont obligatoires."); return; }
    if (!editing.id && !file && !editing.image_url.trim()) { setMessage("Le visuel est obligatoire."); return; }
    setSaving(true); setMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      let imageUrl = editing.image_url.trim();
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `tv/ads/${Date.now()}-${ext}`;
        const { error: upErr } = await supabase.storage.from("articles-images").upload(path, file, { upsert: false });
        if (upErr) throw new Error(upErr.message);
        imageUrl = supabase.storage.from("articles-images").getPublicUrl(path).data.publicUrl;
      }
      const payload = { name: editing.name.trim(), slot: editing.slot, image_url: imageUrl, href: editing.href.trim(), is_active: editing.is_active };
      const { error } = editing.id
        ? await supabase.from("ads").update(payload).eq("id", editing.id)
        : await supabase.from("ads").insert(payload);
      if (error) throw new Error(error.message);
      await revalidateFrontend();
      setEditing(null);
      await load();
      setMessage(editing.id ? "Publicité mise à jour." : "Publicité créée.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Enregistrement impossible.");
    } finally { setSaving(false); }
  }

  async function remove(ad: Ad) {
    if (!window.confirm(`Supprimer « ${ad.name} » ?`)) return;
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.from("ads").delete().eq("id", ad.id);
    if (error) { setMessage(error.message); return; }
    await revalidateFrontend();
    await load();
  }

  async function toggle(ad: Ad) {
    const supabase = createSupabaseBrowserClient();
    await supabase.from("ads").update({ is_active: !ad.is_active }).eq("id", ad.id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-ui text-sm text-[#A3C4CC]">{items.length} campagne{items.length > 1 ? "s" : ""}</p>
          <p className="mt-1 font-ui text-xs text-[#7fa7b0]">Gérez les bannières et sponsors affichés sur L&rsquo;indice TV.</p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary">+ Nouvelle publicité</button>
      </div>
      {message && <p className="border border-[#1F5E6B] bg-[#0C2D34] px-4 py-3 font-ui text-sm text-[#F8FAFC]">{message}</p>}

      {editing && (
        <div className="border border-[#1F5E6B] bg-[#0C2D34] p-5 sm:p-6 space-y-5 max-w-3xl">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold">{editing.id ? "Modifier la publicité" : "Nouvelle publicité"}</h2>
            <button type="button" onClick={() => setEditing(null)} className="font-ui text-sm text-[#A3C4CC] hover:text-[#F8FAFC]">Fermer</button>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Nom de la campagne *"><input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Emplacement">
              <select className="input" value={editing.slot} onChange={(e) => setEditing({ ...editing, slot: e.target.value as AdSlot })}>
                {AD_SLOTS.map((s) => <option key={s} value={s}>{AD_SLOT_LABEL[s]}</option>)}
              </select>
            </Field>
            <Field label="Lien de destination *" className="sm:col-span-2"><input className="input" value={editing.href} onChange={(e) => setEditing({ ...editing, href: e.target.value })} placeholder="https://..." /></Field>
            <Field label="Visuel" className="sm:col-span-2">
              <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="font-ui text-sm text-[#A3C4CC] file:mr-3 file:border-0 file:bg-[#990F3D] file:px-3 file:py-2 file:text-white file:font-semibold file:text-xs file:uppercase file:tracking-wider" />
              {editing.image_url && !file && <span className="mt-1 block font-ui text-xs text-[#7fa7b0] truncate">Actuel: {editing.image_url}</span>}
            </Field>
            <label className="flex items-center gap-3 font-ui text-sm text-[#F8FAFC]">
              <input type="checkbox" checked={editing.is_active} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} className="h-4 w-4 accent-[#990F3D]" />
              Campagne active
            </label>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" onClick={save} disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Enregistrement…" : "Enregistrer"}</button>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost">Annuler</button>
          </div>
        </div>
      )}

      <div className="border border-[#1F5E6B] bg-[#0C2D34]">
        {loading ? <div className="p-6 space-y-3">{[0,1,2].map(i => <div key={i} className="h-12 bg-[#113E47] animate-pulse" />)}</div>
        : items.length === 0 ? <div className="p-10 text-center font-ui text-sm text-[#A3C4CC]">Aucune campagne TV pour le moment.</div>
        : (
          <ul className="divide-y divide-[#1F5E6B]">
            {items.map((ad) => (
              <li key={ad.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-ui text-sm font-semibold text-[#F8FAFC]">{ad.name}</p>
                    <span className="meta-label text-[#7fa7b0]">{AD_SLOT_LABEL[ad.slot] ?? ad.slot}</span>
                    <span className={`meta-label px-2 py-0.5 ${ad.is_active ? "bg-[#174E59] text-[#d6ecef]" : "bg-[#113E47] text-[#A3C4CC]"}`}>{ad.is_active ? "Active" : "Pause"}</span>
                  </div>
                  <p className="mt-1 font-ui text-xs text-[#A3C4CC] truncate">{ad.href}</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button type="button" onClick={() => toggle(ad)} className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC]">{ad.is_active ? "Mettre en pause" : "Activer"}</button>
                  <button type="button" onClick={() => openEdit(ad)} className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC]">Modifier</button>
                  <button type="button" onClick={() => remove(ad)} className="px-2.5 py-1.5 border border-[#5a2035] font-ui text-[11px] text-[#ff8fa8] hover:bg-[#990F3D]/20">Supprimer</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`flex flex-col gap-2 ${className}`}><span className="meta-label text-[#A3C4CC]">{label}</span>{children}</label>;
}
