import { useEffect, useRef } from "react";

// Calls `onEscape` when the Escape key is pressed (used to close modals).
export function useEscapeKey(onEscape) {
    // Keep the latest callback in a ref, so the key listener is added once
    // and not removed/re-added on every render (Play re-renders 10x a second
    // while the clock runs).
    const callbackRef = useRef(onEscape);
    useEffect(() => {
        callbackRef.current = onEscape;
    });

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Escape") {
                callbackRef.current();
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);
}
