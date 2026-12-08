export type BrandAuraVariant =
  | "flow"
  | "shift"
  | "radiance"
  | "balance"
  | "cycle"
  | "echo";

interface AuraPreset {
  readonly label: string;
  readonly tagline: string;
  readonly dots: readonly [string, string, string];
  readonly background: string;
}

export const BRAND_AURA_PRESETS: Record<BrandAuraVariant, AuraPreset> = {
  flow: {
    label: "FLOW",
    tagline: "Not a shape, but a movement.",
    dots: ["#1B4FD8", "#E85D3F", "#F4C95D"],
    background:
      "radial-gradient(62% 72% at 22% 30%, rgba(27, 79, 216, 0.78) 0%, rgba(77, 163, 255, 0.42) 38%, transparent 72%), radial-gradient(54% 58% at 72% 68%, rgba(232, 93, 63, 0.72) 0%, rgba(244, 201, 93, 0.58) 42%, transparent 74%)",
  },
  shift: {
    label: "SHIFT",
    tagline: "Small changes create new directions.",
    dots: ["#5B3CC4", "#E24943", "#F0A85B"],
    background:
      "radial-gradient(55% 65% at 68% 26%, rgba(91, 60, 196, 0.74) 0%, rgba(91, 60, 196, 0.25) 45%, transparent 72%), radial-gradient(58% 64% at 36% 68%, rgba(226, 73, 67, 0.74) 0%, rgba(240, 168, 91, 0.45) 46%, transparent 75%)",
  },
  radiance: {
    label: "RADIANCE",
    tagline: "Softness has its own strength.",
    dots: ["#0E5E6F", "#F2CF5E", "#192A30"],
    background:
      "radial-gradient(65% 75% at 72% 45%, rgba(14, 94, 111, 0.8) 0%, rgba(91, 163, 140, 0.4) 44%, transparent 74%), radial-gradient(56% 60% at 34% 72%, rgba(242, 207, 94, 0.68) 0%, rgba(242, 207, 94, 0.2) 50%, transparent 76%)",
  },
  balance: {
    label: "BALANCE",
    tagline: "Between chaos and calm.",
    dots: ["#DF4B26", "#F09B4B", "#1C1A18"],
    background:
      "radial-gradient(58% 64% at 30% 24%, rgba(223, 75, 38, 0.78) 0%, rgba(240, 155, 75, 0.42) 44%, transparent 72%), radial-gradient(54% 62% at 66% 72%, rgba(28, 26, 24, 0.78) 0%, rgba(223, 75, 38, 0.32) 48%, transparent 74%)",
  },
  cycle: {
    label: "CYCLE",
    tagline: "Endings are just new beginnings.",
    dots: ["#3D6CE0", "#2A8C7B", "#EFE07D"],
    background:
      "radial-gradient(55% 60% at 32% 32%, rgba(61, 108, 224, 0.7) 0%, transparent 70%), radial-gradient(52% 62% at 70% 52%, rgba(42, 140, 123, 0.72) 0%, transparent 72%), radial-gradient(48% 54% at 48% 72%, rgba(239, 224, 125, 0.75) 0%, transparent 72%)",
  },
  echo: {
    label: "ECHO",
    tagline: "Some presence never fades.",
    dots: ["#232220", "#F0C35A", "#D6CFC3"],
    background:
      "radial-gradient(52% 70% at 45% 32%, rgba(35, 34, 32, 0.74) 0%, rgba(35, 34, 32, 0.22) 46%, transparent 74%), radial-gradient(50% 60% at 76% 52%, rgba(240, 195, 90, 0.68) 0%, transparent 72%)",
  },
};

export function BrandPaletteDots({
  variant,
  className = "",
}: {
  variant: BrandAuraVariant;
  className?: string;
}) {
  const { dots } = BRAND_AURA_PRESETS[variant];
  return (
    <span
      className={`inline-flex items-center gap-1 ${className}`}
      aria-hidden="true"
    >
      {dots.map((color) => (
        <span
          key={color}
          className="h-2 w-2 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}

export function BrandAuraBackdrop({
  variant,
  opacity = 0.22,
  className = "",
}: {
  variant: BrandAuraVariant;
  opacity?: number;
  className?: string;
}) {
  const preset = BRAND_AURA_PRESETS[variant];
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="absolute -inset-6 blur-2xl"
        style={{
          backgroundImage: preset.background,
          opacity,
        }}
      />
      <div className="brand-grain absolute inset-0 opacity-60" />
    </div>
  );
}
