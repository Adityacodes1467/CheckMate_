import { Suspense } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import PlayerSearchForm from "../../components/PlayerSearchForm";
import { LoadingState } from "../../components/FetchStates";
import "../Pages.css";
import "./Players.css";

// Nested layout for /players and /players/:username.
// The header and search form stay put while <Outlet /> switches between
// the leaderboard and a player's profile.
function PlayersLayout() {
    const navigate = useNavigate();

    return (
        <div className="page players-page">

            <header className="page-header">
                <span className="label">Live data from Lichess</span>
                <h1>Players</h1>
                <p>
                    See who is on top of the Lichess rating lists right now, or look up
                    any player to see their ratings and results.
                </p>
            </header>

            <PlayerSearchForm
                onSearch={(username) => navigate(`/players/${encodeURIComponent(username)}`)}
            />

            {/* Child pages are lazy-loaded too, so the layout needs its own Suspense */}
            <Suspense fallback={<LoadingState />}>
                <Outlet />
            </Suspense>

        </div>
    );
}

export default PlayersLayout;
