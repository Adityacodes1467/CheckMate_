import "./FetchStates.css";

// Small building blocks for the loading / empty / error states of anything
// that waits for data (API requests, lazy-loaded pages).

export function LoadingState({ label = "Loading…" }) {
    return (
        // role="status" makes screen readers announce the text politely
        <p className="fetch-state" role="status">
            <span className="spinner" aria-hidden="true" />
            {label}
        </p>
    );
}

export function EmptyState({ title, children }) {
    return (
        <div className="fetch-state empty">
            <h3>{title}</h3>
            {children}
        </div>
    );
}

export function ErrorState({ message, onRetry }) {
    return (
        // role="alert" is announced immediately, because something went wrong
        <div className="fetch-state error" role="alert">
            <h3>Something went wrong</h3>
            <p>{message}</p>
            {onRetry && (
                <button type="button" className="btn btn-ghost" onClick={onRetry}>
                    Try again
                </button>
            )}
        </div>
    );
}
