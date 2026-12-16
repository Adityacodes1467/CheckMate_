import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchPlayer } from "../../api/lichess";
import { useFetch } from "../../hooks/useFetch";
import { validateUsername } from "../../utils/validation";
import { EmptyState, ErrorState, LoadingState } from "../../components/FetchStates";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

function percent(part, total) {
    return total > 0 ? `${Math.round((part / total) * 100)}%` : "—";
}

function BackLink() {
    return (
        <Link to="/players" className="back-link">
            ← Top players
        </Link>
    );
}

// The profile itself, once the data has arrived
function ProfileDetails({ player }) {
    const { games } = player;

    return (
        <article className="profile">

            <header className="profile-head">
                <h2>
                    {player.title && <abbr className="player-title">{player.title}</abbr>}
                    {player.username}
                </h2>

                <p className="profile-meta">
                    {player.createdAt && <>Joined {dateFormat.format(player.createdAt)}</>}
                    {player.seenAt && <> · Last seen {dateFormat.format(player.seenAt)}</>}
                </p>

                {player.bio && <p className="profile-bio">{player.bio}</p>}

                <a href={player.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                    View on Lichess ↗
                </a>
            </header>

            <section aria-labelledby="ratings-heading">
                <h3 id="ratings-heading" className="players-heading">Ratings</h3>

                {player.ratings.length === 0 ? (
                    // The player exists but has no rated games: the "empty" state
                    <EmptyState title="No rated games yet">
                        <p>{player.username} hasn't played rated Bullet, Blitz, Rapid or Classical games.</p>
                    </EmptyState>
                ) : (
                    <dl className="rating-grid">
                        {player.ratings.map((perf) => (
                            <div className="rating-card" key={perf.id}>
                                <dt>{perf.label}</dt>
                                <dd>
                                    <strong>
                                        {perf.rating}
                                        {perf.provisional && <span title="Provisional rating">?</span>}
                                    </strong>
                                    <span>{perf.games.toLocaleString("en-US")} games</span>
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
            </section>

            <section aria-labelledby="record-heading">
                <h3 id="record-heading" className="players-heading">Record</h3>

                <dl className="record-grid">
                    <div><dt>Games</dt><dd>{games.all.toLocaleString("en-US")}</dd></div>
                    <div><dt>Wins</dt><dd>{games.win.toLocaleString("en-US")} <span>{percent(games.win, games.all)}</span></dd></div>
                    <div><dt>Losses</dt><dd>{games.loss.toLocaleString("en-US")} <span>{percent(games.loss, games.all)}</span></dd></div>
                    <div><dt>Draws</dt><dd>{games.draw.toLocaleString("en-US")} <span>{percent(games.draw, games.all)}</span></dd></div>
                </dl>
            </section>

        </article>
    );
}

// Fetches one player. Only rendered with a valid username.
function PlayerData({ username }) {
    const request = useCallback((signal) => fetchPlayer(username, { signal }), [username]);
    const { status, data: player, error, retry } = useFetch(request);

    if (status === "loading") {
        return <LoadingState label={`Loading ${username}…`} />;
    }

    // A 404 isn't a failure to retry: the player simply doesn't exist
    if (status === "error" && error.status === 404) {
        return (
            <EmptyState title="Player not found">
                <p>There is no Lichess player called “{username}”. Check the spelling and try again.</p>
            </EmptyState>
        );
    }

    if (status === "error") {
        return <ErrorState message={error.message} onRetry={retry} />;
    }

    return <ProfileDetails player={player} />;
}

// /players/:username. `username` comes from the URL (a dynamic route segment).
function PlayerProfile() {
    const { username } = useParams();

    // Someone may type any URL by hand, so validate it before calling the API
    const invalid = validateUsername(username);

    return (
        <section className="player-profile">
            <BackLink />

            {invalid ? (
                <EmptyState title="That isn't a valid username">
                    <p>{invalid}</p>
                </EmptyState>
            ) : (
                // key: start fresh (new request state) when the username changes
                <PlayerData key={username} username={username} />
            )}
        </section>
    );
}

export default PlayerProfile;
