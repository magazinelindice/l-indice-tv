/* eslint-disable react-hooks/set-state-in-effect */
﻿"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateFrontend } from "@/lib/admin/actions";
import { slugify, type AdminRole, type TvShow } from "@/lib/types";

type Draft = {
  id?: string;
  slug: string;
  title: string;
  description: string;
  host: string;
  schedule: string;
  poster_url: string;
  banner_url: string;
  display_order: number;
  is_visible: boolean;
};

const EMPTY: Draft = { slug: "", title: "", description: "", host: "", schedule: "", poster_url: "", banner_url: "", display_order: 0, is_visible: true };

export function ShowsPanel({ role }: { role: AdminRole }) {
  const [items, setItems] = useState<TvShow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const canManage = role === "super_admin" || role === "editor";

  const load = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.from("tv_shows").select("*").order("display_order", { ascending: true });
    if (error) setMessage(error.message);
    setItems((data ?? []) as TvShow[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  function openNew() { setEditing({ ...EMPTY, display_order: items.length }); setPosterFile(null); setBannerFile(null); setMessage(null); }
  function openEdit(s: TvShow) {
    setEditing({ id: s.id, slug: s.slug, title: s.title, description: s.description ?? "", host: s.host ?? "", schedule: s.schedule ?? "", poster_url: s.poster_url ?? "", banner_url: s.banner_url ?? "", display_order: s.display_order ?? 0, is_visible: s.is_visible });
    setPosterFile(null); setBannerFile(null); setMessage(null);
  }

  async function upload(file: File, prefix: string, slug: string): Promise<string> {
    const supabase = createSupabaseBrowserClient();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `tv/shows/${prefix}-${slug}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("articles-images").upload(path, file, { upsert: false });
    if (error) throw new Error(error.message);
    return supabase.storage.from("articles-images").getPublicUrl(path).data.publicUrl;
  }

  async function save() {
    if (!editing) return;
    if (!editing.title.trim()) { setMessage("Le titre est obligatoire."); return; }
    setSaving(true); setMessage(null);
    try {
      const finalSlug = editing.slug.trim() || slugify(editing.title);
      let posterUrl = editing.poster_url.trim() || null;
      let bannerUrl = editing.banner_url.trim() || null;
      if (posterFile) posterUrl = await upload(posterFile, "poster", finalSlug);
      if (bannerFile) bannerUrl = await upload(bannerFile, "banner", finalSlug);

      const payload = {
        slug: finalSlug,
        title: editing.title.trim(),
        description: editing.description.trim() || null,
        host: editing.host.trim() || null,
        schedule: editing.schedule.trim() || null,
        poster_url: posterUrl,
        banner_url: bannerUrl,
        display_order: Number(editing.display_order) || 0,
        is_visible: editing.is_visible,
        updated_at: new Date().toISOString(),
      };
      const supabase = createSupabaseBrowserClient();
      const { error } = editing.id
        ? await supabase.from("tv_shows").update(payload).eq("id", editing.id)
        : await supabase.from("tv_shows").insert(payload);
      if (error) throw new Error(error.message);
      await revalidateFrontend();
      setEditing(null);
      await load();
      setMessage(editing.id ? "Émission mise à jour." : "Émission créée.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Enregistrement impossible.");
    } finally { setSaving(false); }
  }

  async function remove(item: TvShow) {
    if (!window.confirm(`Supprimer « ${item.title} » ?`)) return;
    setSaving(true); setMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("tv_shows").delete().eq("id", item.id);
      if (error) throw new Error(error.message);
      await revalidateFrontend();
      await load();
      setMessage("Émission supprimée.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Suppression impossible."); }
    finally { setSaving(false); }
  }

  async function move(item: TvShow, dir: -1 | 1) {
    const idx = items.findIndex((i) => i.id === item.id);
    const swap = items[idx + dir];
    if (!swap) return;
    const supabase = createSupabaseBrowserClient();
    await Promise.all([
      supabase.from("tv_shows").update({ display_order: swap.display_order }).eq("id", item.id),
      supabase.from("tv_shows").update({ display_order: item.display_order }).eq("id", swap.id),
    ]);
    await load();
  }

  async function toggleVisible(item: TvShow) {
    const supabase = createSupabaseBrowserClient();
    await supabase.from("tv_shows").update({ is_visible: !item.is_visible }).eq("id", item.id);
    await revalidateFrontend();
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="font-ui text-sm text-[#A3C4CC]">{items.length} émission{items.length > 1 ? "s" : ""}</p>
        {canManage && <button type="button" onClick={openNew} className="btn-primary">+ Nouvelle émission</button>}
      </div>
      {message && <p className="border border-[#1F5E6B] bg-[#0C2D34] px-4 py-3 font-ui text-sm text-[#F8FAFC]">{message}</p>}

      {editing && (
        <div className="border border-[#1F5E6B] bg-[#0C2D34] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold">{editing.id ? "Modifier l'émission" : "Nouvelle émission"}</h2>
            <button type="button" onClick={() => setEditing(null)} className="font-ui text-sm text-[#A3C4CC] hover:text-[#F8FAFC]">Fermer</button>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Field label="Titre *"><input className="input" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value, slug: editing.id ? editing.slug : slugify(e.target.value) })} /></Field>
            <Field label="Slug"><input className="input" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></Field>
            <Field label="Description" className="lg:col-span-2"><textarea className="input min-h-[100px] resize-y" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
            <Field label="Animateur / Présentateur"><input className="input" value={editing.host} onChange={(e) => setEditing({ ...editing, host: e.target.value })} /></Field>
            <Field label="Horaire / Rythme"><input className="input" value={editing.schedule} onChange={(e) => setEditing({ ...editing, schedule: e.target.value })} placeholder="Chaque mardi" /></Field>
            <Field label="Affiche verticale (2:3)">
              <input type="file" accept="image/*" onChange={(e) => setPosterFile(e.target.files?.[0] ?? null)} className="font-ui text-sm text-[#A3C4CC] file:mr-3 file:border-0 file:bg-[#990F3D] file:px-3 file:py-2 file:text-white file:font-semibold file:text-xs file:uppercase file:tracking-wider" />
              {editing.poster_url && !posterFile && <span className="mt-1 block font-ui text-xs text-[#7fa7b0] truncate">Actuelle: {editing.poster_url}</span>}
            </Field>
            <Field label="Bannière (16:9)">
              <input type="file" accept="image/*" onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)} className="font-ui text-sm text-[#A3C4CC] file:mr-3 file:border-0 file:bg-[#990F3D] file:px-3 file:py-2 file:text-white file:font-semibold file:text-xs file:uppercase file:tracking-wider" />
              {editing.banner_url && !bannerFile && <span className="mt-1 block font-ui text-xs text-[#7fa7b0] truncate">Actuelle: {editing.banner_url}</span>}
            </Field>
            <Field label="Ordre d'affichage"><input type="number" className="input" value={editing.display_order} onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) })} /></Field>
            <label className="flex items-center gap-3 font-ui text-sm text-[#F8FAFC] self-end pb-3">
              <input type="checkbox" checked={editing.is_visible} onChange={(e) => setEditing({ ...editing, is_visible: e.target.checked })} className="h-4 w-4 accent-[#990F3D]" />
              Visible sur le site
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
        : items.length === 0 ? <div className="p-10 text-center font-ui text-sm text-[#A3C4CC]">Aucune émission. Créez votre première série.</div>
        : (
          <ul className="divide-y divide-[#1F5E6B]">
            {items.map((item, index) => (
              <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="meta-label text-[#7fa7b0]">#{item.display_order}</span>
                    <p className="font-ui text-sm font-semibold text-[#F8FAFC]">{item.title}</p>
                    {!item.is_visible && <span className="meta-label px-2 py-0.5 bg-[#113E47] text-[#A3C4CC]">Masquée</span>}
                  </div>
                  <p className="mt-1 font-ui text-xs text-[#A3C4CC] truncate">{item.host ? `Avec ${item.host}` : "—"}{item.schedule ? ` · ${item.schedule}` : ""}</p>
                </div>
                {canManage && (
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button type="button" onClick={() => move(item, -1)} disabled={index === 0} className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC] disabled:opacity-40">↑</button>
                    <button type="button" onClick={() => move(item, 1)} disabled={index === items.length - 1} className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC] disabled:opacity-40">↓</button>
                    <button type="button" onClick={() => toggleVisible(item)} className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC]">{item.is_visible ? "Masquer" : "Afficher"}</button>
                    <button type="button" onClick={() => openEdit(item)} className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC]">Modifier</button>
                    <button type="button" onClick={() => remove(item)} className="px-2.5 py-1.5 border border-[#5a2035] font-ui text-[11px] text-[#ff8fa8] hover:bg-[#990F3D]/20">Supprimer</button>
                  </div>
                )}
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
