"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Approval, DecisionPayload, Purchase, TripOption } from "@/lib/types";
import { detailFacts, money, safeUrl } from "@/lib/format";

interface Props {
  approval: Approval;
  busy: boolean;
  onDecide: (payload: DecisionPayload) => void;
}

function Markdown({ text }: { text: string }) {
  return (
    <ReactMarkdown
      components={{
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

function PurchaseCard({
  purchase,
  busy,
  onDecide,
}: {
  purchase: Purchase;
  busy: boolean;
  onDecide: (payload: DecisionPayload) => void;
}) {
  const option = (purchase.option || {}) as TripOption;
  const quote = purchase.quote || {};
  const details = (option.details || {}) as Record<string, unknown>;
  const approvalId = purchase.approval?.approval_id || "";
  const offerUrl = safeUrl(
    details.property_url || details.airline_url || details.search_url,
  );
  const facts = detailFacts(purchase.kind, details, quote);

  return (
    <article className="approval-card">
      <div className="approval-card-head">
        <span className="approval-kind">
          {purchase.kind === "flight" ? "✈️ Flight" : "🏨 Hotel"}
        </span>
        <span className="approval-price">
          {money(quote.total, quote.currency)}
        </span>
      </div>
      <h4>{option.title || "Selected option"}</h4>
      {option.subtitle ? <p className="approval-sub">{option.subtitle}</p> : null}

      {facts.length > 0 && (
        <ul className="approval-facts">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      )}

      {offerUrl && (
        <p>
          <a href={offerUrl} target="_blank" rel="noopener noreferrer">
            View the live offer ↗
          </a>
        </p>
      )}

      <table className="price-table">
        <thead>
          <tr>
            <th>Price breakdown</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {(quote.components || []).map((component, index) => (
            <tr key={`${component.label}-${index}`}>
              <td>{component.label}</td>
              <td className="amount">{money(component.amount, quote.currency)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>
              <strong>Total</strong>
            </td>
            <td className="amount">
              <strong>{money(quote.total, quote.currency)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>

      <p className="meta">
        Approval <code>{approvalId}</code>
        {quote.availability === false ? " · unavailable" : ""}
      </p>

      <div className="approval-actions">
        <button
          className="approve"
          disabled={busy || !approvalId}
          onClick={() => onDecide({ action: "approve", approval_id: approvalId })}
        >
          Approve this purchase
        </button>
        <button
          className="reject"
          disabled={busy || !approvalId}
          onClick={() => onDecide({ action: "reject", approval_id: approvalId })}
        >
          Reject
        </button>
      </div>
    </article>
  );
}

export default function ApprovalPanel({ approval, busy, onDecide }: Props) {
  const [showModify, setShowModify] = useState(false);
  const [modification, setModification] = useState("");
  const isCancellation = approval.type === "cancellation_approval";
  const cancelId = approval.approval?.approval_id || null;

  const plan = approval.plan || {};
  const trip = approval.trip || {};
  const purchases = approval.purchases || [];
  const options = trip.options || [];
  const selectedIds = new Set(
    purchases.map((purchase) => purchase.option?.option_id),
  );

  function sendModification() {
    const text = modification.trim();
    if (!text) return;
    onDecide({ action: "modify", modifications: text });
    setModification("");
    setShowModify(false);
  }

  return (
    <section className="card approval-section">
      <h2>🔒 Approval required</h2>

      {isCancellation ? (
        <div className="notice">
          <strong>Cancel this booking?</strong>
          <br />
          Booking <code>{approval.booking?.reference || ""}</code> —{" "}
          {approval.booking?.title || approval.booking?.kind || ""}
          <br />
          Paid: {money(approval.estimate?.amount_paid, approval.estimate?.currency)} ·
          Cancellation fee:{" "}
          {money(approval.estimate?.cancellation_fee, approval.estimate?.currency)} ·
          Refund due: {money(approval.estimate?.refund, approval.estimate?.currency)}
        </div>
      ) : (
        <>
          {approval.reapproval_required ? (
            <div className="notice warning">
              <strong>⚠️ Approval required again</strong>
              <br />
              {(approval.reasons || []).join(" · ")}
            </div>
          ) : null}

          <details className="trip-details" open>
            <summary>Review the full trip details before you approve</summary>
            <p className="trip-summary">
              {plan.travelers && plan.travelers.length > 0 ? (
                <>
                  <strong>Traveler(s): </strong>
                  {plan.travelers.map((t) => t.name).filter(Boolean).join(", ")} ·{" "}
                </>
              ) : null}
              {(plan.origin || plan.destination) && (
                <>
                  <strong>Route: </strong>
                  {plan.origin || "—"} ✈ {plan.destination || "—"} ·{" "}
                </>
              )}
              {(plan.start_date || plan.end_date) && (
                <>
                  <strong>Dates: </strong>
                  {plan.start_date || "—"} → {plan.end_date || "—"} ·{" "}
                </>
              )}
              {plan.budget ? (
                <>
                  <strong>Budget: </strong>
                  {money(plan.budget, plan.currency)} ·{" "}
                </>
              ) : null}
              <strong>Estimated total: </strong>
              {money(approval.total?.total, approval.total?.currency)}
            </p>

            <div className="trip-grid">
              {options.length > 0 && (
                <div>
                  <h4>All options considered</h4>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Option</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {options.map((option) => (
                        <tr key={option.option_id}>
                          <td>{option.kind === "flight" ? "Flight" : "Hotel"}</td>
                          <td>
                            <strong>{option.title || "—"}</strong>
                            {selectedIds.has(option.option_id) ? (
                              <span className="selected-tag">selected</span>
                            ) : null}
                          </td>
                          <td className="amount">
                            {money(option.quote?.total, option.quote?.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {trip.itinerary ? (
                <div>
                  <h4>🗓️ Day-by-day itinerary</h4>
                  <div className="markdown">
                    <Markdown text={trip.itinerary} />
                  </div>
                </div>
              ) : null}

              {trip.weather ? (
                <div>
                  <h4>🌤️ Weather</h4>
                  <div className="markdown">
                    <Markdown text={trip.weather} />
                  </div>
                </div>
              ) : null}
            </div>
          </details>

          <div className="approval-grid">
            {purchases.map((purchase, index) => (
              <PurchaseCard
                key={purchase.purchase_id || `${purchase.kind}-${index}`}
                purchase={purchase}
                busy={busy}
                onDecide={onDecide}
              />
            ))}
          </div>

          <p className="approval-total">
            Estimated trip total:{" "}
            <strong>{money(approval.total?.total, approval.total?.currency)}</strong>
          </p>
        </>
      )}

      <div className="approval-actions main-actions">
        <button
          className="approve"
          disabled={busy}
          onClick={() =>
            onDecide({
              action: "approve",
              approval_id: isCancellation ? cancelId : null,
            })
          }
        >
          {isCancellation ? "Approve cancellation" : "Approve all"}
        </button>
        <button
          className="reject"
          disabled={busy}
          onClick={() =>
            onDecide({
              action: "reject",
              approval_id: isCancellation ? cancelId : null,
            })
          }
        >
          {isCancellation ? "Keep my booking" : "Reject all"}
        </button>
        {!isCancellation && (
          <button className="modify" onClick={() => setShowModify((value) => !value)}>
            Request modification
          </button>
        )}
      </div>

      {showModify && !isCancellation && (
        <div className="modify-box">
          <textarea
            aria-label="Modification request"
            value={modification}
            onChange={(event) => setModification(event.target.value)}
            placeholder='e.g. "swap the hotel for a cheaper one" or "use the Flex fare"'
          />
          <button
            className="approve"
            disabled={busy || !modification.trim()}
            onClick={sendModification}
          >
            Send modification
          </button>
        </div>
      )}

      <p className="payment-note">
        🔒 Nothing has been purchased. Each approval is bound to this exact
        traveler, itinerary, provider, price, dates and fare/room conditions,
        and expires if any detail changes.
      </p>
    </section>
  );
}
