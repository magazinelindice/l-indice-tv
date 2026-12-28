import { Suspense } from "react";
import { getCurrentAdminProfile } from "@/lib/supabase/server";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const instant = false;

export default async function AdminPage() {
  const session = await getCurrentAdminProfile();
  const role = session?.profile?.role ?? "author";
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A252B]" />}>
      <AdminDashboard role={role} />
    </Suspense>
  );
}
