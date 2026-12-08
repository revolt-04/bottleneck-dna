export const ASSUMED_BLENDED_RATE_INR = 800;

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const indianDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

/**
 * Formats an INR amount using Indian digit grouping (e.g. ₹1,20,000).
 */
export function formatInr(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}

/**
 * Estimates financial exposure for blocked hours using an explicit blended hourly rate assumption.
 */
export function estimateExposureInr(
  hours: number,
  rateInr = ASSUMED_BLENDED_RATE_INR
): number {
  return Math.round(Math.max(0, hours) * rateInr);
}

/**
 * Formats an ISO date (YYYY-MM-DD or full ISO) as Indian DD MMM YYYY in IST (Asia/Kolkata).
 */
export function formatIndianDate(isoDate: string): string {
  const normalized = isoDate.includes("T") ? isoDate : `${isoDate}T09:00:00+05:30`;
  const parsed = Date.parse(normalized);
  if (Number.isNaN(parsed)) return isoDate;
  return indianDateFormatter.format(new Date(parsed));
}
