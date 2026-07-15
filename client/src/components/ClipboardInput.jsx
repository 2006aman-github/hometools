import { useEffect, useRef, useState } from "react";

const MAX_LENGTH = 5000;

/**
 * ClipboardInput
 * --------------
 * The multi-line composer at the top of the app. Handles its own local
 * draft text; only hands the final string up to the parent when the
 * person hits "Add" (or Ctrl/Cmd+Enter).
 */
export default function ClipboardInput({ onAdd }) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);

  // Auto-focus the input as soon as the app loads, so people can start
  // typing immediately - this is meant to feel instant.
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setText("");
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    const isSubmitCombo = (e.metaKey || e.ctrlKey) && e.key === "Enter";
    if (isSubmitCombo) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const remaining = MAX_LENGTH - text.length;
  const nearLimit = remaining <= 200;

  return (
    <div className="composer">
      <textarea
        ref={textareaRef}
        className="composer__textarea"
        placeholder="Type or paste anything to share it with every device on the network…"
        value={text}
        maxLength={MAX_LENGTH}
        rows={3}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label="New clipboard text"
      />
      <div className="composer__footer">
        <span className={`composer__count ${nearLimit ? "composer__count--warn" : ""}`}>
          {text.length} / {MAX_LENGTH}
        </span>
        <button
          type="button"
          className="btn btn--drop"
          onClick={handleSubmit}
          disabled={!text.trim()}
          aria-label="Add to shared clipboard"
        >
          <span className="btn__drop-icon" aria-hidden="true" />
          Add
          <kbd className="composer__hint">⌘⏎</kbd>
        </button>
      </div>
    </div>
  );
}
