import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/site-footer";
import { EpisodeCard } from "@/components/video-cards";
import { getTvShowBySlug, getVideosByShow } from "@/lib/tv";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  "use cache";
  const { slug } = await params;
  const show = await getTvShowBySlug(slug);
  if (!show) return { title: "Émission" };
  return { title: show.title, description: show.description ?? `Tous les épisodes de ${show.title}.` };
}

export default function EmissionPage({ params }: Props) {
  return (
    <PublicShell>
      <Suspense fallback={<EmissionSkeleton />}>
        <EmissionContent params={params} />
      </Suspense>
    </PublicShell>
  );
}

async function EmissionContent({ params }: Props) {
  const { slug } = await params;
  const show = await getTvShowBySlug(slug);
  if (!show) notFound();
  const episodes = await getVideosByShow(show.id, 40);

  return (
    <>
      <section className="border-b border-line bg-[#0A252B]">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-10 sm:py-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-end">
            <div className="relative aspect-[2/3] w-full max-w-[280px] overflow-hidden bg-[#0C2D34] border border-line">
              {show.poster_url ? (
                <Image src={show.poster_url} alt={show.title} fill className="object-cover" sizes="280px" priority />
              ) : show.banner_url ? (
                <Image src={show.banner_url} alt={show.title} fill className="object-cover" sizes="280px" priority />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-b from-[#174E59] to-[#081d22]" />
              )}
            </div>
            <div className="pb-2">
              <p className="meta-label text-accent-bright">Émission</p>
              <h1 className="mt-3 font-display text-4xl sm:text-6xl font-semibold leading-[0.95] tracking-tight text-ink">{show.title}</h1>
              {show.description && <p className="mt-5 max-w-3xl font-ui text-base sm:text-lg leading-relaxed text-[#d6e5e8]">{show.description}</p>}
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-ui text-sm text-muted">
                {show.host && <p><span className="text-[#7fa7b0]">Présentation :</span> <span className="text-ink">{show.host}</span></p>}
                {show.schedule && <p><span className="text-[#7fa7b0]">Rythme :</span> <span className="text-ink">{show.schedule}</span></p>}
                <p><span className="text-[#7fa7b0]">Épisodes :</span> <span className="text-ink">{episodes.length}</span></p>
              </div>
            </div>
          </div>
        </div>
        {show.banner_url && (
          <div className="relative h-[28vh] min-h-[180px] w-full border-t border-line overflow-hidden">
            <Image src={show.banner_url} alt="" fill className="object-cover opacity-30" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A252B] to-transparent" />
          </div>
        )}
      </section>

      <section className="mx-auto max-w-[1600px] px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="meta-label text-accent-bright">Tous les épisodes</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink">Regarder</h2>
          </div>
        </div>
        {episodes.length === 0 ? (
          <p className="font-ui text-muted">Aucun épisode publié pour le moment.</p>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {episodes.map((ep) => <EpisodeCard key={ep.id} article={ep} show={show} />)}
          </div>
        )}
      </section>
    </>
  );
}

function EmissionSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="border-b border-line bg-[#0A252B]">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-10 sm:py-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-end">
            <div className="aspect-[2/3] w-full max-w-[280px] bg-[#0C2D34] border border-line" />
            <div className="pb-2 space-y-4">
              <div className="h-3 w-24 bg-[#174E59]" />
              <div className="h-12 w-2/3 max-w-lg bg-[#0C2D34]" />
              <div className="h-4 w-full max-w-xl bg-[#0C2D34]" />
              <div className="h-4 w-1/2 max-w-md bg-[#0C2D34]" />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-12">
        <div className="h-8 w-48 bg-[#0C2D34] mb-8" />
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-video w-full bg-[#0C2D34] border border-line" />
              <div className="h-4 w-4/5 bg-[#0C2D34]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
