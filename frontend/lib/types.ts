// Shapes returned by the TripMate FastAPI backend.
// They mirror the payloads built in `backend.py` (approval_gate, _booking_payload).

export interface BookingLink {
  name: string;
  url: string;
}

export interface BookingLinks {
  origin?: string;
  destination?: string;
  flights?: BookingLink[];
  hotels?: BookingLink[];
}

export interface BookingRecord {
  record_id?: string;
  kind?: string;
  reference?: string;
  title?: string;
  status?: string;
  [key: string]: unknown;
}

export interface TaskItem {
  label: string;
  status: string;
  detail?: string;
}

export interface Traveler {
  name?: string;
  type?: string;
}

export interface TripPlan {
  origin?: string;
  destination?: string;
  start_date?: string;
  end_date?: string;
  travelers?: Traveler[];
  budget?: number | string | null;
  currency?: string;
  summary?: string;
}

export interface QuoteComponent {
  label: string;
  amount: number;
}

export interface Quote {
  total?: number;
  currency?: string;
  components?: QuoteComponent[];
  dates?: Record<string, string>;
  conditions?: Record<string, string>;
  room_type?: string;
  price_source?: string;
  availability?: boolean;
}

export interface TripOption {
  option_id: string;
  kind: "flight" | "hotel" | string;
  title?: string;
  subtitle?: string;
  quote?: Quote;
  details?: Record<string, unknown>;
}

export interface PurchaseApproval {
  approval_id?: string;
  [key: string]: unknown;
}

export interface Purchase {
  purchase_id?: string;
  kind: "flight" | "hotel" | string;
  option?: TripOption;
  quote?: Quote;
  approval?: PurchaseApproval;
}

export interface ApprovalEstimate {
  amount_paid?: number;
  cancellation_fee?: number;
  refund?: number;
  currency?: string;
}

export interface Approval {
  type?: "purchase_approval" | "cancellation_approval" | string;
  action?: string;
  reapproval_required?: boolean;
  reasons?: string[];
  help?: string;
  plan?: TripPlan;
  purchases?: Purchase[];
  trip?: {
    itinerary?: string;
    weather?: string;
    options?: TripOption[];
  };
  total?: { total?: number; currency?: string };
  summary_markdown?: string;
  booking?: BookingRecord;
  estimate?: ApprovalEstimate;
  approval?: PurchaseApproval;
}

export interface TravelResponse {
  success?: boolean;
  thread_id?: string;
  answer?: string;
  flight_results?: string;
  hotel_results?: string;
  itinerary?: string;
  llm_calls?: number;
  booking_links?: BookingLinks;
  booking_status?: string;
  status_label?: string;
  needs_decision?: boolean;
  approval?: Approval | null;
  progress?: string[];
  tasks?: TaskItem[];
  receipt?: string;
  booking_records?: BookingRecord[];
  total?: { total?: number; currency?: string };
}

export interface DecisionPayload {
  action: "approve" | "reject" | "modify";
  approval_id?: string | null;
  modifications?: string;
}

export interface BrowserStatus {
  success?: boolean;
  provider_mode?: string;
  browser_enabled?: boolean;
  adapters?: string[];
  headless?: boolean;
  playwright_installed?: boolean;
}
