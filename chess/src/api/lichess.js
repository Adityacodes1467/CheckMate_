// Client for the public Lichess REST API (https://lichess.org/api).
// These read-only endpoints need no API key, and Lichess allows requests
// straight from the browser (CORS), so no backend server is required.

const BASE_URL = "https://lichess.org/api";

// The speeds shown on the Players pages. Lichess calls these "perf types".
export const PERF_TYPES = [
    { id: "bullet", label: "Bullet" },
    { id: "blitz", label: "Blitz" },
    { id: "rapid", label: "Rapid" },
    { id: "classical", label: "Classical" },
];

// Every failed request becomes an ApiError. `status` lets the UI tell
// "player doesn't exist" (404) apart from "something went wrong".
export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

// fetch() only rejects on network failure; HTTP errors like 404 or 500
// still "succeed", so we check response.ok ourselves.
async function getJson(path, { signal, headers } = {}) {
    let response;

    try {
        response = await fetch(`${BASE_URL}${path}`, { signal, headers });
    } catch (error) {
        // Aborted on purpose (the user navigated away): let the caller ignore it
        if (error.name === "AbortError") {
            throw error;
        }
        throw new ApiError("Couldn't reach Lichess. Check your internet connection.", 0);
    }

    if (response.status === 404) {
        throw new ApiError("Not found.", 404);
    }
    if (response.status === 429) {
        throw new ApiError("Lichess is limiting requests right now. Wait a minute and try again.", 429);
    }
    if (!response.ok) {
        throw new ApiError(`Lichess returned an error (${response.status}).`, response.status);
    }

    return response.json();
}

// GET /api/player/top/{count}/{perfType}
// Returns [{ id, username, title, rating, progress }]
export async function fetchTopPlayers(perfType, count = 10, { signal } = {}) {
    const data = await getJson(`/player/top/${count}/${perfType}`, {
        signal,
        // Without this header Lichess returns an older response format
        headers: { Accept: "application/vnd.lichess.v3+json" },
    });

    // Keep only the fields the table needs
    return (data.users ?? []).map(({ id, username, title, perfs }) => ({
        id,
        username,
        title: title ?? null,
        rating: perfs?.[perfType]?.rating ?? null,
        progress: perfs?.[perfType]?.progress ?? 0,
    }));
}

// GET /api/user/{username}
// Returns a simplified profile (see toProfile below)
export async function fetchPlayer(username, { signal } = {}) {
    const data = await getJson(`/user/${encodeURIComponent(username)}`, { signal });

    // Closed accounts still exist but come back with almost no data
    if (data.disabled) {
        throw new ApiError("This Lichess account has been closed.", 410);
    }

    return toProfile(data);
}

// Turn the large Lichess user object into just what the profile page shows
export function toProfile(data) {
    const ratings = PERF_TYPES
        .map(({ id, label }) => ({
            id,
            label,
            rating: data.perfs?.[id]?.rating,
            games: data.perfs?.[id]?.games ?? 0,
            // Lichess marks a rating "provisional" until enough games are played
            provisional: Boolean(data.perfs?.[id]?.prov),
        }))
        .filter((perf) => perf.games > 0);

    const { all = 0, win = 0, loss = 0, draw = 0 } = data.count ?? {};

    return {
        id: data.id,
        username: data.username,
        title: data.title ?? null,
        url: data.url,
        bio: data.profile?.bio ?? "",
        createdAt: data.createdAt ?? null,
        seenAt: data.seenAt ?? null,
        ratings,
        games: { all, win, loss, draw },
    };
}
