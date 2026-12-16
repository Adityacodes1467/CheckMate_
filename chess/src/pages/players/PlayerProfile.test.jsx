import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import PlayerProfile from "./PlayerProfile";
import { jsonResponse, renderWithProviders } from "../../test/testUtils";

function renderProfile(username) {
    return renderWithProviders(
        <Routes>
            <Route path="/players/:username" element={<PlayerProfile />} />
        </Routes>,
        { route: `/players/${username}` }
    );
}

const PLAYER = {
    id: "alice",
    username: "Alice",
    title: "IM",
    url: "https://lichess.org/@/Alice",
    createdAt: Date.UTC(2020, 0, 15),
    perfs: {
        blitz: { rating: 2450, games: 1200, prov: false },
        rapid: { rating: 2300, games: 0, prov: true },
    },
    count: { all: 1200, win: 600, loss: 400, draw: 200 },
};

beforeEach(() => {
    global.fetch = jest.fn();
});

test("loads the player named in the URL", async () => {
    fetch.mockResolvedValue(jsonResponse(PLAYER));
    renderProfile("Alice");

    expect(screen.getByRole("status")).toHaveTextContent("Loading Alice…");
    expect(await screen.findByRole("heading", { level: 2, name: /Alice/ })).toBeInTheDocument();
    expect(fetch.mock.calls[0][0]).toBe("https://lichess.org/api/user/Alice");

    expect(screen.getByText("Joined 15 Jan 2020")).toBeInTheDocument();
    expect(screen.getByText("Blitz")).toBeInTheDocument();
    expect(screen.queryByText("Rapid")).not.toBeInTheDocument();     // 0 games: hidden
    expect(screen.getByText("50%")).toBeInTheDocument();             // 600 of 1200 won
    expect(screen.getByRole("link", { name: /view on lichess/i })).toHaveAttribute("href", PLAYER.url);
});

test("shows an empty state for a player with no rated games", async () => {
    fetch.mockResolvedValue(jsonResponse({ ...PLAYER, perfs: {} }));
    renderProfile("Alice");
    expect(await screen.findByText("No rated games yet")).toBeInTheDocument();
});

test("a 404 means 'player not found', with no retry button", async () => {
    fetch.mockResolvedValue(jsonResponse({ error: "Not found" }, 404));
    renderProfile("nobody_here");

    expect(await screen.findByText("Player not found")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
});

test("a network failure shows an error with retry", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    renderProfile("Alice");

    expect(await screen.findByRole("alert")).toHaveTextContent(/internet connection/);
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
});

test("an invalid username in the URL is rejected without calling the API", () => {
    renderProfile("x");
    expect(screen.getByText("That isn't a valid username")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
});
