import { ApiError, fetchPlayer, fetchTopPlayers, toProfile } from "./lichess";
import { jsonResponse } from "../test/testUtils";

// fetch is replaced with a Jest mock so no real network requests are made
beforeEach(() => {
    global.fetch = jest.fn();
});

describe("fetchTopPlayers", () => {
    test("calls the leaderboard endpoint and simplifies the result", async () => {
        fetch.mockResolvedValue(jsonResponse({
            users: [
                { id: "alice", username: "Alice", title: "GM", perfs: { blitz: { rating: 3010, progress: 12 } } },
                { id: "bob", username: "Bob", perfs: { blitz: { rating: 2990, progress: -4 } } },
            ],
        }));

        const players = await fetchTopPlayers("blitz", 2);

        expect(fetch).toHaveBeenCalledWith(
            "https://lichess.org/api/player/top/2/blitz",
            expect.objectContaining({ headers: { Accept: "application/vnd.lichess.v3+json" } })
        );
        expect(players).toEqual([
            { id: "alice", username: "Alice", title: "GM", rating: 3010, progress: 12 },
            { id: "bob", username: "Bob", title: null, rating: 2990, progress: -4 },
        ]);
    });
});

describe("fetchPlayer", () => {
    test("encodes the username in the URL", async () => {
        fetch.mockResolvedValue(jsonResponse({ id: "a_b", username: "a_b", perfs: {}, count: {} }));
        await fetchPlayer("a_b");
        expect(fetch.mock.calls[0][0]).toBe("https://lichess.org/api/user/a_b");
    });

    test("turns a 404 into an ApiError with status 404", async () => {
        fetch.mockResolvedValue(jsonResponse({ error: "Not found" }, 404));
        await expect(fetchPlayer("ghost")).rejects.toMatchObject({ name: "ApiError", status: 404 });
    });

    test("explains rate limiting (429)", async () => {
        fetch.mockResolvedValue(jsonResponse({}, 429));
        await expect(fetchPlayer("busy")).rejects.toThrow(/limiting requests/);
    });

    test("turns a network failure into a friendly ApiError", async () => {
        fetch.mockRejectedValue(new TypeError("Failed to fetch"));
        const error = await fetchPlayer("offline").catch((e) => e);
        expect(error).toBeInstanceOf(ApiError);
        expect(error.message).toMatch(/internet connection/);
    });

    test("treats closed accounts as an error", async () => {
        fetch.mockResolvedValue(jsonResponse({ id: "gone", username: "gone", disabled: true }));
        await expect(fetchPlayer("gone")).rejects.toThrow(/closed/);
    });
});

test("toProfile keeps only speeds with games played", () => {
    const profile = toProfile({
        id: "p",
        username: "P",
        url: "https://lichess.org/@/P",
        perfs: {
            blitz: { rating: 2000, games: 50, prov: false },
            rapid: { rating: 1500, games: 0, prov: true },
        },
        count: { all: 50, win: 30, loss: 15, draw: 5 },
    });

    expect(profile.ratings).toEqual([
        { id: "blitz", label: "Blitz", rating: 2000, games: 50, provisional: false },
    ]);
    expect(profile.games).toEqual({ all: 50, win: 30, loss: 15, draw: 5 });
});
