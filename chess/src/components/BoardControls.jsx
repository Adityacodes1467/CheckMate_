function BoardControls({ onFlip, onUndo, onRestart, canUndo, onImport, onExport, soundOn, onToggleSound }) {
    return (
        <div className="board-controls">

            <button onClick={onFlip}>
                ⇅ Flip
            </button>

            <button onClick={onUndo} disabled={!canUndo}>
                ↶ Undo
            </button>

            <button className="danger" onClick={onRestart}>
                ⟲ Restart
            </button>

            <button onClick={onImport}>
                ⤓ Import
            </button>

            <button onClick={onExport}>
                ⤒ Export
            </button>

            <button onClick={onToggleSound} aria-pressed={soundOn}>
                {soundOn ? "♪ Sound" : "♪ Muted"}
            </button>

        </div>
    );
}

export default BoardControls;
