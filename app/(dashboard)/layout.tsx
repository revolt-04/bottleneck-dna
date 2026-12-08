import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { WorkspaceProvider } from "@/components/workspace/workspace-provider";
import type { WorkspaceDataset } from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get("bottleneck_dna_demo")?.value === "1";

  let isAuthenticated = false;
  let userId: string | null = null;
  let userDisplayName = "Demo Guest";
  let userEmail = "Demo mode";
  let userAgencyName = "My Agency";
  let initialCustomWorkspace: WorkspaceDataset | null = null;

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        isAuthenticated = true;
        userId = user.id;
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, agency_name")
          .eq("id", user.id)
          .maybeSingle();

        userDisplayName =
          profile?.full_name ||
          (typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : null) ||
          user.email?.split("@")[0] ||
          "Agency User";
        userEmail = user.email ?? "";
        userAgencyName =
          profile?.agency_name ||
          (typeof user.user_metadata?.agency_name === "string"
            ? user.user_metadata.agency_name
            : null) ||
          "My Agency";

        const { data: savedWs } = await supabase
          .from("user_workspaces")
          .select("dataset")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (savedWs?.dataset && typeof savedWs.dataset === "object") {
          initialCustomWorkspace = savedWs.dataset as WorkspaceDataset;
        }
      }
    }
  } catch {
    // Gracefully fall back if Supabase is unavailable
  }

  // Defense-in-depth gate: must be either authenticated OR explicitly in Demo Mode
  if (!isAuthenticated && !isDemoSession) {
    redirect("/login");
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F4]" />}>
      <WorkspaceProvider
        isAuthenticated={isAuthenticated}
        userId={userId}
        userAgencyName={userAgencyName}
        initialCustomWorkspace={initialCustomWorkspace}
      >
        <AppShell
          isAuthenticated={isAuthenticated}
          userDisplayName={userDisplayName}
          userEmail={userEmail}
        >
          {children}
        </AppShell>
      </WorkspaceProvider>
    </Suspense>
  );
}
