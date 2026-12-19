import type {
  BrowserStatus,
  DecisionPayload,
  TravelResponse,
} from "@/lib/types";

// Set NEXT_PUBLIC_API_BASE_URL to the FastAPI origin (for example the Render
// URL) when the frontend is hosted somewhere else. Left unset, every call goes
// to /api/* on this origin, which next.config.mjs proxies to the backend —
// that is the local development path.
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/+$/, "");

// A plan run makes several LLM + MCP calls and a cold Render instance has to
// boot first, so allow up to six minutes before giving up.
const REQUEST_TIMEOUT_MS = 6 * 60 * 1000;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(init.headers || {}) },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error(
        "The backend took too long to answer. The free Render instance may still be starting up — try again in a moment.",
      );
    }
    throw new Error(
      `Could not reach the backend${API_BASE ? ` at ${API_BASE}` : ""}. It may be waking up from sleep — try again in a moment.`,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let payload: (T & { success?: boolean; error?: string }) | null = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`The backend returned an unexpected response (HTTP ${response.status}).`);
  }

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.error || `Request failed (HTTP ${response.status}).`);
  }

  return payload as T;
}

export const api = {
  travel(message: string, threadId: string | null): Promise<TravelResponse> {
    return request<TravelResponse>("/api/travel", {
      method: "POST",
      body: JSON.stringify({ message, thread_id: threadId }),
    });
  },

  approve(threadId: string, payload: DecisionPayload): Promise<TravelResponse> {
    return request<TravelResponse>("/api/booking/approve", {
      method: "POST",
      body: JSON.stringify({
        thread_id: threadId,
        action: payload.action,
        approval_id: payload.approval_id ?? null,
        modifications: payload.modifications ?? null,
      }),
    });
  },

  cancel(threadId: string): Promise<TravelResponse> {
    return request<TravelResponse>("/api/booking/cancel", {
      method: "POST",
      body: JSON.stringify({ thread_id: threadId }),
    });
  },

  browserStatus(): Promise<BrowserStatus> {
    return request<BrowserStatus>("/api/browser/status", { method: "GET" });
  },
};
