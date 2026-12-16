// Chess clock helpers.
//
// A time control like "3+2" means 3 minutes each, plus 2 seconds added
// to your clock after every move you make (the "increment").

export const TIME_CONTROLS = [
    { id: "none", label: "Off" },
    { id: "1+0", label: "1+0", minutes: 1, increment: 0 },
    { id: "3+2", label: "3+2", minutes: 3, increment: 2 },
    { id: "5+0", label: "5+0", minutes: 5, increment: 0 },
    { id: "10+0", label: "10+0", minutes: 10, increment: 0 },
    { id: "15+10", label: "15+10", minutes: 15, increment: 10 },
];

export function getTimeControl(id) {
    return TIME_CONTROLS.find((control) => control.id === id) ?? TIME_CONTROLS[0];
}

// Starting clock times in milliseconds, or null when the clock is off
export function initialClock(timeControl) {
    if (!timeControl.minutes) {
        return null;
    }
    const ms = timeControl.minutes * 60 * 1000;
    return { w: ms, b: ms };
}

// 600000 -> "10:00", 9450 -> "9.4" (tenths shown in the last 10 seconds)
export function formatTime(ms) {
    const clamped = Math.max(0, ms);

    if (clamped < 10000) {
        return (Math.floor(clamped / 100) / 10).toFixed(1);
    }

    const totalSeconds = Math.ceil(clamped / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// If a player runs out of time but the opponent can't possibly checkmate
// (only a king, or king + one bishop/knight), the game is a draw instead of a loss.
export function canCheckmate(game, color) {
    const pieces = game
        .board()
        .flat()
        .filter((cell) => cell && cell.color === color && cell.type !== "k");

    if (pieces.length === 0) {
        return false;
    }
    if (pieces.length === 1 && (pieces[0].type === "b" || pieces[0].type === "n")) {
        return false;
    }
    return true;
}
