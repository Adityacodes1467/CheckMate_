import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Play from "./Play";
import { STORAGE_KEY } from "../context/gameSettings";
import { renderWithProviders } from "../test/testUtils";
// Jest maps this import to the fake worker in src/test/createAiWorkerStub.js
import { createdWorkers } from "../engine/createAiWorker";

// Start the page with saved settings (as if chosen on an earlier visit)
function renderPlay(settings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ soundOn: false, timeControlId: "none", ...settings }));
    return renderWithProviders(<Play />, { route: "/play" });
}

const square = (name) => screen.getByRole("button", { name: new RegExp(`^${name}\\b`) });

beforeEach(() => {
    createdWorkers.length = 0;
});

describe("two-player game", () => {
    test("click a piece, then a highlighted square, to move", async () => {
        const user = userEvent.setup();
        renderPlay({ mode: "local" });

        await user.click(square("e2"));
        expect(square("e2")).toHaveAttribute("aria-pressed", "true");
        expect(square("e4")).toHaveAccessibleName("e4, legal move");

        await user.click(square("e4"));

        expect(square("e4")).toHaveAccessibleName("e4, White pawn");
        expect(screen.getByText("e4")).toBeInTheDocument();          // written on the scoresheet
        expect(screen.getByRole("heading", { name: "Black to move" })).toBeInTheDocument();
    });

    test("squares can be used with the keyboard", async () => {
        const user = userEvent.setup();
        renderPlay({ mode: "local" });

        square("g1").focus();
        await user.keyboard("{Enter}");
        square("f3").focus();
        await user.keyboard(" ");

        expect(screen.getByText("Nf3")).toBeInTheDocument();
    });

    test("an illegal move is refused with a message", async () => {
        const user = userEvent.setup();
        renderPlay({ mode: "local" });

        await user.click(square("e2"));
        await user.click(square("e5"));

        expect(screen.getByText("That move is not legal.")).toBeInTheDocument();
        expect(square("e2")).toHaveAccessibleName("e2, White pawn");
    });

    test("undo takes the move back", async () => {
        const user = userEvent.setup();
        renderPlay({ mode: "local" });

        await user.click(square("d2"));
        await user.click(square("d4"));
        await user.click(screen.getByRole("button", { name: /undo/i }));

        expect(square("d2")).toHaveAccessibleName("d2, White pawn");
        expect(screen.queryByText("d4")).not.toBeInTheDocument();
    });
});

test("vs the computer, the AI worker is asked for a reply and its move is played", async () => {
    const user = userEvent.setup();
    renderPlay({ mode: "computer", playerColor: "w", difficulty: "hard" });

    await user.click(square("e2"));
    await user.click(square("e4"));

    // The game sent the position to the (fake) worker
    expect(createdWorkers).toHaveLength(1);
    const worker = createdWorkers[0];
    expect(worker.messages[0]).toMatchObject({ difficulty: "hard" });
    expect(worker.messages[0].fen).toContain(" b ");                  // Black to move

    // The board is locked while the computer thinks
    expect(screen.getByText("thinking")).toBeInTheDocument();

    // Pretend the worker answered 1...e5
    act(() => worker.onmessage({ data: { from: "e7", to: "e5" } }));

    expect(await screen.findByText("e5")).toBeInTheDocument();
    expect(worker.terminated).toBe(true);
});

test("playing Black flips the board so your pieces are at the bottom", () => {
    renderPlay({ mode: "computer", playerColor: "b" });
    const squares = screen.getAllByRole("button", { name: /^[a-h][1-8]\b/ });
    expect(squares[0]).toHaveAccessibleName(/^h1/);                 // top-left square is h1
});
