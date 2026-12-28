import Link from "next/link";
import Image from "next/image";
import { MAIN_SITE_URL } from "@/lib/site";

const NAV = [
  { href: "/", label: "Accueil TV" },
  { href: "/#emissions", label: "Nos Émissions" },
  { href: "/#direct", label: "Le Direct" },
  { href: "/#derniers", label: "Derniers épisodes" },
];

export function TvHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[#113E47]/95 backdrop-blur supports-[backdrop-filter]:bg-[#113E47]/85">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6 min-w-0">
          <Link href="/" className="flex items-center gap-3 shrink-0" aria-label="L'indice TV - Accueil">
            <Image src="/Logo.png" alt="L'indice TV" width={140} height={46} className="h-8 w-auto" priority />
            <span className="hidden sm:inline font-ui text-[11px] font-bold tracking-[0.22em] text-muted uppercase mt-1">TV</span>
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
          <a href={MAIN_SITE_URL} className="hidden sm:inline-flex items-center gap-2 font-ui text-[11px] font-semibold tracking-[0.08em] uppercase text-muted hover:text-ink transition-colors whitespace-nowrap">
            <span aria-hidden="true">←</span>
            <span>Le Journal L&rsquo;indice</span>
          </a>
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
