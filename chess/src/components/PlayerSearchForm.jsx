import { useId, useRef, useState } from "react";
import { validateUsername } from "../utils/validation";

// Controlled form to look up a Lichess player.
// Errors appear after the first submit and then update as you type.
function PlayerSearchForm({ onSearch }) {
    const [username, setUsername] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const inputRef = useRef(null);
    const errorId = useId();

    // Derived from the input, so it is always in sync with what's typed
    const error = submitted ? validateUsername(username) : "";

    function handleSubmit(event) {
        event.preventDefault();                       // stop the browser reloading the page
        setSubmitted(true);

        if (validateUsername(username)) {
            inputRef.current.focus();                 // put the cursor back in the field to fix it
            return;
        }

        onSearch(username.trim());
        setUsername("");
        setSubmitted(false);
    }

    return (
        // noValidate: we show our own messages instead of the browser's popups
        <form className="player-search" onSubmit={handleSubmit} noValidate role="search">
            <label htmlFor={`${errorId}-input`}>Find a Lichess player</label>

            <div className="player-search-row">
                <input
                    id={`${errorId}-input`}
                    ref={inputRef}
                    type="text"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="e.g. DrNykterstein"
                    autoComplete="off"
                    spellCheck="false"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                />

                <button type="submit" className="btn btn-primary">
                    Search
                </button>
            </div>

            {error && (
                <p id={errorId} className="field-error">
                    {error}
                </p>
            )}
        </form>
    );
}

export default PlayerSearchForm;
