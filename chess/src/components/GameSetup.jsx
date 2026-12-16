// Choose who you're playing against, which colour you play, how strong the
// computer is and the time control.

import { TIME_CONTROLS } from "../utils/clock";

const CLOCKS = TIME_CONTROLS.map((control) => ({ value: control.id, label: control.label }));

const MODES = [
    { value: "computer", label: "vs Computer" },
    { value: "local", label: "2 Players" },
];

const COLORS = [
    { value: "w", label: "White" },
    { value: "b", label: "Black" },
];

const LEVELS = [
    { value: "easy", label: "Easy" },
    { value: "medium", label: "Medium" },
    { value: "hard", label: "Hard" },
];

function OptionGroup({ label, options, value, onChange }) {
    return (
        <div className="setup-row">
            <span className="setup-label">{label}</span>

            <div className="setup-options" role="radiogroup" aria-label={label}>
                {options.map((option) => (
                    <button
                        key={option.value}
                        role="radio"
                        aria-checked={value === option.value}
                        className={value === option.value ? "active" : ""}
                        onClick={() => onChange(option.value)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

function GameSetup({
    mode,
    playerColor,
    difficulty,
    timeControl,
    onModeChange,
    onColorChange,
    onDifficultyChange,
    onTimeControlChange,
}) {
    return (
        <div className="game-setup">

            <OptionGroup label="Opponent" options={MODES} value={mode} onChange={onModeChange} />

            {mode === "computer" && (
                <>
                    <OptionGroup label="You play" options={COLORS} value={playerColor} onChange={onColorChange} />
                    <OptionGroup label="Level" options={LEVELS} value={difficulty} onChange={onDifficultyChange} />
                </>
            )}

            <OptionGroup label="Clock" options={CLOCKS} value={timeControl} onChange={onTimeControlChange} />

        </div>
    );
}

export default GameSetup;
