export type NavIconName =
  | "dashboard"
  | "database"
  | "formula"
  | "radar"
  | "network"
  | "sliders"
  | "checklist"
  | "upload";

export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly description: string;
  readonly icon: NavIconName;
}

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Overview Dashboard",
    description: "Metrics, formulas & structural bottlenecks",
    icon: "dashboard",
  },
  {
    href: "/intelligence",
    label: "Bottleneck Intelligence",
    description: "5-category detection, evidence & recommendations",
    icon: "radar",
  },
  {
    href: "/dependency-map",
    label: "Dependency Map",
    description: "Interactive roles, approvals, tasks & projects graph",
    icon: "network",
  },
  {
    href: "/simulator",
    label: "What-If Simulator",
    description: "Test delegation, backups & reassignments live",
    icon: "sliders",
  },
  {
    href: "/actions",
    label: "Action Center",
    description: "Prioritized interventions & evidence tracking",
    icon: "checklist",
  },
  {
    href: "/setup",
    label: "Import / Connect Data",
    description: "Manual entry, CSV/JSON upload, or API sync",
    icon: "upload",
  },
  {
    href: "/data",
    label: "Demo Agency Data",
    description: "Inspect raw projects, tasks & approvals",
    icon: "database",
  },
  {
    href: "/methodology",
    label: "Rules & Formulas",
    description: "Deterministic math & blameless design",
    icon: "formula",
  },
];
