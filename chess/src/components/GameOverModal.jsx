import { useId } from "react";
import { useEscapeKey } from "../hooks/useEscapeKey";

function GameOverModal({ status, moveCount, onNewGame, onExport, onClose }) {
    const titleId = useId();
    useEscapeKey(onClose);

    return (
        <div className="modal-backdrop" onClick={onClose}>

            <div
                className="modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onClick={(e) => e.stopPropagation()}
            >

                <span className="modal-label">Result</span>

                <h2 id={titleId}>{status.title}</h2>

                <p>{status.text}</p>

                <p className="modal-subtext">Game lasted {moveCount} moves.</p>

                <div className="modal-actions">
                    <button className="modal-btn primary" onClick={onNewGame}>
                        New game
                    </button>

                    <button className="modal-btn" onClick={onExport}>
                        Save PGN
                    </button>

                    <button className="modal-btn" onClick={onClose}>
                        View board
                    </button>
                </div>

            </div>

        </div>
    );
}

export default GameOverModal;
