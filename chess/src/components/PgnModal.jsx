import { useId, useState } from "react";
import { parsePgn } from "../utils/pgn";
import { useEscapeKey } from "../hooks/useEscapeKey";

// Import a game from PGN text/file, or export the current game as PGN.
// `view` is "import" or "export".
function PgnModal({ view, pgn, onImport, onClose }) {
    const [text, setText] = useState("");
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);
    const titleId = useId();
    useEscapeKey(onClose);

    // ---------- EXPORT ----------
    async function copyPgn() {
        try {
            await navigator.clipboard.writeText(pgn);
            setCopied(true);
        } catch {
            setError("Couldn't copy automatically - select the text and copy it yourself.");
        }
    }

    function downloadPgn() {
        const blob = new Blob([pgn], { type: "application/x-chess-pgn" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `checkmate-${new Date().toISOString().slice(0, 10)}.pgn`;
        link.click();
        URL.revokeObjectURL(url);
    }

    // ---------- IMPORT ----------
    async function handleFile(event) {
        const file = event.target.files[0];
        if (!file) {
            return;
        }
        setText(await file.text());
        setError("");
    }

    function loadGame() {
        try {
            onImport(parsePgn(text));
        } catch (err) {
            setError(err.message);
        }
    }

    const isExport = view === "export";

    return (
        <div className="modal-backdrop" onClick={onClose}>

            <div
                className="modal modal-wide"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onClick={(e) => e.stopPropagation()}
            >

                <span className="modal-label">PGN</span>

                <h2 id={titleId}>{isExport ? "Export game" : "Import game"}</h2>

                <p>
                    {isExport
                        ? "Save this game, or paste it into any chess site or app to analyse it."
                        : "Paste a PGN or choose a .pgn file. You can keep playing from the final position."}
                </p>

                <textarea
                    className="pgn-text"
                    value={isExport ? pgn : text}
                    readOnly={isExport}
                    onChange={(e) => {
                        setText(e.target.value);
                        setError("");
                    }}
                    placeholder={'[Event "Casual game"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *'}
                    spellCheck="false"
                    aria-label="PGN text"
                />

                {!isExport && (
                    <label className="pgn-file">
                        <input type="file" accept=".pgn,.txt" onChange={handleFile} />
                        <span>Choose .pgn file</span>
                    </label>
                )}

                {error && <p className="pgn-error" role="alert">{error}</p>}

                <div className="modal-actions">
                    {isExport ? (
                        <>
                            <button className="modal-btn primary" onClick={copyPgn}>
                                {copied ? "Copied!" : "Copy"}
                            </button>
                            <button className="modal-btn" onClick={downloadPgn}>
                                Download .pgn
                            </button>
                        </>
                    ) : (
                        <button className="modal-btn primary" onClick={loadGame}>
                            Load game
                        </button>
                    )}

                    <button className="modal-btn" onClick={onClose}>
                        {isExport ? "Close" : "Cancel"}
                    </button>
                </div>

            </div>

        </div>
    );
}

export default PgnModal;
