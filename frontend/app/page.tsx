"use client";

import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { api } from "@/lib/api";
import { statusHint } from "@/lib/format";
import type { BrowserStatus, DecisionPayload, TravelResponse } from "@/lib/types";
import TripForm from "@/components/TripForm";
import ApprovalPanel from "@/components/ApprovalPanel";
import BookingPanel from "@/components/BookingPanel";

const THREAD_KEY = "travel_thread_id";

function clock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function Home() {
  const [threadId, setThreadId] = useState<string | null>(null);
  const [data, setData] = useState<TravelResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [browser, setBrowser] = useState<BrowserStatus | null>(null);
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState<"plan" | "decision" | "cancel" | null>(null);

  // A plan is one long request, so the only honest sign of life is how long it
  // has been running. The backend answers in a single response and does not
  // stream stage updates, so nothing here may claim a step finished.
  useEffect(() => {
    if (!running) {
      setElapsed(0);
      return;
    }
    const startedAt = Date.now();
    setElapsed(0);
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    setThreadId(localStorage.getItem(THREAD_KEY));
    api
      .browserStatus()
      .then(setBrowser)
      .catch(() => setBrowser(null));
  }, []);

  const applyResponse = useCallback((response: TravelResponse) => {
    setData(response);
    if (response.thread_id) {
      setThreadId(response.thread_id);
      localStorage.setItem(THREAD_KEY, response.thread_id);
    }
  }, []);

  async function handleTravel(message: string) {
    setLoading(true);
    setRunning("plan");
    setError("");
    try {
      const response = await api.travel(message, threadId);
      applyResponse(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setRunning(null);
    }
  }

  async function handleDecision(payload: DecisionPayload) {
    if (!threadId) return;
    setLoading(true);
    setRunning("decision");
    setError("");
    try {
      const response = await api.approve(threadId, payload);
      applyResponse(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setRunning(null);
    }
  }

  async function handleCancel() {
    if (!threadId) return;
    setLoading(true);
    setRunning("cancel");
    setError("");
    try {
      const response = await api.cancel(threadId);
      applyResponse(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setRunning(null);
    }
  }

  function resetThread() {
    localStorage.removeItem(THREAD_KEY);
    setThreadId(null);
    setData(null);
    setError("");
  }

  async function copyAnswer() {
    if (!data?.answer) return;
    try {
      await navigator.clipboard.writeText(data.answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setError("Could not copy result.");
    }
  }

  function downloadAnswer() {
    if (!data?.answer) return;
    const blob = new Blob([data.answer], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tripmate-travel-plan.md";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const status = data?.booking_status || "DRAFT";
  const hint = data ? statusHint(status, data.needs_decision) : "";

  return (
    <main className="page">
      <div className="page-bg" aria-hidden="true">
        <div className="gradient-circle circle-1" />
        <div className="gradient-circle circle-2" />
        <div className="gradient-circle circle-3" />
      </div>

      <div className="container">
        <header className="hero">
          <div className="badge">
            ✈️ TripMate AI — A Multi-Agent Travel Planner with LangGraph &amp; MCP
          </div>
          <h1>Plan Your Perfect Trip with AI</h1>
          <p>
            Search flights, discover hotels, and generate a complete travel
            itinerary using a multi-agent LangGraph system.
          </p>
          <div className="hero-meta">
            <span className="status-pill">
              <span className="status-dot" />
              {browser ? (browser.browser_enabled ? "Online · Live browser" : "Online") : "Connecting…"}
            </span>
            {threadId ? (
              <button className="link-button" onClick={resetThread}>
                Start a new trip
              </button>
            ) : null}
          </div>
        </header>

        <TripForm onSend={handleTravel} loading={loading} />

        {error ? <div className="error-box">{error}</div> : null}

        {loading ? (
          <section className="card waiting-card" aria-live="polite">
            <div className="waiting-head">
              <span className="waiting-dot" aria-hidden="true" />
              <strong>
                {running === "plan"
                  ? "Building your plan"
                  : running === "cancel"
                    ? "Requesting cancellation"
                    : "Recording your decision"}
                {" · "}
                {clock(elapsed)} elapsed
              </strong>
            </div>
            <p className="muted">
              {running === "plan"
                ? "A full plan usually takes one to two minutes. Flights, hotels, weather and the day-by-day itinerary are all worked out before the answer comes back, so the plan appears in one go when the run finishes."
                : "This is a single request to the backend, so it may take a few seconds to come back."}
            </p>
          </section>
        ) : null}

        {data ? (
          <div className="results">
            <section className="card result-card">
              <div className="result-header">
                <div>
                  <h2>Your AI Travel Plan</h2>
                  <p className="muted">Thread ID: {data.thread_id}</p>
                </div>
                <div className="result-actions">
                  <button onClick={copyAnswer}>{copied ? "Copied!" : "Copy"}</button>
                  <button onClick={downloadAnswer}>Download .md</button>
                </div>
              </div>

              <div className="status-bar">
                <span className={`status-badge status-${status.toLowerCase()}`}>
                  {data.status_label || status}
                </span>
                {hint ? <span className="status-hint">{hint}</span> : null}
              </div>

              {data.progress && data.progress.length > 0 ? (
                <div className="progress-box">
                  <h3>Stages from this run</h3>
                  <ul>
                    {data.progress.slice(-8).map((line, index) => (
                      <li key={`${line}-${index}`}>{line}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="progress-box">
                  <ul>
                    {(data.tasks || [])
                      .filter((task) => task.status === "pending")
                      .map((task, index) => (
                        <li key={`${task.label}-${index}`}>Pending: {task.label}</li>
                      ))}
                  </ul>
                </div>
              )}

              <div className="markdown answer">
                <ReactMarkdown
                  components={{
                    a: ({ href, children }) => (
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {children}
                      </a>
                    ),
                  }}
                >
                  {data.answer}
                </ReactMarkdown>
              </div>
            </section>

            {data.needs_decision && data.approval ? (
              <ApprovalPanel
                approval={data.approval}
                busy={loading}
                onDecide={handleDecision}
              />
            ) : null}

            <BookingPanel data={data} busy={loading} onCancel={handleCancel} />
          </div>
        ) : null}
      </div>

      <footer>
        Built with FastAPI, LangGraph, Groq, PostgreSQL, Tavily and AviationStack ·
        UI powered by Next.js
      </footer>
    </main>
  );
}
