/**
 * Splits text into an array of parts, tagging any URL-like segments so
 * they can be rendered as clickable <a> tags. Plain segments are left
 * untouched. This is purely a *display* transform - the underlying
 * `text` value used for copying always stays the original raw string.
 */
const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;

export function linkifyParts(text) {
  const parts = [];
  let lastIndex = 0;
  let match;

  URL_REGEX.lastIndex = 0;
  while ((match = URL_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }

    let raw = match[0];
    // Trim common trailing punctuation that's usually not part of the URL.
    const trailingPunct = raw.match(/[.,!?;:)]+$/);
    let trimmed = raw;
    if (trailingPunct) {
      trimmed = raw.slice(0, raw.length - trailingPunct[0].length);
    }

    parts.push({
      type: "link",
      value: trimmed,
      href: trimmed.startsWith("http") ? trimmed : `https://${trimmed}`,
    });

    if (trailingPunct) {
      parts.push({ type: "text", value: trailingPunct[0] });
    }

    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    parts.push({ type: "text", value: text.slice(lastIndex) });
  }

  return parts;
}
