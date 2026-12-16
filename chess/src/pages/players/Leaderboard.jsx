import { useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchTopPlayers, PERF_TYPES } from "../../api/lichess";
import { useFetch } from "../../hooks/useFetch";
import { EmptyState, ErrorState, LoadingState } from "../../components/FetchStates";

const PLAYER_COUNT = 10;

// "+12" / "−8" / "0" for the rating change column
function formatProgress(progress) {
    if (progress > 0) {
        return `+${progress}`;
    }
    if (progress < 0) {
        return `−${Math.abs(progress)}`;
    }
    return "0";
}

// /players: the top 10 Lichess players for a speed.
// The chosen speed lives in the URL (?speed=rapid) so it can be bookmarked
// and the browser's Back button works.
function Leaderboard() {
    const [searchParams, setSearchParams] = useSearchParams();

    const requested = searchParams.get("speed");
    const speed = PERF_TYPES.find((perf) => perf.id === requested) ?? PERF_TYPES[1];

    // useCallback: a new request (and a new fetch) only when the speed changes
    const request = useCallback(
        (signal) => fetchTopPlayers(speed.id, PLAYER_COUNT, { signal }),
        [speed.id]
    );
    const { status, data: players, error, retry } = useFetch(request);

    return (
        <section aria-labelledby="leaderboard-heading">

            <h2 id="leaderboard-heading" className="players-heading">Top players</h2>

            <div className="speed-tabs" role="group" aria-label="Speed">
                {PERF_TYPES.map((perf) => (
                    <button
                        key={perf.id}
                        type="button"
                        aria-pressed={perf.id === speed.id}
                        onClick={() => setSearchParams({ speed: perf.id })}
                    >
                        {perf.label}
                    </button>
                ))}
            </div>

            {status === "loading" && <LoadingState label={`Loading top ${speed.label} players…`} />}

            {status === "error" && <ErrorState message={error.message} onRetry={retry} />}

            {status === "empty" && (
                <EmptyState title="No players yet">
                    <p>Lichess has no ranked {speed.label} players to show right now.</p>
                </EmptyState>
            )}

            {status === "success" && (
                <table className="leaderboard">
                    <caption>Top {players.length} {speed.label} players on Lichess</caption>
                    <thead>
                        <tr>
                            <th scope="col">#</th>
                            <th scope="col">Player</th>
                            <th scope="col" className="num">Rating</th>
                            <th scope="col" className="num">Change</th>
                        </tr>
                    </thead>
                    <tbody>
                        {players.map((player, index) => (
                            <tr key={player.id}>
                                <td className="rank">{index + 1}</td>
                                <td>
                                    {player.title && <abbr className="player-title">{player.title}</abbr>}
                                    <Link to={`/players/${player.username}`}>{player.username}</Link>
                                </td>
                                <td className="num">{player.rating}</td>
                                <td className={`num progress ${player.progress > 0 ? "up" : player.progress < 0 ? "down" : ""}`}>
                                    {formatProgress(player.progress)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

        </section>
    );
}

export default Leaderboard;
