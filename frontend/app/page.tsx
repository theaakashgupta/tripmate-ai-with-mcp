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

export default function Home() {
  const [threadId, setThreadId] = useState<string | null>(null);
  const [data, setData] = useState<TravelResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [browser, setBrowser] = useState<BrowserStatus | null>(null);
  const [copied, setCopied] = useState(false);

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
    setError("");
    try {
      const response = await api.travel(message, threadId);
      applyResponse(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDecision(payload: DecisionPayload) {
    if (!threadId) return;
    setLoading(true);
    setError("");
    try {
      const response = await api.approve(threadId, payload);
      applyResponse(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    if (!threadId) return;
    setLoading(true);
    setError("");
    try {
      const response = await api.cancel(threadId);
      applyResponse(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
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
                  <h3>Progress</h3>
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
