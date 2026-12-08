export type NavIconName =
  | "dashboard"
  | "database"
  | "formula"
  | "radar"
  | "sliders"
  | "checklist";

export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly description: string;
  readonly icon: NavIconName;
}

export interface RoadmapNavItem {
  readonly label: string;
  readonly phaseLabel: string;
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

export const UPCOMING_NAV_ITEMS: readonly RoadmapNavItem[] = [
  {
    label: "Bottleneck Explorer",
    phaseLabel: "Phase 2",
    icon: "radar",
  },
  {
    label: "What-If Simulator",
    phaseLabel: "Phase 3",
    icon: "sliders",
  },
  {
    label: "Recommendations",
    phaseLabel: "Phase 4",
    icon: "checklist",
  },
];
