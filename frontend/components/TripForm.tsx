"use client";

import { useState } from "react";

const QUICK_PROMPTS = [
  {
    label: "Japan Trip",
    text: "Plan a complete 7 days Japan trip from Bangladesh including flights, hotels and sightseeing under 2 lakhs.",
  },
  {
    label: "Dubai Trip",
    text: "Plan a 5 days Dubai trip from Dhaka with flights, hotels and sightseeing.",
  },
  {
    label: "Thailand Trip",
    text: "Plan a 7 days Thailand trip from Bangladesh with budget hotels and sightseeing.",
  },
  {
    label: "Global Flights",
    text: "Give me all country flight info.",
  },
];

interface Props {
  onSend: (message: string) => void;
  loading: boolean;
}

export default function TripForm({ onSend, loading }: Props) {
  const [message, setMessage] = useState("");

  function submit() {
    const text = message.trim();
    if (text && !loading) onSend(text);
  }

  return (
    <section className="card planner-card">
      <div className="card-header">
        <div>
          <h2>Where do you want to go?</h2>
          <p>
            Example: Plan a complete 7 days Japan trip from Bangladesh under 2
            lakhs.
          </p>
        </div>
      </div>

      <div className="input-area">
        <textarea
          aria-label="Travel request"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (event.ctrlKey && event.key === "Enter") submit();
          }}
          placeholder="Plan a complete 7 days Japan trip including flights, hotels and sightseeing under 2 lakhs..."
        />
        <button onClick={submit} disabled={loading || !message.trim()}>
          {loading ? <span className="loader" aria-label="Loading" /> : "Generate Plan"}
        </button>
      </div>

      <div className="quick-prompts">
        {QUICK_PROMPTS.map((prompt) => (
          <button key={prompt.label} onClick={() => setMessage(prompt.text)}>
            {prompt.label}
          </button>
        ))}
      </div>
      <p className="hint">Tip: Ctrl + Enter to generate.</p>
    </section>
  );
}
