import { memo } from "react";
import Piece from "./Piece";
import { toSquare } from "../utils/chessHelpers";

const COLOR_NAMES = { w: "White", b: "Black" };

// Text read out by screen readers, e.g. "e2, White pawn" or "e4, legal move"
function describeSquare(square, piece, isLegalTarget) {
    let label = square;

    if (piece) {
        const [name, color] = piece.split("-");
        label += `, ${COLOR_NAMES[color]} ${name}`;
    }
    if (isLegalTarget) {
        label += piece ? ", can capture" : ", legal move";
    }
    return label;
}

function Square({
    piece,
    x,
    y,
    isSelected,
    isLegalTarget,
    isLastMove,
    isInCheck,
    onClick,
    onDragStart,
    onDragOver,
    onDrop
}) {

    const isDark = (x + y) % 2 === 1;

    // Build the list of CSS classes for this square
    const classNames = [
        "square",
        isDark ? "dark" : "light",
        isSelected ? "selected" : "",
        isLastMove ? "last-move" : "",
        isInCheck ? "in-check" : "",
    ].join(" ");

    // Keyboard support: Tab to a square, then Enter or Space acts like a click
    function handleKeyDown(e) {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();                        // stop Space scrolling the page
            onClick(x, y);
        }
    }

    return (
        // A div with role="button" rather than a <button>, because Firefox
        // doesn't let you drag elements that are inside a real button.
        <div
            className={classNames}
            role="button"
            tabIndex={0}
            aria-label={describeSquare(toSquare(x, y), piece, isLegalTarget)}
            aria-pressed={isSelected}
            onClick={() => onClick(x, y)}
            onKeyDown={handleKeyDown}
            onDragOver={onDragOver}
            onDrop={(e) => onDrop(e, x, y)}
        >

            {piece && (
                <div
                    className="piece-wrapper"
                    draggable
                    onDragStart={(e) => onDragStart(e, x, y)}
                >
                    <Piece piece={piece} />
                </div>
            )}

            {/* Legal move marker: a diamond on empty squares, corner brackets on captures */}
            {isLegalTarget && (
                <span className={piece ? "move-hint capture-hint" : "move-hint"} />
            )}

        </div>
    );
}

// React.memo: a square only re-renders when one of its own props changes,
// e.g. selecting a piece re-renders the few affected squares, not all 64.
export default memo(Square);
