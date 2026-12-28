/* eslint-disable react-hooks/set-state-in-effect */
﻿"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateFrontend } from "@/lib/admin/actions";
import { formatShortDate, formatTime, toLocalDateTimeInput, fromLocalDateTimeInput, getContentStatusBadge } from "@/lib/format";
import { slugify, type AdminRole, type Article, type ArticleStatus, type TvShow } from "@/lib/types";

type Draft = {
  id?: string;
  title: string;
  slug: string;
  dek: string;
  video_url: string;
  video_duration: string;
  image_url: string;
  tv_show_id: string;
  status: ArticleStatus;
  scheduled_at: string;
  author: string;
  is_featured: boolean;
};

const EMPTY: Draft = {
  title: "", slug: "", dek: "", video_url: "", video_duration: "", image_url: "",
  tv_show_id: "", status: "draft", scheduled_at: "", author: "", is_featured: false,
};

export function VideosPanel({ role }: { role: AdminRole }) {
  const [items, setItems] = useState<Article[]>([]);
  const [shows, setShows] = useState<TvShow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    const [videosRes, showsRes] = await Promise.all([
      supabase.from("articles").select("*").not("video_url", "is", null).order("published_at", { ascending: false }),
      supabase.from("tv_shows").select("*").order("display_order", { ascending: true }),
    ]);
    if (videosRes.error) setMessage(videosRes.error.message);
    setItems((videosRes.data ?? []) as Article[]);
    setShows((showsRes.data ?? []) as TvShow[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const showMap = useMemo(() => new Map(shows.map((s) => [s.id, s.title])), [shows]);

  function openNew() {
    setEditing({ ...EMPTY, status: role === "author" ? "draft" : "published" });
    setFile(null);
    setMessage(null);
  }
  function openEdit(a: Article) {
    setEditing({
      id: a.id, title: a.title, slug: a.slug, dek: a.dek ?? "", video_url: a.video_url ?? "",
      video_duration: a.video_duration ?? "", image_url: a.image_url ?? "", tv_show_id: a.tv_show_id ?? "",
      status: role === "author" ? "draft" : (a.status as ArticleStatus),
      scheduled_at: toLocalDateTimeInput(a.published_at), author: a.author ?? "", is_featured: a.is_featured ?? false,
    });
    setFile(null);
    setMessage(null);
  }

  async function save() {
    if (!editing) return;
    if (!editing.title.trim() || !editing.video_url.trim() || !editing.dek.trim()) {
      setMessage("Titre, lien vidéo et description sont obligatoires.");
      return;
    }
    const status: ArticleStatus = role === "author" ? "draft" : editing.status;
    let publishedAt: string | undefined;
    if (status === "scheduled") {
      const iso = fromLocalDateTimeInput(editing.scheduled_at);
      if (!iso) { setMessage("Date/heure de programmation obligatoire."); return; }
      if (new Date(iso).getTime() <= Date.now()) { setMessage("La programmation doit être dans le futur."); return; }
      publishedAt = iso;
    } else if (status === "published" && !editing.id) {
      publishedAt = new Date().toISOString();
    }

    setSaving(true);
    setMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const finalSlug = editing.slug.trim() || slugify(editing.title);
      let imageUrl = editing.image_url.trim() || null;

      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `tv/${Date.now()}-${finalSlug}.${ext}`;
        const { error: upErr } = await supabase.storage.from("articles-images").upload(path, file, { upsert: false });
        if (upErr) throw new Error(upErr.message);
        imageUrl = supabase.storage.from("articles-images").getPublicUrl(path).data.publicUrl;
      }

      const payload: Record<string, unknown> = {
        title: editing.title.trim(),
        slug: finalSlug,
        dek: editing.dek.trim(),
        content: editing.dek.trim(),
        category: "Vidéo",
        status,
        author: editing.author.trim() || null,
        image_url: imageUrl,
        video_url: editing.video_url.trim(),
        video_duration: editing.video_duration.trim() || null,
        is_featured: editing.is_featured,
        is_video: true,
        tv_show_id: editing.tv_show_id || null,
      };
      if (publishedAt) payload.published_at = publishedAt;

      const { error } = editing.id
        ? await supabase.from("articles").update(payload).eq("id", editing.id)
        : await supabase.from("articles").insert(payload);
      if (error) throw new Error(error.message);

      await revalidateFrontend();
      setEditing(null);
      setFile(null);
      await load();
      setMessage(editing.id ? "Vidéo mise à jour." : "Vidéo créée.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: Article) {
    if (!window.confirm(`Supprimer « ${item.title} » ?`)) return;
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("articles").delete().eq("id", item.id);
      if (error) throw new Error(error.message);
      await revalidateFrontend();
      await load();
      setMessage("Vidéo supprimée.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Suppression impossible.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-ui text-sm text-[#A3C4CC]">{items.length} vidéo{items.length > 1 ? "s" : ""}</p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary">+ Nouvelle vidéo</button>
      </div>

      {message && <p className="border border-[#1F5E6B] bg-[#0C2D34] px-4 py-3 font-ui text-sm text-[#F8FAFC]">{message}</p>}

      {editing && (
        <div className="border border-[#1F5E6B] bg-[#0C2D34] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold">{editing.id ? "Modifier la vidéo" : "Nouvelle vidéo"}</h2>
            <button type="button" onClick={() => setEditing(null)} className="font-ui text-sm text-[#A3C4CC] hover:text-[#F8FAFC]">Fermer</button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Field label="Titre *">
              <input className="input" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value, slug: editing.id ? editing.slug : slugify(e.target.value) })} />
            </Field>
            <Field label="Slug">
              <input className="input" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
            </Field>
            <Field label="Lien vidéo (YouTube / Vimeo / MP4) *" className="lg:col-span-2">
              <input className="input" value={editing.video_url} onChange={(e) => setEditing({ ...editing, video_url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." />
            </Field>
            <Field label="Description courte *" className="lg:col-span-2">
              <textarea className="input min-h-[110px] resize-y" value={editing.dek} onChange={(e) => setEditing({ ...editing, dek: e.target.value })} />
            </Field>
            <Field label="Émission / Série">
              <select className="input" value={editing.tv_show_id} onChange={(e) => setEditing({ ...editing, tv_show_id: e.target.value })}>
                <option value="">— Aucune —</option>
                {shows.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </Field>
            <Field label="Durée">
              <input className="input" value={editing.video_duration} onChange={(e) => setEditing({ ...editing, video_duration: e.target.value })} placeholder="12 min" />
            </Field>
            <Field label="Auteur / Présentateur">
              <input className="input" value={editing.author} onChange={(e) => setEditing({ ...editing, author: e.target.value })} />
            </Field>
            <Field label="Statut">
              <select className="input" value={role === "author" ? "draft" : editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as ArticleStatus })} disabled={role === "author"}>
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
                <option value="scheduled">Programmé</option>
              </select>
              {role === "author" && <span className="mt-1 block font-ui text-xs text-[#A3C4CC]">Les auteurs publient en brouillon.</span>}
            </Field>
            {(editing.status === "scheduled" && role !== "author") && (
              <Field label="Date / heure de publication">
                <input type="datetime-local" className="input" value={editing.scheduled_at} onChange={(e) => setEditing({ ...editing, scheduled_at: e.target.value })} />
              </Field>
            )}
            <Field label="Miniature (image)" className="lg:col-span-2">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="font-ui text-sm text-[#A3C4CC] file:mr-3 file:border-0 file:bg-[#990F3D] file:px-3 file:py-2 file:text-white file:font-semibold file:text-xs file:uppercase file:tracking-wider" />
                {editing.image_url && !file && <span className="font-ui text-xs text-[#A3C4CC] truncate max-w-[260px]">Actuelle: {editing.image_url}</span>}
              </div>
            </Field>
            <label className="flex items-center gap-3 font-ui text-sm text-[#F8FAFC]">
              <input type="checkbox" checked={editing.is_featured} onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })} className="h-4 w-4 accent-[#990F3D]" />
              Mettre en vedette (hero accueil)
            </label>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" onClick={save} disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Enregistrement…" : "Enregistrer"}</button>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost">Annuler</button>
          </div>
        </div>
      )}

      <div className="border border-[#1F5E6B] bg-[#0C2D34] overflow-x-auto">
        {loading ? (
          <div className="p-6 space-y-3">{[0,1,2].map(i => <div key={i} className="h-12 bg-[#113E47] animate-pulse" />)}</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-display text-2xl font-semibold text-[#F8FAFC]">Aucune vidéo</p>
            <p className="mt-2 font-ui text-sm text-[#A3C4CC]">Créez le premier épisode de L&rsquo;indice TV.</p>
          </div>
        ) : (
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-[#1F5E6B] text-[#A3C4CC]">
                <th className="px-4 py-3 meta-label font-semibold">Titre</th>
                <th className="px-4 py-3 meta-label font-semibold">Émission</th>
                <th className="px-4 py-3 meta-label font-semibold">Statut</th>
                <th className="px-4 py-3 meta-label font-semibold">Date</th>
                <th className="px-4 py-3 meta-label font-semibold">Vues</th>
                <th className="px-4 py-3 meta-label font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const badge = getContentStatusBadge(item);
                return (
                  <tr key={item.id} className="border-b border-[#1F5E6B] align-top">
                    <td className="px-4 py-3">
                      <p className="font-ui text-sm font-semibold text-[#F8FAFC] line-clamp-2">{item.title}</p>
                      <p className="mt-1 font-ui text-xs text-[#7fa7b0] line-clamp-1">{item.video_url}</p>
                    </td>
                    <td className="px-4 py-3 font-ui text-sm text-[#A3C4CC]">{item.tv_show_id ? (showMap.get(item.tv_show_id) ?? "—") : "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex meta-label px-2 py-1 ${badge.tone === "published" || badge.tone === "scheduled-done" ? "bg-[#174E59] text-[#d6ecef]" : badge.tone === "scheduled-pending" ? "bg-[#990F3D]/30 text-[#ff8fa8]" : "bg-[#113E47] text-[#A3C4CC]"}`}>
                        {badge.label}
                      </span>
                      {item.is_featured && <span className="ml-2 meta-label text-[#E11D48]">Vedette</span>}
                    </td>
                    <td className="px-4 py-3 font-ui text-xs text-[#A3C4CC] whitespace-nowrap">{formatShortDate(item.published_at)}<br />{formatTime(item.published_at)}</td>
                    <td className="px-4 py-3 font-ui text-sm text-[#A3C4CC]">{item.views_count ?? 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <a href={`/watch/${item.slug}`} target="_blank" rel="noreferrer" className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC] hover:bg-[#113E47]">Aperçu</a>
                        <button type="button" onClick={() => openEdit(item)} className="px-2.5 py-1.5 border border-[#1F5E6B] font-ui text-[11px] text-[#A3C4CC] hover:text-[#F8FAFC] hover:bg-[#113E47]">Modifier</button>
                        {role !== "author" && <button type="button" onClick={() => remove(item)} className="px-2.5 py-1.5 border border-[#5a2035] font-ui text-[11px] text-[#ff8fa8] hover:bg-[#990F3D]/20">Supprimer</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-2 ${className}`}>
      <span className="meta-label text-[#A3C4CC]">{label}</span>
      {children}
    </label>
  );
}
