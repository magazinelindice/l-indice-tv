"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { embedUrl, isDirectVideoFile } from "@/lib/tv";

export type HeroSlide = {
  key: string;
  kind: "live" | "video";
  badge: string;
  title: string;
  dek: string;
  href: string;
  mediaUrl: string | null;
  posterUrl: string | null;
  duration: string | null;
};

type PreviewMedia =
  | { kind: "file"; src: string }
  | { kind: "youtube"; src: string }
  | { kind: "vimeo"; src: string }
  | { kind: "iframe"; src: string };

function previewEmbedUrl(raw: string): PreviewMedia | null {
  const url = raw.trim();
  if (!url) return null;
  if (isDirectVideoFile(url) || /\.(m3u8)(\?|$)/i.test(url)) return { kind: "file", src: url };
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be") || u.hostname.includes("youtube.com")) {
      let id = "";
      if (u.hostname.includes("youtu.be")) id = u.pathname.replace("/", "");
      else {
        id = u.searchParams.get("v") ?? "";
        if (!id) {
          const m = u.pathname.match(/\/(embed|shorts|live)\/([^/?]+)/);
          if (m) id = m[2];
        }
      }
      if (id) {
        return {
          kind: "youtube",
          src: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1&modestbranding=1&rel=0&enablejsapi=1`,
        };
      }
    }
    if (u.hostname.includes("vimeo.com")) {
      const m = u.pathname.match(/\/(\d+)/);
      if (m) return { kind: "vimeo", src: `https://player.vimeo.com/video/${m[1]}?autoplay=1&muted=1&loop=1&background=1&autopause=0` };
    }
    if (/^https?:\/\//.test(url)) return { kind: "iframe", src: embedUrl(url) ?? url };
  } catch {
    return null;
  }
  return null;
}

function youtubeCommand(iframe: HTMLIFrameElement, func: "mute" | "unMute" | "playVideo") {
  iframe.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
}

function vimeoCommand(iframe: HTMLIFrameElement, method: "setVolume" | "play", value?: number) {
  iframe.contentWindow?.postMessage(JSON.stringify({ method, value }), "*");
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      {direction === "left" ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 6l6 6-6 6" />}
    </svg>
  );
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none" />
      {muted ? <path d="m16 9 5 5M21 9l-5 5" /> : <path d="M15 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12" />}
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 3H3v4M17 3h4v4M7 21H3v-4M17 21h4v-4" />
    </svg>
  );
}

function PlayBadge() {
  return (
    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/35 transition-colors group-hover:border-white/70">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 ml-0.5" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5L8 5.5Z" /></svg>
    </span>
  );
}

