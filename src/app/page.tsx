import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PublicShell } from "@/components/site-footer";
import { EpisodeCard, ShowPosterCard, PlayIcon } from "@/components/video-cards";

import { getFeaturedVideo, getPublishedVideos, getTvShows, embedUrl } from "@/lib/tv";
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
  const [settings, featured, videos, shows] = await Promise.all([
    getTvSettings(),
    getFeaturedVideo(),
    getPublishedVideos(24),
    getTvShows(),
  ]);

  const filtered = query
    ? videos.filter((v) => {
        const hay = `${v.title} ${v.dek} ${v.author ?? ""} ${v.category}`.toLowerCase();
        return hay.includes(query.toLowerCase());
      })
    : videos;

  const hero = featured && (!query || filtered.some((v) => v.id === featured.id)) ? featured : filtered[0] ?? null;
  const rest = filtered.filter((v) => v.id !== hero?.id);
  const showMap = new Map(shows.map((s) => [s.id, s]));

  const grouped = groupByShow(rest, showMap);

  return (
    <>
      {settings.tv_live_enabled && settings.tv_live_url ? (
        <LiveBanner title={settings.tv_live_title} url={settings.tv_live_url} />
      ) : null}

      {query ? (
        <section className="mx-auto max-w-[1600px] px-4 sm:px-6 py-10">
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
          {hero ? <Hero article={hero} show={hero.tv_show_id ? showMap.get(hero.tv_show_id) ?? null : null} /> : <EmptyHero />}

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
                  <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-ink">{show.title}</h2>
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

function Hero({ article, show }: { article: Article; show: TvShow | null }) {
  const image = article.image_url || (article.video_url ? `https://i.ytimg.com/vi/${extractYt(article.video_url) ?? ""}/maxresdefault.jpg` : null);
  return (
    <section className="relative min-h-[75vh] lg:min-h-[78vh] flex items-end overflow-hidden border-b border-line bg-[#081d22]">
      {image && (
        <Image
          src={image}
          alt={article.title}
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#081d22] via-[#081d22]/55 to-[#081d22]/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#081d22]/85 via-[#081d22]/30 to-transparent" />
      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-col justify-end min-h-[75vh] lg:min-h-[78vh] px-4 sm:px-6 pt-28 md:pt-36 pb-12 sm:pb-16 lg:pb-20">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="meta-label bg-[#990F3D] text-white px-2.5 py-1">
              {show?.title ?? article.category ?? "À la une"}
            </span>
            {article.video_duration && (
              <span className="meta-label text-[#d6e5e8]">{article.video_duration}</span>
            )}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl font-semibold leading-[0.95] tracking-tight text-ink">
            {article.title}
          </h1>
          {article.dek && (
            <p className="mt-5 max-w-2xl font-ui text-base sm:text-lg leading-relaxed text-[#d6e5e8]">
              {article.dek}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href={`/watch/${article.slug}`} className="btn-primary">
              <PlayIcon className="h-4 w-4" />
              <span>Regarder maintenant</span>
            </Link>
            {show && (
              <Link href={`/emission/${show.slug}`} className="btn-ghost">
                Voir l&rsquo;émission
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function extractYt(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.replace("/", "") || null;
    if (u.hostname.includes("youtube.com")) return u.searchParams.get("v") || u.pathname.split("/").pop() || null;
  } catch { return null; }
  return null;
}

function LiveBanner({ title, url }: { title: string | null; url: string }) {
  const embed = embedUrl(url);
  const isFile = /\.(mp4|webm|m3u8)(\?|$)/i.test(url);
  return (
    <section id="direct" className="border-b border-line bg-[#0A252B]">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex items-center gap-3 mb-5">
          <span className="relative flex h-3 w-3">
            <span className="live-dot absolute inline-flex h-full w-full rounded-full bg-[#E11D48]"></span>
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[#E11D48]"></span>
          </span>
          <p className="meta-label text-[#ff6b8f]">En direct</p>
          {title && <p className="font-ui text-sm text-muted ml-2">{title}</p>}
        </div>
        <div className="max-w-5xl">
          <div className="aspect-video w-full bg-black border border-line overflow-hidden">
            {isFile ? (
              <video className="w-full h-full" controls autoPlay playsInline src={url} />
            ) : embed ? (
              <iframe
                src={embed + (embed.includes("?") ? "&" : "?") + "autoplay=1"}
                title={title ?? "Direct L'indice TV"}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted font-ui">Flux en direct indisponible.</div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function EmptyHero() {
  return (
    <section className="min-h-[55vh] flex items-end border-b border-line bg-[#0A252B]">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 py-16">
        <p className="meta-label text-accent-bright">L&rsquo;indice TV</p>
        <h1 className="mt-4 font-display text-5xl sm:text-7xl font-semibold leading-[0.95] tracking-tight text-ink max-w-4xl">
          La vidéo, au cœur de l&rsquo;info.
        </h1>
        <p className="mt-6 max-w-2xl font-ui text-lg text-muted leading-relaxed">
          Émissions, interviews et reportages. Les premiers épisodes arrivent bientôt.
        </p>
      </div>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-10 animate-pulse">
      <div className="aspect-[21/9] w-full bg-[#0C2D34]" />
      <div className="mt-10 h-8 w-64 bg-[#0C2D34]" />
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
        {[0,1,2,3].map((i) => <div key={i} className="aspect-[2/3] bg-[#0C2D34]" />)}
      </div>
    </div>
  );
}
