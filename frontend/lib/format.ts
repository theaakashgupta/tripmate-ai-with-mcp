import type { Quote } from "@/lib/types";

export function money(amount?: number | string | null, currency?: string): string {
  const value = Number(amount || 0).toFixed(2);
  return currency ? `${value} ${currency}` : value;
}

/** Only absolute http(s) links are rendered, so an LLM cannot inject javascript:. */
export function safeUrl(value: unknown): string {
  const url = String(value ?? "").trim();
  return /^https?:\/\//i.test(url) ? url : "";
}

const DATE_LABELS: Record<string, string> = {
  depart: "Departure",
  departure: "Departure",
  return: "Return",
  return_time: "Arrival time",
  check_in: "Check-in",
  check_out: "Check-out",
};

const CONDITION_LABELS: Record<string, string> = {
  fare_brand: "Fare brand",
  baggage: "Baggage",
  board: "Board",
  cancellation_policy: "Cancellation",
  changes: "Changes",
  live_source: "Live source",
};

/** The facts a traveller needs before approving one purchase. */
export function detailFacts(
  kind: string,
  details: Record<string, unknown>,
  quote: Quote,
): string[] {
  const facts: string[] = [];
  const text = (value: unknown) => (value === undefined || value === null ? "" : String(value));

  for (const [key, value] of Object.entries(quote.dates || {})) {
    if (value) facts.push(`${DATE_LABELS[key] || key.replace(/_/g, " ")}: ${value}`);
  }

  if (kind === "flight") {
    if (details.airline) facts.push(`Airline: ${text(details.airline)}`);
    if (details.route) facts.push(`Route: ${text(details.route)}`);
    if (details.depart || details.departure || details.arrive || details.arrival) {
      const from = details.depart || details.departure || "—";
      const to = details.arrive || details.arrival || "—";
      facts.push(`Time: ${text(from)} → ${text(to)}`);
    }
    if (details.duration) facts.push(`Duration: ${text(details.duration)}`);
    if (details.stops) facts.push(`Stops: ${text(details.stops)}`);
  } else {
    if (details.area) facts.push(`Area: ${text(details.area)}`);
    if (details.review_score) facts.push(`Rating: ${text(details.review_score)}`);
    if (details.room_type) facts.push(`Room type: ${text(details.room_type)}`);
    if (details.board) facts.push(`Board: ${text(details.board)}`);
    if (details.free_cancellation !== undefined) {
      facts.push(`Free cancellation: ${details.free_cancellation ? "yes" : "no"}`);
    }
  }

  if (quote.room_type) facts.push(`Room type: ${quote.room_type}`);

  for (const [key, label] of Object.entries(CONDITION_LABELS)) {
    const value = (quote.conditions || {})[key];
    if (value) facts.push(`${label}: ${value}`);
  }

  if (quote.price_source) {
    facts.push(`Price source: ${String(quote.price_source).replace(/_/g, " ")}`);
  }

  return facts.filter((fact, index) => facts.indexOf(fact) === index);
}

/** One line telling the traveller what the current booking status means. */
export function statusHint(status: string, needsDecision?: boolean): string {
  if (needsDecision) {
    return "Waiting for your explicit approval — nothing has been purchased.";
  }
  switch (status) {
    case "BOOKED":
      return "Every approved purchase was confirmed by the provider.";
    case "AWAITING_PAYMENT":
      return "The browser filled in the traveller details and stopped at the payment form — nothing has been paid yet. Finish the payment on the provider's site.";
    case "BOOKING_FAILED":
      return "The provider did not confirm everything — unconfirmed items were not charged.";
    case "CANCELLED":
      return "Cancellation confirmed by the provider.";
    case "OPTIONS_READY":
      return 'Options ready. Say "book it" to prepare them for your approval.';
    default:
      return "";
  }
}