export function TvHeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const iframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const count = slides.length;
  const safeIndex = count === 0 ? 0 : Math.min(index, count - 1);
  const active = slides[safeIndex];

  const go = useCallback((target: number) => {
    if (count === 0) return;
    setIndex(((target % count) + count) % count);
  }, [count]);

  const applyMute = (nextMuted: boolean) => {
    setMuted(nextMuted);
    setPaused(true);
    if (!active) return;
    const video = videoRefs.current[active.key];
    if (video) {
      video.muted = nextMuted;
      void video.play().catch(() => undefined);
    }
    const iframe = iframeRefs.current[active.key];
    if (iframe && active.mediaUrl) {
      const info = previewEmbedUrl(active.mediaUrl);
      if (info?.kind === "youtube") {
        youtubeCommand(iframe, nextMuted ? "mute" : "unMute");
        youtubeCommand(iframe, "playVideo");
      }
      if (info?.kind === "vimeo") {
        vimeoCommand(iframe, "setVolume", nextMuted ? 0 : 1);
        vimeoCommand(iframe, "play");
      }
    }
  };

  useEffect(() => {
    if (count <= 1 || paused || hovered || !muted) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 8000);
    return () => window.clearInterval(id);
  }, [count, paused, hovered, muted]);

  if (count === 0 || !active) {
    return <EmptyHero />;
  }

  const isExternal = active.href.startsWith("http");
  const ctaClass = "inline-flex items-center gap-3 font-ui text-sm font-semibold text-white hover:text-[#f1d6df] transition-colors group";

  return (
    <section
      id="direct"
      className="relative border-b border-line bg-[#081d22] pt-20 md:pt-24 overflow-hidden"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-roledescription="carousel"
      aria-label="À la une"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
        <div className="flex items-center gap-2 pt-6" aria-label="Progression des slides">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              aria-label={`Aller au slide ${i + 1}`}
              aria-current={i === safeIndex}
              onClick={() => { setIndex(i); setPaused(true); }}
              className="relative h-[3px] flex-1 rounded-full bg-white/25 overflow-hidden"
            >
              <span
                className={"absolute inset-y-0 left-0 bg-white transition-[width] duration-300 " + (i === safeIndex ? "w-full" : "w-0")}
              />
            </button>
          ))}
        </div>

        <div className="relative">
          {count > 1 && (
            <>
              <button
                type="button"
                aria-label="Slide précédent"
                onClick={() => { go(safeIndex - 1); setPaused(true); }}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 sm:-translate-x-10 xl:-translate-x-16 z-20 h-14 w-10 flex items-center justify-center text-white/75 hover:text-white transition-colors"
              >
                <Chevron direction="left" />
              </button>
              <button
                type="button"
                aria-label="Slide suivant"
                onClick={() => { go(safeIndex + 1); setPaused(true); }}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 sm:translate-x-10 xl:translate-x-16 z-20 h-14 w-10 flex items-center justify-center text-white/75 hover:text-white transition-colors"
              >
                <Chevron direction="right" />
              </button>
            </>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[38%_62%] gap-8 items-center max-w-7xl mx-auto px-0 sm:px-6 lg:px-12 py-12 min-h-[60vh]">
            <div className="max-w-xl">
              {active.kind === "live" ? (
                <span className="inline-flex items-center gap-2 bg-[#E11D48] text-white px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase">
                  <span className="relative flex h-2 w-2">
                    <span className="live-dot absolute inline-flex h-full w-full rounded-full bg-white" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                  </span>
                  EN DIRECT
                </span>
              ) : (
                <span className="inline-flex items-center bg-transparent text-[#f1b3c6] border border-[#990F3D]/60 px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase">
                  {active.badge}
                </span>
              )}

              <h1 className="mt-6 font-display text-3xl md:text-4xl font-bold leading-tight tracking-tight text-white">
                {isExternal ? (
                  <a href={active.href} target="_blank" rel="noopener noreferrer" className="hover:text-[#f1d6df] transition-colors">
                    {active.title}
                  </a>
                ) : (
                  <Link href={active.href} className="hover:text-[#f1d6df] transition-colors">
                    {active.title}
                  </Link>
                )}
              </h1>

              {active.dek && (
                <p className="mt-4 font-ui text-sm md:text-base leading-relaxed text-[#A3C4CC] line-clamp-4 max-w-lg">
                  {active.dek}
                </p>
              )}

              <div className="mt-8">
                {isExternal ? (
                  <a href={active.href} target="_blank" rel="noopener noreferrer" className={ctaClass}>
                    <PlayBadge />
                    <span>▶ Voir la page complète</span>
                  </a>
                ) : (
                  <Link href={active.href} className={ctaClass}>
                    <PlayBadge />
                    <span>▶ Voir la page complète</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="relative">
              <div className="relative aspect-video w-full overflow-hidden bg-black shadow-2xl border border-[#1F5E6B]">
                {slides.map((s, i) => {
                  const isActive = i === safeIndex;
                  const media = s.mediaUrl ? previewEmbedUrl(s.mediaUrl) : null;
                  return (
                    <div
                      key={s.key}
                      className={"absolute inset-0 transition-opacity duration-500 " + (isActive ? "opacity-100" : "opacity-0 pointer-events-none")}
                      aria-hidden={!isActive}
                    >
                      {media ? (
                        media.kind === "file" ? (
                          <video
                            ref={(el) => { videoRefs.current[s.key] = el; }}
                            className="h-full w-full object-cover"
                            src={media.src}
                            poster={s.posterUrl ?? undefined}
                            autoPlay={isActive}
                            muted={muted}
                            loop
                            playsInline
                            preload={i === 0 ? "metadata" : "none"}
                          />
                        ) : (
                          <iframe
                            ref={(el) => { iframeRefs.current[s.key] = el; }}
                            src={media.src}
                            title={s.title}
                            className="h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                          />
                        )
                      ) : s.posterUrl ? (
                        <Image src={s.posterUrl} alt={s.title} fill unoptimized className="object-cover" sizes="(max-width: 1024px) 100vw, 62vw" />
                      ) : (
                        <div className="h-full w-full bg-gradient-to-br from-[#174E59] to-[#081d22]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                    </div>
                  );
                })}

                <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => applyMute(!muted)}
                    className="h-10 w-10 rounded-[4px] bg-white text-black shadow-md flex items-center justify-center hover:bg-[#f3f3f3] transition-colors"
                    aria-label={muted ? "Activer le son" : "Couper le son"}
                    title={muted ? "Activer le son" : "Couper le son"}
                  >
                    <SpeakerIcon muted={muted} />
                  </button>
                  {isExternal ? (
                    <a
                      href={active.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 w-10 rounded-[4px] bg-white text-black shadow-md flex items-center justify-center hover:bg-[#f3f3f3] transition-colors"
                      aria-label="Ouvrir la page complète"
                      title="Voir en grand / page complète"
                    >
                      <FullscreenIcon />
                    </a>
                  ) : (
                    <Link
                      href={active.href}
                      className="h-10 w-10 rounded-[4px] bg-white text-black shadow-md flex items-center justify-center hover:bg-[#f3f3f3] transition-colors"
                      aria-label="Ouvrir la page complète"
                      title="Voir en grand / page complète"
                    >
                      <FullscreenIcon />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function EmptyHero() {
  return (
    <section id="direct" className="min-h-[55vh] flex items-end border-b border-line bg-[#0A252B] pt-20 md:pt-24">
      <div className="mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12 py-16">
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
