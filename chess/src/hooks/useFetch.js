import { useCallback, useEffect, useState } from "react";

const isEmptyValue = (data) => data == null || (Array.isArray(data) && data.length === 0);

// Runs an async request and reports its state for the UI:
//   status: "loading" | "success" | "empty" | "error"
//
// `request(signal)` must return a promise. Wrap it in useCallback in the
// component: the request re-runs whenever its identity changes (e.g. a new
// username), and the old one is aborted so a slow, out-of-date response
// can never overwrite newer data.
export function useFetch(request, isEmpty = isEmptyValue) {
    // Bumping `attempt` re-runs the effect: that's how "Try again" works
    const [attempt, setAttempt] = useState(0);

    // The last finished request: { request, attempt, data, error }
    const [result, setResult] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        request(controller.signal).then(
            (data) => {
                if (!controller.signal.aborted) {
                    setResult({ request, attempt, data, error: null });
                }
            },
            (error) => {
                if (!controller.signal.aborted && error.name !== "AbortError") {
                    setResult({ request, attempt, data: null, error });
                }
            }
        );

        // Cleanup: runs when the request changes or the component unmounts
        return () => controller.abort();
    }, [request, attempt]);

    const retry = useCallback(() => setAttempt((count) => count + 1), []);

    // "loading" is derived instead of stored: if the last result belongs to
    // an older request (or there is none yet), the current one is still running.
    const isCurrent = result !== null && result.request === request && result.attempt === attempt;

    let status = "loading";
    if (isCurrent) {
        if (result.error) {
            status = "error";
        } else {
            status = isEmpty(result.data) ? "empty" : "success";
        }
    }

    return {
        status,
        data: isCurrent ? result.data : null,
        error: isCurrent ? result.error : null,
        retry,
    };
}
