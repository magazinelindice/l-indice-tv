import Link from "next/link";
import Image from "next/image";
import { MAIN_SITE_URL } from "@/lib/site";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/#emissions", label: "Nos Émissions" },
  { href: "/#derniers", label: "Derniers Épisodes" },
];

export function TvHeader({ isLive }: { isLive: boolean }) {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[#113E47]/95 backdrop-blur supports-[backdrop-filter]:bg-[#113E47]/85">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6 min-w-0">
          <Link href="/" className="flex items-center shrink-0" aria-label="L'indice webtv - Accueil">
            <Image src="/Logo.png" alt="L'indice webtv" width={265} height={90} className="h-9 md:h-11 w-auto object-contain" priority />
          </Link>
          <nav aria-label="Navigation TV" className="hidden lg:flex items-center gap-5">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="font-ui text-[12px] font-semibold tracking-[0.08em] uppercase text-muted hover:text-ink transition-colors">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <form action="/" className="hidden md:flex items-center border-b border-line focus-within:border-[#2f8a9a] transition-colors">
            <label htmlFor="tv-search" className="sr-only">Rechercher une vidéo</label>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-muted shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" />
            </svg>
            <input id="tv-search" name="q" type="search" placeholder="Rechercher" className="bg-transparent px-2 py-1.5 text-sm text-ink placeholder:text-[#7fa7b0] outline-none w-32 lg:w-44 font-ui" />
          </form>
          {isLive ? (
            <Link
              href="/#direct"
              className="group inline-flex items-center gap-2 bg-[#E11D48]/15 border border-[#E11D48]/60 px-2.5 sm:px-3 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold tracking-[0.12em] uppercase text-[#E11D48] hover:bg-[#E11D48] hover:text-white transition-colors whitespace-nowrap"
            >
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E11D48] opacity-75 group-hover:bg-white" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E11D48] group-hover:bg-white" />
              </span>
              <span>Le Direct</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              title="Aucun direct en cours"
              className="inline-flex items-center gap-2 border border-[#1F5E6B]/60 bg-transparent px-2.5 sm:px-3 py-1.5 font-ui text-[10px] sm:text-[11px] font-bold tracking-[0.12em] uppercase text-[#A3C4CC]/45 cursor-not-allowed whitespace-nowrap"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#A3C4CC]/40" aria-hidden="true" />
              <span>Le Direct</span>
            </button>
          )}
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

function MobileMenu() {
  return (
    <details className="lg:hidden relative">
      <summary className="list-none cursor-pointer p-2 -mr-2 text-muted hover:text-ink" aria-label="Ouvrir le menu">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </summary>
      <div className="absolute right-0 top-full mt-2 w-64 border border-line bg-[#0C2D34] p-4 shadow-2xl">
        <nav aria-label="Navigation mobile" className="flex flex-col gap-3">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="font-ui text-[12px] font-semibold tracking-[0.08em] uppercase text-muted hover:text-ink">
              {item.label}
            </Link>
          ))}
          <a href={MAIN_SITE_URL} className="font-ui text-[12px] font-semibold tracking-[0.08em] uppercase text-muted hover:text-ink pt-2 border-t border-line">
            ← Le Journal L&rsquo;indice
          </a>
        </nav>
      </div>
    </details>
  );
}
