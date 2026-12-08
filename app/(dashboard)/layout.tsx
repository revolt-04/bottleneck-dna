import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { WorkspaceProvider } from "@/components/workspace/workspace-provider";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  let isAuthenticated = false;
  let userDisplayName = "Demo Guest";
  let userEmail = "No sign-up required";

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        isAuthenticated = true;
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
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
      }
    }
  } catch {
    // Gracefully fall back to Demo guest mode when Supabase is unavailable
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F4]" />}>
      <WorkspaceProvider>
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
