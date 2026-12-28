import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/site-footer";
import { VideoPlayer } from "@/components/video-player";
import { EpisodeCard, PlayIcon } from "@/components/video-cards";
import { ViewTracker } from "@/components/view-tracker";
import { getVideoBySlug, getRelatedVideos, getTvShows } from "@/lib/tv";
import { formatShortDate } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  "use cache";
  const { slug } = await params;
  const article = await getVideoBySlug(slug);
  if (!article) return { title: "Vidéo" };
  return {
    title: article.title,
    description: article.dek,
    openGraph: {
      title: article.title,
      description: article.dek,
      images: article.image_url ? [{ url: article.image_url }] : undefined,
      type: "video.other",
    },
  };
}

export default function WatchPage({ params }: Props) {
  return (
    <PublicShell>
      <Suspense fallback={<WatchSkeleton />}>
        <WatchContent params={params} />
      </Suspense>
    </PublicShell>
  );
}

async function WatchContent({ params }: Props) {
  const { slug } = await params;
  const article = await getVideoBySlug(slug);
  if (!article) notFound();

  const [related, shows] = await Promise.all([
    getRelatedVideos(article, 4),
    getTvShows(),
  ]);
  const show = article.tv_show_id ? shows.find((s) => s.id === article.tv_show_id) ?? null : null;
  const showMap = new Map(shows.map((s) => [s.id, s]));

  return (
    <>
      <ViewTracker articleId={article.id} />
      <article className="mx-auto max-w-[1600px] px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            <div className="max-w-[1280px]">
              <VideoPlayer article={article} title={article.title} />
            </div>

            <div className="mt-6 max-w-4xl">
              <div className="flex flex-wrap items-center gap-3">
                {show ? (
                  <Link href={`/emission/${show.slug}`} className="meta-label text-accent-bright hover:text-white transition-colors">
                    {show.title}
                  </Link>
                ) : (
                  <span className="meta-label text-accent-bright">{article.category || "L'indice TV"}</span>
                )}
                {article.video_duration && <span className="meta-label text-muted">{article.video_duration}</span>}
                <span className="meta-label text-muted">{formatShortDate(article.published_at)}</span>
              </div>

              <h1 className="mt-3 font-display text-3xl sm:text-5xl font-semibold leading-[1.02] tracking-tight text-ink">
                {article.title}
              </h1>

              {article.dek && (
                <p className="mt-5 font-ui text-lg leading-relaxed text-[#d6e5e8] max-w-3xl">
                  {article.dek}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
                <div className="flex items-center gap-3 min-w-0">
                  {article.author_avatar_url ? (
                    <Image src={article.author_avatar_url} alt={article.author ?? "Auteur"} width={40} height={40} className="h-10 w-10 rounded-full object-cover border border-line" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-[#174E59] border border-line flex items-center justify-center">
                      <span className="font-ui text-xs font-bold text-muted">{(article.author ?? "LI").slice(0, 2).toUpperCase()}</span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-ui text-sm font-semibold text-ink truncate">{article.author ?? "La rédaction de L'indice"}</p>
                    <p className="font-ui text-xs text-muted">L&rsquo;indice TV</p>
                  </div>
                </div>
                <ShareActions title={article.title} slug={article.slug} />
              </div>

              {article.content && article.content !== article.dek && (
                <div className="mt-8 max-w-3xl">
                  {article.content.split(/\n\s*\n/).map((block, i) => (
                    <p key={i} className="font-ui text-[16px] leading-[1.85] text-[#dbe8eb] mb-5">{block}</p>
                  ))}
                </div>
              )}
            </div>
          </div>

          <aside className="min-w-0">
            <div className="border-t border-line pt-4 xl:border-t-0 xl:pt-0">
              <p className="meta-label text-accent-bright mb-5">À regarder ensuite</p>
              <div className="flex flex-col gap-6">
                {related.length === 0 && <p className="font-ui text-sm text-muted">Plus de vidéos bientôt.</p>}
                {related.map((item) => (
                  <Link key={item.id} href={`/watch/${item.slug}`} className="group flex gap-3">
                    <div className="relative w-36 sm:w-40 shrink-0 aspect-video overflow-hidden bg-[#0C2D34] border border-line">
                      {item.image_url ? (
                        <Image src={item.image_url} alt={item.title} fill className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" sizes="160px" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#0C2D34]"><PlayIcon className="h-5 w-5 text-[#7fa7b0]" /></div>
                      )}
                      {item.video_duration && <span className="absolute bottom-1 right-1 bg-black/75 px-1 py-0.5 font-ui text-[9px] font-semibold text-white">{item.video_duration}</span>}
                    </div>
                    <div className="min-w-0 py-0.5">
                      <p className="meta-label text-muted line-clamp-1">{item.tv_show_id ? (showMap.get(item.tv_show_id)?.title ?? "Émission") : (item.category || "Vidéo")}</p>
                      <h3 className="mt-1 font-display text-base leading-[1.2] font-semibold text-ink group-hover:text-white transition-colors line-clamp-3">{item.title}</h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-4 sm:px-6 pb-16 border-t border-line pt-10">
          <p className="meta-label text-accent-bright">Continuer</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-ink mb-8">Plus d&rsquo;épisodes</h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => <EpisodeCard key={item.id} article={item} show={item.tv_show_id ? showMap.get(item.tv_show_id) : null} />)}
          </div>
        </section>
      )}
    </>
  );
}

function WatchSkeleton() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-8 sm:py-10 animate-pulse">
      <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <div className="aspect-video w-full max-w-[1280px] bg-[#0C2D34] border border-line" />
          <div className="max-w-4xl space-y-4">
            <div className="h-3 w-40 bg-[#174E59]" />
            <div className="h-12 w-3/4 bg-[#0C2D34]" />
            <div className="h-4 w-full bg-[#0C2D34]" />
            <div className="h-4 w-2/3 bg-[#0C2D34]" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="h-3 w-36 bg-[#174E59]" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="w-36 sm:w-40 shrink-0 aspect-video bg-[#0C2D34] border border-line" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 w-20 bg-[#174E59]" />
                <div className="h-4 w-full bg-[#0C2D34]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ShareActions({ title, slug }: { title: string; slug: string }) {
  const url = `${process.env.NEXT_PUBLIC_SITE_URL || ""}/watch/${slug}`;
  const text = encodeURIComponent(title);
  const shareUrl = encodeURIComponent(url);
  return (
    <div className="flex items-center gap-2">
      <span className="meta-label text-muted mr-2">Partager</span>
      <a href={`https://twitter.com/intent/tweet?text=${text}&url=${shareUrl}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 w-9 items-center justify-center border border-line text-muted hover:text-ink hover:bg-surface-hover transition-colors" aria-label="Partager sur X">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      </a>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 w-9 items-center justify-center border border-line text-muted hover:text-ink hover:bg-surface-hover transition-colors" aria-label="Partager sur LinkedIn">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 w-9 items-center justify-center border border-line text-muted hover:text-ink hover:bg-surface-hover transition-colors" aria-label="Partager sur Facebook">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
      </a>
    </div>
  );
}
