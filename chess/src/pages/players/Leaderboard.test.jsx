import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import Leaderboard from "./Leaderboard";
import { jsonResponse, renderWithProviders } from "../../test/testUtils";

const TOP_BLITZ = {
    users: [
        { id: "alice", username: "Alice", title: "GM", perfs: { blitz: { rating: 3010, progress: 12 } } },
        { id: "bob", username: "Bob", perfs: { blitz: { rating: 2990, progress: -4 } } },
    ],
};

function renderLeaderboard(route = "/players") {
    return renderWithProviders(
        <Routes>
            <Route path="/players" element={<Leaderboard />} />
        </Routes>,
        { route }
    );
}

beforeEach(() => {
    global.fetch = jest.fn();
});

test("shows a loading message, then the players", async () => {
    fetch.mockResolvedValue(jsonResponse(TOP_BLITZ));
    renderLeaderboard();

    expect(screen.getByRole("status")).toHaveTextContent("Loading top Blitz players…");

    const table = await screen.findByRole("table", { name: "Top 2 Blitz players on Lichess" });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);                    // header + 2 players
    expect(within(rows[1]).getByRole("link", { name: "Alice" })).toHaveAttribute("href", "/players/Alice");
    expect(rows[1]).toHaveTextContent("+12");
    expect(rows[2]).toHaveTextContent("−4");
});

test("shows an empty state when there are no players", async () => {
    fetch.mockResolvedValue(jsonResponse({ users: [] }));
    renderLeaderboard();
    expect(await screen.findByText("No players yet")).toBeInTheDocument();
});

test("shows an error with a working retry button", async () => {
    fetch
        .mockResolvedValueOnce(jsonResponse({}, 500))
        .mockResolvedValueOnce(jsonResponse(TOP_BLITZ));
    const user = userEvent.setup();
    renderLeaderboard();

    expect(await screen.findByRole("alert")).toHaveTextContent("Lichess returned an error (500).");

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2);
});

test("switching speed fetches that leaderboard", async () => {
    fetch.mockResolvedValue(jsonResponse({ users: [] }));
    const user = userEvent.setup();
    renderLeaderboard();
    await screen.findByText("No players yet");

    await user.click(screen.getByRole("button", { name: "Rapid" }));

    expect(screen.getByRole("button", { name: "Rapid" })).toHaveAttribute("aria-pressed", "true");
    expect(fetch).toHaveBeenLastCalledWith("https://lichess.org/api/player/top/10/rapid", expect.anything());
});

test("reads the speed from the URL", () => {
    fetch.mockResolvedValue(jsonResponse({ users: [] }));
    renderLeaderboard("/players?speed=bullet");
    expect(fetch.mock.calls[0][0]).toBe("https://lichess.org/api/player/top/10/bullet");
});
