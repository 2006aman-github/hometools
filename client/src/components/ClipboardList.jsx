import { useEffect, useRef, useState } from "react";
import ClipboardCard from "./ClipboardCard";
import EmptyState from "./EmptyState";

// Must match the CSS exit-animation duration (`.card--leaving`) so an
// item visually finishes animating out before it's removed from the DOM.
const EXIT_DURATION_MS = 320;

/**
 * ClipboardList
 * -------------
 * Renders the stack of clipboard cards. `items` (from the socket) is the
 * real-time source of truth, but we keep a locally-derived `displayItems`
 * so that deletions can play an exit animation instead of vanishing
 * instantly the moment the server confirms the delete.
 */
export default function ClipboardList({ items, onDelete }) {
  const [displayItems, setDisplayItems] = useState(items);
  const [removingIds, setRemovingIds] = useState(() => new Set());
  const prevIdsRef = useRef(new Set(items.map((i) => i.id)));
  const timeoutsRef = useRef(new Map());

  useEffect(() => {
    const currentIds = new Set(items.map((i) => i.id));
    const prevIds = prevIdsRef.current;

    // Items present a moment ago but gone now need to animate out.
    const newlyRemoved = [...prevIds].filter((id) => !currentIds.has(id));

    if (newlyRemoved.length > 0) {
      setRemovingIds((prev) => new Set([...prev, ...newlyRemoved]));

      newlyRemoved.forEach((id) => {
        const timeoutId = setTimeout(() => {
          setDisplayItems((prev) => prev.filter((item) => item.id !== id));
          setRemovingIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          timeoutsRef.current.delete(id);
        }, EXIT_DURATION_MS);

        timeoutsRef.current.set(id, timeoutId);
      });
    }

    // Items that are brand new get prepended so they play their entrance
    // animation (new items always arrive newest-first from the server).
    setDisplayItems((prevDisplay) => {
      const displayedIds = new Set(prevDisplay.map((i) => i.id));
      const additions = items.filter((i) => !displayedIds.has(i.id));
      if (additions.length === 0) return prevDisplay;
      return [...additions, ...prevDisplay];
    });

    prevIdsRef.current = currentIds;
  }, [items]);

  // Clean up any pending timeouts if the list unmounts mid-animation.
  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => timeouts.forEach((t) => clearTimeout(t));
  }, []);

  if (displayItems.length === 0) {
    return <EmptyState />;
  }

  return (
    <ul className="clip-list">
      {displayItems.map((item) => (
        <ClipboardCard
          key={item.id}
          item={item}
          isRemoving={removingIds.has(item.id)}
          onDelete={() => onDelete(item.id)}
        />
      ))}
    </ul>
  );
}
