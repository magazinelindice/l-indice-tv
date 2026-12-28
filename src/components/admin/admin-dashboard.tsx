"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import type { AdminRole } from "@/lib/types";
import { ADMIN_ROLE_LABEL } from "@/lib/types";
import { useAdminAuth } from "@/lib/admin/use-admin-auth";
import { MonitoringPanel } from "@/components/admin/monitoring-panel";
import { VideosPanel } from "@/components/admin/videos-panel";
import { ShowsPanel } from "@/components/admin/shows-panel";
import { LivePanel } from "@/components/admin/live-panel";
import { AdsPanel } from "@/components/admin/ads-panel";

const TABS = [
  { id: "monitoring", label: "Monitoring & Audience" },
  { id: "videos", label: "Vidéos & Épisodes" },
  { id: "emissions", label: "Émissions & Séries" },
  { id: "direct", label: "Direct TV" },
  { id: "publicites", label: "Publicités & Sponsors" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const ROLE_TABS: Record<AdminRole, readonly TabId[]> = {
  super_admin: TABS.map((t) => t.id),
  editor: ["monitoring", "videos", "emissions", "direct"],
  author: ["videos"],
};

function isTab(value: string | null, allowed: readonly TabId[]): value is TabId {
  return value !== null && allowed.some((t) => t === value);
}

export function AdminDashboard({ role }: { role: AdminRole }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A252B]" />}>
      <AdminDashboardInner role={role} />
    </Suspense>
  );
}

function AdminDashboardInner({ role }: { role: AdminRole }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const auth = useAdminAuth();
  const allowed = ROLE_TABS[role] ?? ROLE_TABS.author;
  const raw = searchParams.get("tab");
  const tab: TabId = isTab(raw, allowed) ? raw : allowed[0];
  const visible = TABS.filter((t) => allowed.includes(t.id));
  const active = visible.find((t) => t.id === tab) ?? visible[0];

  if (auth.status === "loading") {
    return <div className="min-h-screen bg-[#0A252B] flex items-center justify-center text-[#A3C4CC] font-ui">Chargement…</div>;
  }
  if (auth.status === "error") {
    return (
      <div className="min-h-screen bg-[#0A252B] flex items-center justify-center px-6">
        <div className="max-w-lg border border-[#1F5E6B] bg-[#0C2D34] p-8">
          <p className="meta-label text-[#E11D48]">Configuration requise</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-[#F8FAFC]">Supabase n&rsquo;est pas connecté</h1>
          <p className="mt-4 font-ui text-sm text-[#A3C4CC]">{auth.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A252B] text-[#F8FAFC]">
      <div className="border-b border-[#1F5E6B] bg-[#0C2D34]">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link href="/" className="font-display text-xl font-semibold text-[#F8FAFC]">L&rsquo;indice <span className="text-[#A3C4CC]">TV</span></Link>
            <span className="hidden sm:inline meta-label text-[#7fa7b0]">Back-office</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:inline font-ui text-xs text-[#A3C4CC] truncate max-w-[260px]">{auth.session.user.email}</span>
            <span className="meta-label bg-[#113E47] border border-[#1F5E6B] px-2 py-1 text-[#A3C4CC]">{ADMIN_ROLE_LABEL[role]}</span>
            <button type="button" onClick={auth.signOut} className="font-ui text-[11px] font-semibold tracking-[0.08em] uppercase text-[#A3C4CC] hover:text-[#F8FAFC] transition-colors">
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-8">
        <div className="mb-8">
          <p className="meta-label text-[#E11D48]">Tableau de bord</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">{active.label}</h1>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[250px_1fr]">
          <aside>
            <nav aria-label="Sections du back-office" className="hidden lg:block border border-[#1F5E6B] bg-[#0C2D34]">
              <ul className="py-2">
                {visible.map((item) => {
                  const isActive = item.id === tab;
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/admin?tab=${item.id}`}
                        aria-current={isActive ? "page" : undefined}
                        className="admin-nav-item"
                        data-active={isActive}
                      >
                        <TabIcon id={item.id} />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <label className="flex flex-col gap-2 lg:hidden">
              <span className="meta-label text-[#A3C4CC]">Section</span>
              <select
                value={tab}
                onChange={(e) => router.push(`/admin?tab=${e.target.value}`)}
                className="input"
              >
                {visible.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
          </aside>

          <main className="min-w-0">
            {tab === "monitoring" && <MonitoringPanel role={role} />}
            {tab === "videos" && <VideosPanel role={role} />}
            {tab === "emissions" && <ShowsPanel role={role} />}
            {tab === "direct" && <LivePanel />}
            {tab === "publicites" && <AdsPanel />}
          </main>
        </div>
      </div>
    </div>
  );
}

function TabIcon({ id }: { id: TabId }) {
  const cls = "h-4 w-4 shrink-0";
  const common = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, className: cls };
  switch (id) {
    case "monitoring": return <svg {...common}><path d="M4 19h16"/><path d="M7 16V9"/><path d="M12 16V5"/><path d="M17 16v-7"/></svg>;
    case "videos": return <svg {...common}><rect x="3" y="5" width="14" height="14" rx="2"/><path d="m10 9 4 3-4 3z" fill="currentColor" stroke="none"/></svg>;
    case "emissions": return <svg {...common}><path d="M4 6h7v5H4zM13 6h7v5h-7zM4 14h7v4H4zM13 14h7v4h-7z"/></svg>;
    case "direct": return <svg {...common}><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>;
    case "publicites": return <svg {...common}><path d="M12 3v3M12 18v3M4.2 7.2l2.1 2.1M17.7 16.7l2.1 2.1M3 12h3M18 12h3"/><circle cx="12" cy="12" r="3"/></svg>;
  }
}
