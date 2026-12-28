import Link from "next/link";
import { Suspense } from "react";
import { PublicShell } from "@/components/site-footer";
import { EpisodeCard, ShowPosterCard } from "@/components/video-cards";
import { TvHeroCarousel, type HeroSlide } from "@/components/tv-hero-carousel";
import { getPublishedVideos, getTvShows, thumbnailFor } from "@/lib/tv";
import { getTvSettings } from "@/lib/settings";
import type { Article, TvShow } from "@/lib/types";

export const metadata = {
  title: "L'indice TV",
  description: "Émissions, reportages, interviews et direct — la plateforme vidéo de L'indice.",
};

type PageProps = { searchParams: Promise<{ q?: string }> };

export default function HomePage({ searchParams }: PageProps) {
  return (
    <PublicShell>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </PublicShell>
  );
}

async function HomeContent({ searchParams }: { searchParams: PageProps["searchParams"] }) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const [settings, videos, shows] = await Promise.all([
    getTvSettings(),
    getPublishedVideos(100),
    getTvShows(),
  ]);

  const filtered = query
    ? videos.filter((v) => {
        const hay = `${v.title} ${v.dek} ${v.author ?? ""} ${v.category}`.toLowerCase();
        return hay.includes(query.toLowerCase());
      })
    : videos;

  const showMap = new Map(shows.map((s) => [s.id, s]));
  const heroSlides = buildHeroSlides(settings.tv_live_enabled, settings.tv_live_title, settings.tv_live_url, filtered, showMap);
  const heroIds = new Set(heroSlides.filter((s) => s.kind === "video").map((s) => s.key.replace(/^video:/, "")));
  const rest = filtered.filter((v) => !heroIds.has(v.id));
  const grouped = groupByShow(rest, showMap);

  return (
    <>
      {query ? (
        <section className="mx-auto max-w-[1600px] px-4 sm:px-6 pt-28 md:pt-36 pb-10">
          <p className="meta-label text-muted">Résultats de recherche</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink">« {query} »</h1>
          <p className="mt-2 font-ui text-sm text-muted">{filtered.length} vidéo{filtered.length > 1 ? "s" : ""}</p>
          {filtered.length === 0 ? (
            <p className="mt-10 font-ui text-muted">Aucune vidéo ne correspond à cette recherche.</p>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {filtered.map((v) => <EpisodeCard key={v.id} article={v} show={v.tv_show_id ? showMap.get(v.tv_show_id) : null} />)}
            </div>
          )}
        </section>
      ) : (
        <>
          <TvHeroCarousel slides={heroSlides} />

          {shows.length > 0 && (
            <section id="emissions" className="mx-auto max-w-[1600px] px-4 sm:px-6 py-14 border-t border-line">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="meta-label text-accent-bright">Programmes</p>
                  <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-ink">Nos Émissions &amp; Séries</h2>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {shows.slice(0, 4).map((show) => <ShowPosterCard key={show.id} show={show} />)}
              </div>
            </section>
          )}

          <section id="derniers" className="mx-auto max-w-[1600px] px-4 sm:px-6 py-14 border-t border-line">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="meta-label text-accent-bright">À la une</p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-ink">Derniers épisodes</h2>
              </div>
            </div>
            {rest.length === 0 ? (
              <p className="font-ui text-muted">Les prochains épisodes arrivent bientôt.</p>
            ) : (
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {rest.slice(0, 8).map((v) => <EpisodeCard key={v.id} article={v} show={v.tv_show_id ? showMap.get(v.tv_show_id) : null} />)}
              </div>
            )}
          </section>

          {grouped.map(({ show, items }) => (
            <section key={show.id} className="mx-auto max-w-[1600px] px-4 sm:px-6 py-14 border-t border-line">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="meta-label text-accent-bright">Émission</p>
                  <h2 className="mt-2 font-display text-3xl font-semibold text-ink">{show.title}</h2>
                  {show.description && <p className="mt-2 font-ui text-sm text-muted max-w-2xl line-clamp-2">{show.description}</p>}
                </div>
                <Link href={`/emission/${show.slug}`} className="hidden sm:inline-flex font-ui text-[11px] font-bold tracking-[0.1em] uppercase text-muted hover:text-ink transition-colors shrink-0">
                  Voir tout →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {items.slice(0, 4).map((v) => <EpisodeCard key={v.id} article={v} show={show} />)}
              </div>
            </section>
          ))}
        </>
      )}
    </>
  );
}

function groupByShow(videos: Article[], showMap: Map<string, TvShow>): { show: TvShow; items: Article[] }[] {
  const groups = new Map<string, Article[]>();
  for (const v of videos) {
    if (!v.tv_show_id) continue;
    const arr = groups.get(v.tv_show_id) ?? [];
    arr.push(v);
    groups.set(v.tv_show_id, arr);
  }
  const out: { show: TvShow; items: Article[] }[] = [];
  for (const [id, items] of groups) {
    const show = showMap.get(id);
    if (show) out.push({ show, items });
  }
  return out;
}

function buildHeroSlides(
  liveEnabled: boolean,
  liveTitle: string | null,
  liveUrl: string | null,
  videos: Article[],
  showMap: Map<string, TvShow>,
): HeroSlide[] {
  const slides: HeroSlide[] = [];
  const hasLive = liveEnabled && Boolean(liveUrl?.trim());
  if (hasLive && liveUrl) {
    slides.push({
      key: "live",
      kind: "live",
      badge: "En direct",
      title: liveTitle?.trim() || "Le direct L'indice TV",
      dek: "Suivez le direct de L'indice TV en temps réel.",
      href: liveUrl,
      mediaUrl: liveUrl,
      posterUrl: null,
      duration: null,
    });
  }

  const featured = videos.filter((v) => v.is_featured === true).slice(0, 5);
  const heroVideos = featured.length > 0 ? featured : !hasLive && videos.length > 0 ? [videos[0]] : [];
  for (const v of heroVideos) {
    slides.push({
      key: `video:${v.id}`,
      kind: "video",
      badge: (v.tv_show_id ? showMap.get(v.tv_show_id)?.title : null) ?? v.category ?? "À la une",
      title: v.title,
      dek: v.dek ?? "",
      href: `/watch/${v.slug}`,
      mediaUrl: v.video_url ?? null,
      posterUrl: thumbnailFor(v),
      duration: v.video_duration ?? null,
    });
  }
  return slides;
}

function HomeSkeleton() {
  return (
    <div className="animate-pulse border-b border-line bg-[#081d22] pt-20 md:pt-24">
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 pt-6">
        <div className="flex gap-2 mb-8">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-[3px] flex-1 bg-white/15 rounded-full" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[38%_62%] gap-8 items-center py-12">
          <div className="space-y-4">
            <div className="h-6 w-28 bg-[#174E59]" />
            <div className="h-10 w-full max-w-md bg-[#0C2D34]" />
            <div className="h-10 w-4/5 max-w-sm bg-[#0C2D34]" />
            <div className="h-4 w-full max-w-sm bg-[#0C2D34]" />
            <div className="h-4 w-2/3 max-w-xs bg-[#0C2D34]" />
          </div>
          <div className="aspect-video w-full bg-[#0C2D34] border border-[#1F5E6B]" />
        </div>
      </div>
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-10">
        <div className="mt-2 h-8 w-64 bg-[#0C2D34]" />
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[2/3] bg-[#0C2D34]" />)}
        </div>
      </div>
    </div>
  );
}
