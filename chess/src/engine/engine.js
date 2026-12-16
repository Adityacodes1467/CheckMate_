// A small chess AI built on top of chess.js.
//
// How it works:
//   1. evaluate()  scores a position: material + piece-square tables
//                  (bonuses for good squares, e.g. knights in the centre).
//   2. negamax()   looks ahead N moves using minimax with alpha-beta pruning,
//                  assuming both sides always pick their best move.
//   3. quiesce()   keeps following captures at the end of the search so the
//                  AI doesn't stop looking in the middle of a trade.
//   4. findBestMove() runs the search deeper and deeper (iterative deepening)
//                  until it reaches the depth or time limit for the difficulty.

import { Chess } from "chess.js";

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

const MATE_SCORE = 100000;

// Piece-square tables from White's point of view.
// Row 0 is rank 8 (the far side), row 7 is rank 1 (White's back rank).
const PST = {
    p: [
        [0, 0, 0, 0, 0, 0, 0, 0],
        [50, 50, 50, 50, 50, 50, 50, 50],
        [10, 10, 20, 30, 30, 20, 10, 10],
        [5, 5, 10, 25, 25, 10, 5, 5],
        [0, 0, 0, 20, 20, 0, 0, 0],
        [5, -5, -10, 0, 0, -10, -5, 5],
        [5, 10, 10, -20, -20, 10, 10, 5],
        [0, 0, 0, 0, 0, 0, 0, 0],
    ],
    n: [
        [-50, -40, -30, -30, -30, -30, -40, -50],
        [-40, -20, 0, 0, 0, 0, -20, -40],
        [-30, 0, 10, 15, 15, 10, 0, -30],
        [-30, 5, 15, 20, 20, 15, 5, -30],
        [-30, 0, 15, 20, 20, 15, 0, -30],
        [-30, 5, 10, 15, 15, 10, 5, -30],
        [-40, -20, 0, 5, 5, 0, -20, -40],
        [-50, -40, -30, -30, -30, -30, -40, -50],
    ],
    b: [
        [-20, -10, -10, -10, -10, -10, -10, -20],
        [-10, 0, 0, 0, 0, 0, 0, -10],
        [-10, 0, 5, 10, 10, 5, 0, -10],
        [-10, 5, 5, 10, 10, 5, 5, -10],
        [-10, 0, 10, 10, 10, 10, 0, -10],
        [-10, 10, 10, 10, 10, 10, 10, -10],
        [-10, 5, 0, 0, 0, 0, 5, -10],
        [-20, -10, -10, -10, -10, -10, -10, -20],
    ],
    r: [
        [0, 0, 0, 0, 0, 0, 0, 0],
        [5, 10, 10, 10, 10, 10, 10, 5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [-5, 0, 0, 0, 0, 0, 0, -5],
        [0, 0, 0, 5, 5, 0, 0, 0],
    ],
    q: [
        [-20, -10, -10, -5, -5, -10, -10, -20],
        [-10, 0, 0, 0, 0, 0, 0, -10],
        [-10, 0, 5, 5, 5, 5, 0, -10],
        [-5, 0, 5, 5, 5, 5, 0, -5],
        [0, 0, 5, 5, 5, 5, 0, -5],
        [-10, 5, 5, 5, 5, 5, 0, -10],
        [-10, 0, 5, 0, 0, 0, 0, -10],
        [-20, -10, -10, -5, -5, -10, -10, -20],
    ],
    // King stays safe behind its pawns while there are pieces on the board...
    kMiddle: [
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-30, -40, -40, -50, -50, -40, -40, -30],
        [-20, -30, -30, -40, -40, -30, -30, -20],
        [-10, -20, -20, -20, -20, -20, -20, -10],
        [20, 20, 0, 0, 0, 0, 20, 20],
        [20, 30, 10, 0, 0, 10, 30, 20],
    ],
    // ...and walks to the centre in the endgame.
    kEnd: [
        [-50, -40, -30, -20, -20, -30, -40, -50],
        [-30, -20, -10, 0, 0, -10, -20, -30],
        [-30, -10, 20, 30, 30, 20, -10, -30],
        [-30, -10, 30, 40, 40, 30, -10, -30],
        [-30, -10, 30, 40, 40, 30, -10, -30],
        [-30, -10, 20, 30, 30, 20, -10, -30],
        [-30, -30, 0, 0, 0, 0, -30, -30],
        [-50, -30, -30, -30, -30, -30, -30, -50],
    ],
};

// Settings for each difficulty level.
//   maxDepth: how many half-moves to look ahead
//   timeMs:   stop deepening after this long
//   quiesce:  follow captures at the end of the search
//   noise:    random score added to each root move (makes weaker levels blunder)
export const DIFFICULTIES = {
    easy: { maxDepth: 1, timeMs: 300, quiesce: false, noise: 150 },
    medium: { maxDepth: 2, timeMs: 1500, quiesce: true, noise: 25 },
    hard: { maxDepth: 5, timeMs: 2500, quiesce: true, noise: 0 },
};

