import {
    START_FEN,
    buildGame,
    toSquare,
    boardFromGame,
    findCheckedKing,
    getGameStatus,
    getCapturedPieces,
    getMaterialBalance,
} from "./chessHelpers";

// Fool's mate: the fastest possible checkmate (Black wins in 2 moves)
const FOOLS_MATE = [
    { from: "f2", to: "f3" },
    { from: "e7", to: "e5" },
    { from: "g2", to: "g4" },
    { from: "d8", to: "h4" },
];

test("toSquare converts board matrix positions to square names", () => {
    expect(toSquare(0, 0)).toBe("a8");
    expect(toSquare(4, 6)).toBe("e2");
    expect(toSquare(7, 7)).toBe("h1");
});

describe("buildGame / boardFromGame", () => {
    test("an empty history gives the starting position", () => {
        const game = buildGame([]);
        expect(game.fen()).toBe(START_FEN);

        const board = boardFromGame(game);
        expect(board[0][4]).toBe("king-b");
        expect(board[7][3]).toBe("queen-w");
        expect(board[4][4]).toBeNull();
    });

    test("replays the move history", () => {
        const board = boardFromGame(buildGame([{ from: "e2", to: "e4" }]));
        expect(board[6][4]).toBeNull();              // e2 is now empty
        expect(board[4][4]).toBe("pawn-w");          // pawn is on e4
    });
});

describe("getGameStatus", () => {
    test("reports whose turn it is in a normal position", () => {
        expect(getGameStatus(buildGame([]))).toEqual({
            isOver: false,
            title: "White to move",
            text: "",
        });
    });

    test("detects checkmate and names the winner", () => {
        const status = getGameStatus(buildGame(FOOLS_MATE));
        expect(status.isOver).toBe(true);
        expect(status.title).toBe("Checkmate!");
        expect(status.text).toBe("Black wins by checkmate.");
    });

    test("detects stalemate as a draw", () => {
        // Black king on a8 has no legal moves but is not in check
        const game = buildGame([], "k7/2Q5/1K6/8/8/8/8/8 b - - 0 1");
        expect(getGameStatus(game)).toMatchObject({ isOver: true, title: "Stalemate" });
    });
});

test("findCheckedKing returns the square of the king in check", () => {
    expect(findCheckedKing(buildGame([]))).toBeNull();
    expect(findCheckedKing(buildGame(FOOLS_MATE))).toBe("e1");
});

test("captured pieces and material balance follow the history", () => {
    // 1. e4 d5 2. exd5 - White wins a pawn
    const history = buildGame([
        { from: "e2", to: "e4" },
        { from: "d7", to: "d5" },
        { from: "e4", to: "d5" },
    ]).history({ verbose: true });

    expect(getCapturedPieces(history)).toEqual({ capturedWhite: [], capturedBlack: ["pawn-b"] });
    expect(getMaterialBalance(buildGame(history))).toBe(1);
});
