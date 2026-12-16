import { Chess } from "chess.js";
import { evaluate, findBestMove } from "./engine";

describe("evaluate", () => {
    test("the starting position is balanced", () => {
        expect(evaluate(new Chess())).toBe(0);
    });

    test("scores from the side to move's point of view", () => {
        // White is a queen up: good for White, bad for Black
        const whiteToMove = new Chess("4k3/8/8/8/8/8/8/3QK3 w - - 0 1");
        const blackToMove = new Chess("4k3/8/8/8/8/8/8/3QK3 b - - 0 1");
        expect(evaluate(whiteToMove)).toBeGreaterThan(800);
        expect(evaluate(blackToMove)).toBeLessThan(-800);
    });
});

describe("findBestMove", () => {
    test("finds a back-rank checkmate in one", () => {
        const fen = "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1";
        expect(findBestMove(fen, "hard")).toEqual({ from: "a1", to: "a8", promotion: undefined });
    });

    test("even the easy level takes a free queen", () => {
        const fen = "4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1";
        expect(findBestMove(fen, "easy")).toMatchObject({ from: "d1", to: "d5" });
    });

    test("returns null when the game is already over", () => {
        // Position after fool's mate: White is checkmated
        const fen = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
        expect(findBestMove(fen, "medium")).toBeNull();
    });
});