// Score the position in centipawns from the side-to-move's point of view.
export function evaluate(game) {
    const board = game.board();

    // Count non-pawn material to decide whether we're in the endgame
    let pieceMaterial = 0;
    for (const row of board) {
        for (const cell of row) {
            if (cell && cell.type !== "p" && cell.type !== "k") {
                pieceMaterial += PIECE_VALUES[cell.type];
            }
        }
    }
    const kingTable = pieceMaterial <= 1300 ? PST.kEnd : PST.kMiddle;

    let score = 0;

    for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
            const cell = board[y][x];
            if (!cell) {
                continue;
            }

            const table = cell.type === "k" ? kingTable : PST[cell.type];
            // Black's pieces read the table upside down
            const bonus = cell.color === "w" ? table[y][x] : table[7 - y][x];
            const value = PIECE_VALUES[cell.type] + bonus;

            score += cell.color === "w" ? value : -value;
        }
    }

    return game.turn() === "w" ? score : -score;
}

// Try the most promising moves first so alpha-beta can prune more:
// the previous best move, then captures (most valuable victim first), then promotions.
function orderMoves(moves, bestFirst) {
    const scored = moves.map((move) => {
        let order = 0;
        if (bestFirst && move.from === bestFirst.from && move.to === bestFirst.to
            && move.promotion === bestFirst.promotion) {
            order = 1000000;
        } else {
            if (move.captured) {
                order += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece];
            }
            if (move.promotion) {
                order += PIECE_VALUES[move.promotion];
            }
        }
        return { move, order };
    });

    scored.sort((a, b) => b.order - a.order);
    return scored.map((entry) => entry.move);
}

class SearchTimeout extends Error {}

function makeSearch(game, settings, deadline) {
    let nodes = 0;

    function checkTime() {
        nodes++;
        // Checking the clock every node is slow, so only do it now and then
        if ((nodes & 255) === 0 && Date.now() > deadline) {
            throw new SearchTimeout();
        }
    }

    function quiesce(alpha, beta, depth) {
        checkTime();

        const standPat = evaluate(game);
        if (standPat >= beta) {
            return beta;
        }
        if (standPat > alpha) {
            alpha = standPat;
        }
        if (depth <= 0) {
            return alpha;
        }

        const captures = game
            .moves({ verbose: true })
            .filter((move) => move.captured || move.promotion);

        for (const move of orderMoves(captures)) {
            game.move(move);
            const score = -quiesce(-beta, -alpha, depth - 1);
            game.undo();

            if (score >= beta) {
                return beta;
            }
            if (score > alpha) {
                alpha = score;
            }
        }

        return alpha;
    }

    function negamax(depth, alpha, beta, ply) {
        checkTime();

        const moves = game.moves({ verbose: true });

        if (moves.length === 0) {
            // Checkmate (prefer faster mates) or stalemate
            return game.inCheck() ? -MATE_SCORE + ply : 0;
        }

        if (game.isInsufficientMaterial()) {
            return 0;
        }

        if (depth <= 0) {
            return settings.quiesce ? quiesce(alpha, beta, 4) : evaluate(game);
        }

        for (const move of orderMoves(moves)) {
            game.move(move);
            const score = -negamax(depth - 1, -beta, -alpha, ply + 1);
            game.undo();

            if (score >= beta) {
                return beta;
            }
            if (score > alpha) {
                alpha = score;
            }
        }

        return alpha;
    }

    // Search every root move to the given depth and return the best one
    function searchRoot(depth, previousBest) {
        const moves = orderMoves(game.moves({ verbose: true }), previousBest);
        let bestMove = null;
        let bestScore = -Infinity;

        for (const move of moves) {
            game.move(move);
            // With noise we need the exact score of every move (a full window),
            // otherwise noise could be added to a cut-off bound and pick a bad move.
            const beta = settings.noise ? Infinity : -bestScore;
            let score = -negamax(depth - 1, -Infinity, beta, 1);
            game.undo();

            if (settings.noise) {
                score += (Math.random() * 2 - 1) * settings.noise;
            }

            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }

        return { move: bestMove, score: bestScore };
    }

    return { searchRoot };
}

// Pick a move for the side to move in `fen`.
// `maxTimeMs` (optional) caps thinking time, e.g. when the chess clock is low.
// Returns { from, to, promotion } or null if the game is over.
export function findBestMove(fen, difficulty = "medium", maxTimeMs = Infinity) {
    const settings = DIFFICULTIES[difficulty] ?? DIFFICULTIES.medium;
    const game = new Chess(fen);
    const legalMoves = game.moves({ verbose: true });

    if (legalMoves.length === 0) {
        return null;
    }

    const deadline = Date.now() + Math.min(settings.timeMs, maxTimeMs);
    const { searchRoot } = makeSearch(game, settings, deadline);

    // Fallback in case even depth 1 runs out of time
    let best = legalMoves[Math.floor(Math.random() * legalMoves.length)];

    for (let depth = 1; depth <= settings.maxDepth; depth++) {
        try {
            const result = searchRoot(depth, best);
            best = result.move;

            // Found a forced mate - no need to look further
            if (Math.abs(result.score) > MATE_SCORE - 100) {
                break;
            }
        } catch (error) {
            if (error instanceof SearchTimeout) {
                break;
            }
            throw error;
        }

        if (Date.now() > deadline) {
            break;
        }
    }

    return { from: best.from, to: best.to, promotion: best.promotion };
}
