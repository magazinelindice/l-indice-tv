import type { Article } from "@/lib/types";
import { embedUrl, isDirectVideoFile, isLikelyImageUrl } from "@/lib/tv";

export function VideoPlayer({ article, autoPlay = false, title }: { article: Article; autoPlay?: boolean; title?: string }) {
  const raw = article.video_url ?? "";
  const embed = embedUrl(raw);
  const label = title ?? article.title;

  if (!embed) {
    return (
      <div className="aspect-video w-full bg-[#0C2D34] border border-line flex items-center justify-center">
        <p className="font-ui text-sm text-muted">Lien vidéo indisponible.</p>
      </div>
    );
  }

  if (isDirectVideoFile(embed)) {
    return (
      <div className="aspect-video w-full bg-black border border-line overflow-hidden">
        <video
          className="w-full h-full"
          controls
          autoPlay={autoPlay}
          playsInline
          preload="metadata"
          poster={isLikelyImageUrl(article.image_url) ? article.image_url ?? undefined : undefined}
        >
          <source src={embed} />
        </video>
      </div>
    );
  }

  const src = autoPlay ? embed + (embed.includes("?") ? "&" : "?") + "autoplay=1" : embed;

  return (
    <div className="aspect-video w-full bg-black border border-line overflow-hidden">
      <iframe
        src={src}
        title={label}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
