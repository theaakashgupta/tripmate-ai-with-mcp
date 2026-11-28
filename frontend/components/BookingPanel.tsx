"use client";

import ReactMarkdown from "react-markdown";
import type { BookingLink, TravelResponse } from "@/lib/types";
import { safeUrl } from "@/lib/format";

interface Props {
  data: TravelResponse;
  busy: boolean;
  onCancel: () => void;
}

function Links({ links }: { links: BookingLink[] | undefined }) {
  if (!links?.length) return <p className="muted">No links available.</p>;
  return (
    <div className="booking-links">
      {links.map((link, index) => {
        const href = safeUrl(link.url);
        return href ? (
          <a key={`${link.name}-${index}`} href={href} target="_blank" rel="noopener noreferrer">
            Book with {link.name} ↗
          </a>
        ) : null;
      })}
    </div>
  );
}

export default function BookingPanel({ data, busy, onCancel }: Props) {
  const records = data.booking_records || [];
  const receipt = data.receipt || "";
  const links = data.booking_links || {};
  const hasLinks = (links.flights?.length || 0) + (links.hotels?.length || 0) > 0;
  const hasRecords = records.some((record) => record.reference);
  const canCancel = records.some((record) => record.status === "confirmed");

  if (!hasLinks && !hasRecords && !receipt) return null;

  return (
    <>
      {hasRecords || receipt ? (
        <section className="card">
          <h2>Bookings &amp; Receipts</h2>
          <div className="records-list">
            {records
              .filter((record) => record.reference)
              .map((record, index) => (
                <div
                  key={record.record_id || `${record.reference}-${index}`}
                  className={`record-row status-${String(record.status || "").toLowerCase()}`}
                >
                  <span className="record-kind">{record.kind || "booking"}</span>
                  <code>{record.reference}</code>
                  <span className="record-title">{record.title || ""}</span>
                  <span className="record-status">{record.status || ""}</span>
                </div>
              ))}
          </div>

          {receipt ? (
            <div className="markdown receipt">
              <ReactMarkdown
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                }}
              >
                {receipt}
              </ReactMarkdown>
            </div>
          ) : null}

          {canCancel && (
            <button className="reject" disabled={busy} onClick={onCancel}>
              Request cancellation
            </button>
          )}
        </section>
      ) : null}

      {hasLinks ? (
        <section className="card">
          <h2>Booking &amp; Payment</h2>
          <div className="booking-grid">
            <div className="booking-card">
              <h3>
                ✈️ Flights{" "}
                <span className="route">
                  {links.origin && links.destination
                    ? `${links.origin} → ${links.destination}`
                    : links.destination || ""}
                </span>
              </h3>
              <Links links={links.flights} />
            </div>
            <div className="booking-card">
              <h3>
                🏨 Hotels <span className="route">{links.destination || ""}</span>
              </h3>
              <Links links={links.hotels} />
            </div>
          </div>
          <p className="payment-note">
            🔒 Payment is completed securely on the provider&apos;s checkout page.
            TripMate never collects or stores your card details.
          </p>
        </section>
      ) : null}
    </>
  );
}
