import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChessBoard from "../components/ChessBoard";
import GameInfo from "../components/GameInfo";
import MoveHistory from "../components/MoveHistory";
import CapturedPieces from "../components/CapturedPieces";
import BoardControls from "../components/BoardControls";
import PromotionModal from "../components/PromotionModal";
import GameOverModal from "../components/GameOverModal";
import PgnModal from "../components/PgnModal";
import PlayerBar from "../components/PlayerBar";
import GameSetup from "../components/GameSetup";
import {
    START_FEN,
    buildGame,
    fenTurn,
    toSquare,
    boardFromGame,
    findCheckedKing,
    getGameStatus,
    getCapturedPieces,
    getMaterialBalance,
} from "../utils/chessHelpers";
import { getTimeControl, initialClock, formatTime, canCheckmate } from "../utils/clock";
import { playSound, soundForMove } from "../utils/sounds";
import { exportPgn } from "../utils/pgn";
import { useGameSettings } from "../context/gameSettings";
import { createAiWorker } from "../engine/createAiWorker";
import "../App.css";

// Minimum time the computer "thinks", so its reply doesn't appear instantly
const MIN_THINK_MS = 400;

// Clocks turn red (and beep once) below these times
const LOW_TIME_MS = 20000;
const WARNING_TIME_MS = 10000;

const LEVEL_NAMES = { easy: "Easy", medium: "Medium", hard: "Hard" };

const COLOR_NAMES = { w: "White", b: "Black" };

function opposite(color) {
    return color === "w" ? "b" : "w";
}

// True if the piece on (x, y) belongs to the side to move
function isOwnPiece(game, x, y) {
    const piece = game.get(toSquare(x, y));
    return Boolean(piece) && piece.color === game.turn();
}

// Lets a square accept a dropped piece. Defined outside the component so
// the board gets the very same function on every render.
function allowDrop(e) {
    e.preventDefault();
}

