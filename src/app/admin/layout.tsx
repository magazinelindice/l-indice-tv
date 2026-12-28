import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentAdminProfile } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminSectionLayout({ children }: { children: React.ReactNode }) {
  const headerStore = await headers();
  if (headerStore.get("x-admin-route") === "login") {
    return <>{children}</>;
  }

  const session = await getCurrentAdminProfile();
  if (!session?.user) redirect("/admin/login");
  if (!session.profile || !session.profile.is_active) {
    return (
      <div className="min-h-screen bg-[#0A252B] text-[#F8FAFC] flex items-center justify-center px-6">
        <div className="max-w-lg border border-[#1F5E6B] bg-[#0C2D34] p-8">
          <p className="meta-label text-[#E11D48]">Accès refusé</p>
          <h1 className="mt-3 font-display text-3xl font-semibold">Ce compte n&rsquo;a pas accès à l&rsquo;espace TV</h1>
          <p className="mt-4 font-ui text-sm text-[#A3C4CC] leading-relaxed">
            Votre compte est connecté mais n&rsquo;est pas autorisé dans <code className="text-[#F8FAFC]">admin_users</code> ou a été suspendu. Contactez un super administrateur.
          </p>
          <a href="/admin/login" className="btn-primary mt-6">Retour à la connexion</a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
