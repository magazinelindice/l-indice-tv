"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Metrics = {
  published: number;
  scheduled: number;
  drafts: number;
  totalViews: number;
  top: { id: string; title: string; views_count: number; published_at: string }[];
};

export function MonitoringPanel({ role }: { role: string }) {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const nowIso = new Date().toISOString();
        const base = () => supabase.from("articles").select("id", { count: "exact", head: true }).not("video_url", "is", null);
        const [pub, sched, draft, viewsRes, topRes] = await Promise.all([
          base().eq("status", "published").lte("published_at", nowIso),
          base().eq("status", "scheduled").gt("published_at", nowIso),
          base().eq("status", "draft"),
          supabase.from("articles").select("views_count").not("video_url", "is", null),
          supabase.from("articles").select("id,title,views_count,published_at,status,video_url").not("video_url", "is", null).in("status", ["published", "scheduled"]).lte("published_at", nowIso).order("views_count", { ascending: false }).limit(5),
        ]);
        const firstErr = [pub, sched, draft, viewsRes, topRes].find((r) => r.error)?.error;
        if (firstErr) throw new Error(firstErr.message);
        const totalViews = ((viewsRes.data ?? []) as { views_count: number | null }[]).reduce((s, r) => s + (r.views_count ?? 0), 0);
        if (!active) return;
        setMetrics({
          published: pub.count ?? 0,
          scheduled: sched.count ?? 0,
          drafts: draft.count ?? 0,
          totalViews,
          top: ((topRes.data ?? []) as Metrics["top"]).map((r) => ({ ...r, views_count: r.views_count ?? 0 })),
        });
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Chargement impossible.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="h-24 animate-pulse bg-[#0C2D34] border border-[#1F5E6B]" />)}</div>;
  if (error) return <p className="border border-[#990F3D] bg-[#990F3D]/10 px-4 py-3 font-ui text-sm text-[#ff8fa8]">{error}</p>;
  if (!metrics) return null;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Vidéos publiées" value={metrics.published} />
        <Kpi label="Programmées" value={metrics.scheduled} accent />
        <Kpi label="Brouillons" value={metrics.drafts} />
        <Kpi label="Vues cumulées" value={metrics.totalViews} />
      </div>

      <div className="border border-[#1F5E6B] bg-[#0C2D34] p-5">
        <p className="meta-label text-[#E11D48]">Top 5 — Vidéos les plus vues</p>
        {metrics.top.length === 0 ? (
          <p className="mt-4 font-ui text-sm text-[#A3C4CC]">Aucune donnée de lecture pour le moment.</p>
        ) : (
          <ol className="mt-4 divide-y divide-[#1F5E6B]">
            {metrics.top.map((item, index) => (
              <li key={item.id} className="flex items-start gap-4 py-3">
                <span className="font-display text-xl font-semibold text-[#E11D48] w-5">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-ui text-sm font-semibold text-[#F8FAFC] truncate">{item.title}</p>
                  <p className="mt-0.5 font-ui text-xs text-[#A3C4CC]">{new Date(item.published_at).toLocaleDateString("fr-FR")}</p>
                </div>
                <span className="meta-label text-[#A3C4CC] shrink-0">{item.views_count} vues</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {role !== "super_admin" && role !== "editor" && (
        <p className="font-ui text-sm text-[#A3C4CC]">Accès limité au rôle auteur.</p>
      )}
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="border border-[#1F5E6B] bg-[#0C2D34] p-4">
      <p className={`font-display text-3xl font-semibold ${accent ? "text-[#E11D48]" : "text-[#F8FAFC]"}`}>{value.toLocaleString("fr-FR")}</p>
      <p className="mt-2 meta-label text-[#A3C4CC]">{label}</p>
    </div>
  );
}
