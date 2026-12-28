"use server";

import { revalidatePath } from "next/cache";
import { getServerUser } from "@/lib/supabase/server";

export async function revalidateFrontend(): Promise<void> {
  const user = await getServerUser();
  if (!user) throw new Error("Non autorisé");
  revalidatePath("/", "layout");
}
