// The label above/below the board showing which side sits there.
// `name` defaults to the colour (e.g. "White"); `activeText` replaces "to move".
// `clock` is { text, running, low, flagged } when the chess clock is on.
function PlayerBar({ color, name = color, isActive, activeText = "to move", clock }) {
    const clockClass = [
        "player-clock",
        clock?.running ? "running" : "",
        clock?.low ? "low" : "",
        clock?.flagged ? "flagged" : "",
    ].join(" ");

    return (
        <div className={`player-bar ${isActive ? "active" : ""}`}>

            <span className={`player-swatch ${color.toLowerCase()}`} />

            <span className="player-name">{name}</span>

            {isActive && <span className="player-turn">{activeText}</span>}

            {clock && (
                <span className={clockClass} aria-label={`${name} clock`}>
                    {clock.text}
                </span>
            )}

        </div>
    );
}

export default PlayerBar;
