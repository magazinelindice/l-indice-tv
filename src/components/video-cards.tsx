import Link from "next/link";
import Image from "next/image";
import type { Article, TvShow } from "@/lib/types";
import { thumbnailFor } from "@/lib/tv";

export function formatDuration(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v ? v : null;
}

export function EpisodeCard({ article, show }: { article: Article; show?: TvShow | null }) {
  const thumb = thumbnailFor(article);
  const duration = formatDuration(article.video_duration);
  return (
    <Link href={`/watch/${article.slug}`} className="group block min-w-0">
      <div className="relative aspect-video overflow-hidden bg-[#0C2D34] border border-line">
        {thumb ? (
          <Image
            src={thumb}
            alt={article.title}
            fill
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#174E59] to-[#0C2D34]">
            <PlayIcon className="h-10 w-10 text-[#7fa7b0]" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-70 group-hover:opacity-90 transition-opacity" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 border border-white/25 text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
            <PlayIcon className="h-4 w-4 ml-0.5" />
          </span>
        </div>
        {duration && (
          <span className="absolute bottom-2 right-2 bg-black/75 px-1.5 py-0.5 font-ui text-[10px] font-semibold tracking-[0.06em] text-white">
            {duration}
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="meta-label text-accent-bright line-clamp-1">{show?.title ?? article.category ?? "L'indice TV"}</p>
        <h3 className="mt-1.5 font-display text-[20px] leading-[1.15] font-semibold text-ink group-hover:text-white transition-colors line-clamp-2">
          {article.title}
        </h3>
        {article.dek && <p className="mt-1.5 font-ui text-sm text-muted line-clamp-2 leading-relaxed">{article.dek}</p>}
      </div>
    </Link>
  );
}

export function ShowPosterCard({ show }: { show: TvShow }) {
  return (
    <Link href={`/emission/${show.slug}`} className="group block">
      <div className="relative aspect-[2/3] overflow-hidden bg-[#0C2D34] border border-line">
        {show.poster_url ? (
          <Image
            src={show.poster_url}
            alt={show.title}
            fill
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-[#174E59] to-[#081d22] flex items-end p-5">
            <span className="font-display text-3xl font-semibold text-ink/90 leading-tight">{show.title}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#081d22] via-[#081d22]/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
          <p className="meta-label text-[#f1b3c6] mb-2">Émission</p>
          <h3 className="font-display text-2xl sm:text-[28px] leading-[1.05] font-semibold text-ink group-hover:text-white transition-colors">
            {show.title}
          </h3>
          {show.host && <p className="mt-2 font-ui text-xs text-muted">Avec {show.host}</p>}
        </div>
      </div>
    </Link>
  );
}

export function PlayIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M8 5.5v13l11-6.5L8 5.5Z" />
    </svg>
  );
}
