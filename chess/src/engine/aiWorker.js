// Runs the AI search in a background thread so the page stays responsive
// while the computer is thinking.
//
// In:  { fen, difficulty, maxTimeMs }
// Out: { from, to, promotion } (or null if there is no legal move)

import { findBestMove } from "./engine";

self.onmessage = (event) => {
    const { fen, difficulty, maxTimeMs } = event.data;
    self.postMessage(findBestMove(fen, difficulty, maxTimeMs ?? Infinity));
};
