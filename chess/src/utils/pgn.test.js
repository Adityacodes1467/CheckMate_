import { buildGame, START_FEN } from "./chessHelpers";
import { exportPgn, parsePgn } from "./pgn";

describe("parsePgn (input validation)", () => {
    test("rejects empty input with a helpful message", () => {
        expect(() => parsePgn("   ")).toThrow("Paste a PGN or choose a .pgn file first.");
    });

    test("rejects text containing an illegal move", () => {
        expect(() => parsePgn("1. e4 e5 2. Ke9 *")).toThrow(/Could not read this PGN/);
    });

    test("reads the moves of a valid game", () => {
        const { history, startFen } = parsePgn("1. e4 e5 2. Nf3 Nc6 *");
        expect(history.map((move) => move.san)).toEqual(["e4", "e5", "Nf3", "Nc6"]);
        expect(startFen).toBe(START_FEN);
    });
});

test("an exported game can be imported again unchanged", () => {
    const history = buildGame([
        { from: "e2", to: "e4" },
        { from: "c7", to: "c5" },
    ]).history({ verbose: true });

    const pgn = exportPgn(history, START_FEN, { White: "You", Black: "Computer", Result: "*" });
    expect(pgn).toContain('[White "You"]');
    expect(pgn).toContain("1. e4 c5");

    const imported = parsePgn(pgn);
    expect(imported.history.map((move) => move.san)).toEqual(["e4", "c5"]);
});