function Play() {
    // ---------- SETTINGS ----------
    // Opponent, colour, level, clock and sound come from React Context
    // (context/gameSettings.js), so they are kept when you leave this page.
    const { settings, updateSetting } = useGameSettings();
    const { mode, playerColor, difficulty, timeControlId, soundOn } = settings;

    // ---------- STATE ----------
    const [history, setHistory] = useState([]);              // moves played (chess.js move objects)
    const [startFen, setStartFen] = useState(START_FEN);      // position the game started from
    const [selected, setSelected] = useState(null);          // { x, y } of the selected piece
    // Your own pieces start at the bottom, also when you play Black
    const [isFlipped, setIsFlipped] = useState(() => mode === "computer" && playerColor === "b");
    const [pendingPromotion, setPendingPromotion] = useState(null); // { from, to, color }
    const [showGameOver, setShowGameOver] = useState(true);
    const [message, setMessage] = useState("");
    const [pgnView, setPgnView] = useState(null);             // null | "import" | "export"

    // Chess clock. Each move in `history` stores both clocks right after it
    // was played (move.clock), so undo automatically restores the times.
    const [clockStartPly, setClockStartPly] = useState(0);    // clock runs once a move is made after this
    const [turnStartedAt, setTurnStartedAt] = useState(() => Date.now());
    const [now, setNow] = useState(() => Date.now());

    // ---------- DERIVED VALUES (computed from state, not stored) ----------
    const game = useMemo(() => buildGame(history, startFen), [history, startFen]);

    // The board is passed to the memoised ChessBoard, so it must keep the
    // same identity until the position actually changes (not on clock ticks)
    const board = useMemo(() => boardFromGame(game), [game]);
    const turnColor = game.turn();
    const turn = COLOR_NAMES[turnColor];
    const rulesStatus = getGameStatus(game);
    const checkSquare = findCheckedKing(game);
    const lastMove = history.length > 0 ? history[history.length - 1] : null;
    const { capturedWhite, capturedBlack } = getCapturedPieces(history);
    const materialBalance = getMaterialBalance(game);

    // ---------- CLOCK ----------
    const timeControl = getTimeControl(timeControlId);
    const startingClock = useMemo(() => initialClock(timeControl), [timeControl]); // null when off
    const savedClock = lastMove?.clock ?? startingClock;      // times after the last move
    const clockRunning = Boolean(savedClock)
        && history.length > clockStartPly
        && !rulesStatus.isOver;

    const elapsed = clockRunning ? Math.max(0, now - turnStartedAt) : 0;
    const clockTimes = savedClock && {
        ...savedClock,
        [turnColor]: savedClock[turnColor] - elapsed,
    };
    const flagged = clockRunning && clockTimes[turnColor] <= 0 ? turnColor : null;
    const clockTicking = clockRunning && !flagged;

    // ---------- GAME STATUS (rules + clock) ----------
    let status = rulesStatus;
    let winner = null;                                        // "w" | "b" | null

    if (flagged) {
        const opponent = opposite(flagged);
        const isDraw = !canCheckmate(game, opponent);
        winner = isDraw ? null : opponent;
        status = {
            isOver: true,
            title: isDraw ? "Draw" : "Time out",
            text: isDraw
                ? `${COLOR_NAMES[flagged]} ran out of time, but ${COLOR_NAMES[opponent]} can't checkmate.`
                : `${COLOR_NAMES[flagged]} ran out of time. ${COLOR_NAMES[opponent]} wins.`,
        };
    } else if (game.isCheckmate()) {
        winner = opposite(turnColor);
    }

    const isVsComputer = mode === "computer";
    const isComputerTurn = isVsComputer && !status.isOver && turnColor !== playerColor;

    // Whether the player may touch the board right now
    const canInteract = !status.isOver && !pendingPromotion && !isComputerTurn;

    // vs the computer, describe a win or loss from your point of view
    let displayStatus = status;
    if (isVsComputer && winner) {
        const youWon = winner === playerColor;
        const how = flagged ? "on time" : "by checkmate";
        displayStatus = {
            ...status,
            title: youWon ? "You won!" : "You lost",
            text: youWon
                ? `You beat the computer (${LEVEL_NAMES[difficulty]}) ${how}.`
                : `The computer (${LEVEL_NAMES[difficulty]}) beat you ${how}.`,
        };
    }

    // Tick the clock 10 times a second while it is running
    useEffect(() => {
        if (!clockTicking) {
            return;
        }
        const id = setInterval(() => setNow(Date.now()), 100);
        return () => clearInterval(id);
    }, [clockTicking]);

    // ---------- SOUNDS ----------
    // Play a sound whenever exactly one move is added (not on undo or import)
    const previousLength = useRef(history.length);
    useEffect(() => {
        const added = history.length - previousLength.current;
        previousLength.current = history.length;

        if (soundOn && added === 1) {
            playSound(soundForMove(history[history.length - 1]));
        }
    }, [history, soundOn]);

    // Game-over chime, only at the moment the game ends
    const isOver = status.isOver;
    const wasOver = useRef(isOver);
    useEffect(() => {
        if (isOver && !wasOver.current && soundOn) {
            playSound("gameEnd");
        }
        wasOver.current = isOver;
    }, [isOver, soundOn]);

    // Beep once when a player's clock drops under 10 seconds
    const warnedRef = useRef({ w: false, b: false });
    const lowTimeSide = clockTicking && clockTimes[turnColor] < WARNING_TIME_MS ? turnColor : null;
    useEffect(() => {
        if (lowTimeSide && !warnedRef.current[lowTimeSide]) {
            warnedRef.current[lowTimeSide] = true;
            if (soundOn) {
                playSound("lowTime");
            }
        }
    }, [lowTimeSide, soundOn]);

    // ---------- MAKING MOVES ----------
    // The move handlers below use useCallback so they stay the same function
    // between renders. The clock re-renders this page 10 times a second;
    // with stable handlers (and React.memo on ChessBoard/Square) the 64
    // squares skip those re-renders and only update when the game changes.

    // Add a move to the history, together with both clock times after it
    // (time used on this move, plus the increment)
    const commitMove = useCallback((move) => {
        let entry = move;

        if (savedClock) {
            const used = history.length > clockStartPly ? Date.now() - turnStartedAt : 0;
            const remaining = savedClock[move.color] - used;

            if (remaining <= 0) {
                setNow(Date.now());                           // flag fell first: show the time-out
                return;
            }

            entry = {
                ...move,
                clock: {
                    ...savedClock,
                    [move.color]: remaining + timeControl.increment * 1000,
                },
            };
        }

        setHistory((previous) => [...previous, entry]);
        setTurnStartedAt(Date.now());
        setSelected(null);
        setPendingPromotion(null);
        setShowGameOver(true);
        setMessage("");
    }, [savedClock, history.length, clockStartPly, turnStartedAt, timeControl.increment]);

    // The computer's reply arrives later, so it calls the latest commitMove
    // through a ref (re-running the search effect on every render would restart it)
    const commitMoveRef = useRef(commitMove);
    useEffect(() => {
        commitMoveRef.current = commitMove;
    });

    // With the clock on, the computer spends at most ~1/30 of its remaining time
    const computerTimeBudget = savedClock ? savedClock[turnColor] / 30 : Infinity;

    // ---------- COMPUTER OPPONENT ----------
    // When it's the computer's turn, search for a move in a Web Worker
    // (a background thread) so the page doesn't freeze while it thinks.
    // If anything changes mid-search (undo, restart, new settings) the
    // cleanup terminates the worker and its answer is thrown away.
    useEffect(() => {
        if (!isComputerTurn) {
            return;
        }

        const worker = createAiWorker();
        const startedAt = Date.now();
        let timer = null;

        worker.onmessage = (event) => {
            const result = event.data;
            worker.terminate();

            if (!result) {
                return;
            }

            const move = game
                .moves({ verbose: true })
                .find((m) => m.from === result.from && m.to === result.to
                    && m.promotion === result.promotion);

            if (!move) {
                return;
            }

            const wait = Math.max(0, MIN_THINK_MS - (Date.now() - startedAt));
            timer = setTimeout(() => commitMoveRef.current(move), wait);
        };

        worker.postMessage({ fen: game.fen(), difficulty, maxTimeMs: computerTimeBudget });

        return () => {
            worker.terminate();
            clearTimeout(timer);
        };
    }, [game, isComputerTurn, difficulty, computerTimeBudget]);

    // Squares the selected piece is legally allowed to move to
    const legalTargets = useMemo(() => new Set(
        selected
            ? game
                .moves({ square: toSquare(selected.x, selected.y), verbose: true })
                .map((move) => move.to)
            : []
    ), [game, selected]);

    // Ask the engine whether from -> to is legal, then play it
    const tryMove = useCallback((from, to) => {
        const candidates = game
            .moves({ square: from, verbose: true })
            .filter((move) => move.to === to);

        if (candidates.length === 0) {
            setMessage("That move is not legal.");
            setSelected(null);
            if (soundOn) {
                playSound("illegal");
            }
            return;
        }

        // A pawn reaching the last rank has 4 possible moves (q, r, b, n),
        // so we ask the player which piece they want.
        if (candidates.some((move) => move.promotion)) {
            setPendingPromotion({ from, to, color: turnColor });
            return;
        }

        commitMove(candidates[0]);
    }, [game, turnColor, soundOn, commitMove]);

    // ---------- CLICK TO SELECT / MOVE ----------
    const handleSquareClick = useCallback((x, y) => {
        if (!canInteract) {
            return;
        }

        // A piece is already selected
        if (selected) {
            // Clicking it again deselects it
            if (selected.x === x && selected.y === y) {
                setSelected(null);
                return;
            }

            // Clicking another of your own pieces switches the selection
            if (isOwnPiece(game, x, y)) {
                setSelected({ x, y });
                setMessage("");
                return;
            }

            tryMove(toSquare(selected.x, selected.y), toSquare(x, y));
            return;
        }

        // Nothing selected yet
        if (!game.get(toSquare(x, y))) {
            return;
        }

        if (!isOwnPiece(game, x, y)) {
            setMessage(`It is ${turn}'s turn!`);
            return;
        }

        setSelected({ x, y });
        setMessage("");
    }, [canInteract, selected, game, turn, tryMove]);

    // ---------- DRAG AND DROP ----------
    const handleDragStart = useCallback((e, x, y) => {
        if (!canInteract || !isOwnPiece(game, x, y)) {
            e.preventDefault();

            if (isComputerTurn) {
                setMessage("Wait - the computer is thinking.");
            } else if (!isOver) {
                setMessage(`It is ${turn}'s turn!`);
            }
            return;
        }

        setSelected({ x, y });
        setMessage("");

        // Remember where the drag started
        e.dataTransfer.setData("text/plain", `${x},${y}`);
    }, [canInteract, game, isComputerTurn, isOver, turn]);

    const handleDrop = useCallback((e, toX, toY) => {
        e.preventDefault();

        const data = e.dataTransfer.getData("text/plain");

        if (!data || !canInteract) {
            return;
        }

        const [fromX, fromY] = data.split(",").map(Number);

        if (fromX === toX && fromY === toY) {
            return;
        }

        tryMove(toSquare(fromX, fromY), toSquare(toX, toY));
    }, [canInteract, tryMove]);

    // ---------- PROMOTION ----------
    function handlePromotion(pieceType) {
        const { from, to } = pendingPromotion;

        const move = game
            .moves({ square: from, verbose: true })
            .find((m) => m.to === to && m.promotion === pieceType);

        commitMove(move);
    }

    function cancelPromotion() {
        setPendingPromotion(null);
        setSelected(null);
    }

    // ---------- CONTROLS ----------
    function resetInteraction() {
        setSelected(null);
        setPendingPromotion(null);
        setShowGameOver(true);
        setMessage("");
        setTurnStartedAt(Date.now());
        setNow(Date.now());
    }

    // Side to move after a list of moves
    function turnAfter(moves) {
        return moves.length > 0 ? opposite(moves[moves.length - 1].color) : fenTurn(startFen);
    }

    // vs the computer, undo goes back to your last move (taking back the
    // computer's reply too); in 2-player mode it undoes a single move.
    function undoMove() {
        let next = history.slice(0, -1);

        if (isVsComputer) {
            while (next.length > 0 && turnAfter(next) !== playerColor) {
                next = next.slice(0, -1);
            }
        }

        setHistory(next);
        // Undoing into an imported game: start the clock again on the next move
        setClockStartPly(Math.min(clockStartPly, next.length));
        warnedRef.current = { w: false, b: false };
        resetInteraction();
    }

    function restartGame() {
        setHistory([]);
        setStartFen(START_FEN);
        setClockStartPly(0);
        warnedRef.current = { w: false, b: false };
        resetInteraction();
    }

    function changeMode(newMode) {
        updateSetting("mode", newMode);
        setIsFlipped(newMode === "computer" && playerColor === "b");
        restartGame();
    }

    function changeColor(newColor) {
        updateSetting("playerColor", newColor);
        // Put your own pieces at the bottom of the board
        setIsFlipped(newColor === "b");
        restartGame();
    }

    function changeTimeControl(id) {
        updateSetting("timeControlId", id);
        restartGame();
    }

    function toggleSound() {
        const next = !soundOn;
        updateSetting("soundOn", next);
        if (next) {
            playSound("move");
        }
    }

    // ---------- PGN ----------
    function pgnResult() {
        if (winner) {
            return winner === "w" ? "1-0" : "0-1";
        }
        return status.isOver ? "1/2-1/2" : "*";
    }

    function currentPgn() {
        const headers = {
            White: isVsComputer && playerColor === "b" ? `CheckMate AI (${LEVEL_NAMES[difficulty]})` : isVsComputer ? "You" : "White",
            Black: isVsComputer && playerColor === "w" ? `CheckMate AI (${LEVEL_NAMES[difficulty]})` : isVsComputer ? "You" : "Black",
            Result: pgnResult(),
            TimeControl: timeControl.minutes
                ? `${timeControl.minutes * 60}+${timeControl.increment}`
                : "-",
        };
        if (flagged) {
            headers.Termination = "time forfeit";
        }
        return exportPgn(history, startFen, headers);
    }

    // Load an imported game; play continues from its final position
    function importGame({ history: moves, startFen: fen }) {
        setStartFen(fen);
        setHistory(moves);
        setClockStartPly(moves.length);
        warnedRef.current = { w: false, b: false };
        resetInteraction();
        setPgnView(null);
        setMessage(`Loaded a game with ${moves.length} moves.`);
    }

    // ---------- PLAYER BARS ----------
    // The player bar at the top of the board is the side facing away
    const topColor = isFlipped ? "w" : "b";
    const bottomColor = isFlipped ? "b" : "w";

    // Bar labels: "You" / "Computer · Medium" vs the computer, colour names otherwise
    function playerBarProps(color) {
        const name = COLOR_NAMES[color];
        const isActive = !status.isOver && turnColor === color;

        const clock = clockTimes && {
            text: formatTime(clockTimes[color]),
            running: clockTicking && turnColor === color,
            low: clockTimes[color] < LOW_TIME_MS,
            flagged: flagged === color,
        };

        if (!isVsComputer) {
            return { color: name, isActive, clock };
        }

        const isYou = color === playerColor;
        return {
            color: name,
            isActive,
            clock,
            name: isYou ? "You" : `Computer · ${LEVEL_NAMES[difficulty]}`,
            activeText: isYou ? "to move" : "thinking",
        };
    }

    // vs the computer you can only undo once you've made a move yourself
    const canUndo = isVsComputer
        ? history.some((move) => move.color === playerColor)
        : history.length > 0;

    return (
        <div className="play-page">

            <div className="board-column">

                <PlayerBar {...playerBarProps(topColor)} />

                <ChessBoard
                    board={board}
                    isFlipped={isFlipped}
                    selected={selected}
                    legalTargets={legalTargets}
                    lastMove={lastMove}
                    checkSquare={checkSquare}
                    onSquareClick={handleSquareClick}
                    onDragStart={handleDragStart}
                    onDragOver={allowDrop}
                    onDrop={handleDrop}
                />

                <PlayerBar {...playerBarProps(bottomColor)} />

            </div>

            <aside className="side-panel">

                <GameSetup
                    mode={mode}
                    playerColor={playerColor}
                    difficulty={difficulty}
                    timeControl={timeControlId}
                    onModeChange={changeMode}
                    onColorChange={changeColor}
                    onDifficultyChange={(level) => updateSetting("difficulty", level)}
                    onTimeControlChange={changeTimeControl}
                />

                <GameInfo
                    turn={turn}
                    moveCount={history.length}
                    status={displayStatus}
                />

                {message && <p className="game-message">{message}</p>}

                <BoardControls
                    onFlip={() => setIsFlipped((current) => !current)}
                    onUndo={undoMove}
                    onRestart={restartGame}
                    canUndo={canUndo}
                    onImport={() => setPgnView("import")}
                    onExport={() => setPgnView("export")}
                    soundOn={soundOn}
                    onToggleSound={toggleSound}
                />

                <MoveHistory moveHistory={history} startFen={startFen} />

                <CapturedPieces
                    capturedWhite={capturedWhite}
                    capturedBlack={capturedBlack}
                    materialBalance={materialBalance}
                />

            </aside>

            {pendingPromotion && (
                <PromotionModal
                    color={pendingPromotion.color}
                    onSelect={handlePromotion}
                    onCancel={cancelPromotion}
                />
            )}

            {status.isOver && showGameOver && !pgnView && (
                <GameOverModal
                    status={displayStatus}
                    moveCount={history.length}
                    onNewGame={restartGame}
                    onExport={() => setPgnView("export")}
                    onClose={() => setShowGameOver(false)}
                />
            )}

            {pgnView && (
                <PgnModal
                    view={pgnView}
                    pgn={pgnView === "export" ? currentPgn() : ""}
                    onImport={importGame}
                    onClose={() => setPgnView(null)}
                />
            )}

        </div>
    );
}

export default Play;
