// PGN (Portable Game Notation) import and export.
// PGN is the standard text format for chess games, e.g.
//   [White "You"] [Black "Computer"] [Result "1-0"]
//   1. e4 e5 2. Nf3 Nc6 3. Bb5 ...

import { Chess } from "chess.js";
import { buildGame, START_FEN } from "./chessHelpers";

// Turn the current game into PGN text.
// `headers` is an object of extra tags, e.g. { White: "You", Result: "1-0" }.
export function exportPgn(history, startFen, headers) {
    const game = buildGame(history, startFen);

    const today = new Date();
    const date = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
    ].join(".");

    game.setHeader("Event", "CheckMate game");
    game.setHeader("Site", "CheckMate");
    game.setHeader("Date", date);

    // A game that didn't start from the normal position needs its FEN recorded
    if (startFen !== START_FEN) {
        game.setHeader("SetUp", "1");
        game.setHeader("FEN", startFen);
    }

    for (const [key, value] of Object.entries(headers)) {
        game.setHeader(key, value);
    }

    return game.pgn({ maxWidth: 80 });
}

// Read PGN text. Returns { history, startFen } or throws an Error with a
// friendly message if the text isn't a valid game.
export function parsePgn(text) {
    const trimmed = text.trim();

    if (!trimmed) {
        throw new Error("Paste a PGN or choose a .pgn file first.");
    }

    const game = new Chess();

    try {
        game.loadPgn(trimmed);
    } catch (error) {
        // chess.js gives short messages for illegal moves ("Invalid move in PGN: Ke9")
        // but long parser jargon for broken text, so only show the short ones.
        const detail = error.message.length <= 60 ? ` (${error.message})` : "";
        throw new Error(
            `Could not read this PGN. Check that it is a complete game with legal moves${detail}.`
        );
    }

    const history = game.history({ verbose: true });

    // The position before the first move (handles games with a [FEN] tag)
    const startFen = history.length > 0
        ? history[0].before
        : game.fen();

    return { history, startFen, headers: game.getHeaders() };
}
