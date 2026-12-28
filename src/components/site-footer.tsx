import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { TvHeader } from "@/components/tv-header";
import { MAIN_SITE_URL } from "@/lib/site";
import { getTvSettings } from "@/lib/settings";

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

async function CopyrightYear() {
  const year = await getCurrentYear();
  return <>© {year} L&rsquo;indice. Tous droits réservés.</>;
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-[#0A252B]">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-display text-2xl font-semibold text-ink">L&rsquo;indice</p>
            <p className="mt-2 max-w-md font-ui text-sm text-muted leading-relaxed">
              La plateforme vidéo de L&rsquo;indice. Émissions, analyses, reportages et direct.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 font-ui text-[11px] font-semibold tracking-[0.1em] uppercase text-muted">
            <a href={MAIN_SITE_URL} className="hover:text-ink transition-colors">Le Journal</a>
            <a href={`${MAIN_SITE_URL}/contact`} className="hover:text-ink transition-colors">Contact</a>
            <a href={`${MAIN_SITE_URL}/mentions-legales`} className="hover:text-ink transition-colors">Mentions légales</a>
          </div>
        </div>
        <div className="mt-8 border-t border-line pt-5 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <p className="font-ui text-xs text-[#7fa7b0]">
            <Suspense fallback={<span>© L&rsquo;indice. Tous droits réservés.</span>}>
              <CopyrightYear />
            </Suspense>
          </p>
          <p className="font-ui text-xs text-[#7fa7b0]">L&rsquo;indice</p>
        </div>
      </div>
    </footer>
  );
}

async function LiveHeader() {
  const settings = await getTvSettings();
  const isLive = settings.tv_live_enabled === true && Boolean(settings.tv_live_url?.trim());
  return <TvHeader isLive={isLive} />;
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[100] focus:bg-[#990F3D] focus:px-4 focus:py-2 focus:text-sm focus:text-white">
        Aller au contenu principal
      </a>
      <Suspense fallback={<TvHeader isLive={false} />}>
        <LiveHeader />
      </Suspense>
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
