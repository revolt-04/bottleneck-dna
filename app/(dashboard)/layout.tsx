import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import type { SearchableItem } from "@/components/layout/quick-search";
import { DEMO_AGENCY_DATASET } from "@/lib/data/demo-agency";
import { computeAgencyOverview } from "@/lib/engine/metrics";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, agency_name")
    .eq("id", user.id)
    .maybeSingle();

  const userDisplayName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null) ||
    user.email?.split("@")[0] ||
    "Agency User";

  const userEmail = user.email ?? "";
  const snapshot = computeAgencyOverview(DEMO_AGENCY_DATASET);

  const pulseItems = [
    {
      label: "Stalled tasks",
      value: `${snapshot.summary.blockedOrWaitingTasks}/${snapshot.summary.activeTasks}`,
    },
    {
      label: "Blocked hours",
      value: `${snapshot.summary.totalBlockedHours}h`,
    },
    {
      label: "Affected projects",
      value: `${snapshot.summary.affectedProjects}/${snapshot.summary.totalProjects}`,
    },
    {
      label: "Routine founder Q",
      value: `${snapshot.summary.founderRoutineApprovals}`,
    },
  ] as const;

  const searchItems: SearchableItem[] = [
    ...snapshot.bottlenecks.map((bottleneck) => ({
      id: bottleneck.id,
      title: `${bottleneck.ruleId}: ${bottleneck.ruleName}`,
      subtitle: `${bottleneck.impactedHours}h blocked across ${bottleneck.affectedProjectIds.length} projects`,
      category: "Bottleneck" as const,
      href: "/#bottlenecks",
    })),
    ...DEMO_AGENCY_DATASET.projects.map((project) => ({
      id: project.id,
      title: project.name,
      subtitle: `${project.client} · ${project.category}`,
      category: "Project" as const,
      href: "/#projects",
    })),
    ...DEMO_AGENCY_DATASET.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      subtitle: `${task.id} · ${task.status.replace("_", " ")} (${task.blockedHours}h blocked)`,
      category: "Task" as const,
      href: "/data",
    })),
  ];

  return (
    <AppShell
      agencyName={DEMO_AGENCY_DATASET.agencyName}
      agencyType={DEMO_AGENCY_DATASET.agencyType}
      reportingWindowLabel={DEMO_AGENCY_DATASET.reportingWindowLabel}
      dataLabel={DEMO_AGENCY_DATASET.dataLabel}
      bottleneckCount={snapshot.bottlenecks.length}
      pulseItems={pulseItems}
      searchItems={searchItems}
      userDisplayName={userDisplayName}
      userEmail={userEmail}
    >
      {children}
    </AppShell>
  );
}
