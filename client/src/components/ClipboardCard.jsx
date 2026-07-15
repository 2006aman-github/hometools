import { useEffect, useState } from "react";
import { timeAgo } from "../utils/timeAgo";
import { linkifyParts } from "../utils/linkify";

/**
 * ClipboardCard
 * -------------
 * Renders a single shared clipboard entry: its text (with URLs turned
 * into clickable links), a relative timestamp, and Copy/Delete actions.
 *
 * `isRemoving` is driven by the parent list so the card can play its
 * exit animation *before* actually being unmounted from the DOM.
 */
export default function ClipboardCard({ item, isRemoving, onDelete }) {
  const [copied, setCopied] = useState(false);
  const [, forceTick] = useState(0);

  // Keep the relative timestamp ("2 min ago") fresh without needing a
  // global clock - each card just re-renders itself periodically.
  useEffect(() => {
    const interval = setInterval(() => forceTick((t) => t + 1), 30_000);
    return () => clearInterval(interval);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.text);
    } catch {
      // Fallback for browsers/contexts without the async Clipboard API
      // (e.g. some in-app browsers on the LAN).
      const textarea = document.createElement("textarea");
      textarea.value = item.text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const parts = linkifyParts(item.text);

  return (
    <li className={`card ${isRemoving ? "card--leaving" : "card--entering"}`}>
      <p className="card__text">
        {parts.map((part, i) =>
          part.type === "link" ? (
            <a
              key={i}
              href={part.href}
              target="_blank"
              rel="noopener noreferrer"
              className="card__link"
              onClick={(e) => e.stopPropagation()}
            >
              {part.value}
            </a>
          ) : (
            <span key={i}>{part.value}</span>
          )
        )}
      </p>

      <div className="card__footer">
        <time className="card__time" dateTime={new Date(item.createdAt).toISOString()}>
          {timeAgo(item.createdAt)}
        </time>

        <div className="card__actions">
          <button
            type="button"
            className={`icon-btn ${copied ? "icon-btn--success" : ""}`}
            onClick={handleCopy}
            aria-label="Copy to clipboard"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            <span className="icon-btn__label">{copied ? "Copied!" : "Copy"}</span>
          </button>

          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={onDelete}
            aria-label="Delete item"
          >
            <TrashIcon />
            <span className="icon-btn__label">Delete</span>
          </button>
        </div>
      </div>
    </li>
  );
}

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="9" width="12" height="12" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 12.5l5 5L20 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
