import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { usePlayer } from "../context/PlayerContext";
import { signOutUser } from "../store/authSlice";
import "./Navbar.css";

const links = [
    { to: "/", label: "Home" },
    { to: "/how-to-play", label: "Rules" },
    { to: "/players", label: "Players" },
    { to: "/about", label: "About" },
    { to: "/dashboard", label: "Dashboard" },
];

function Navbar() {
    // Controls the dropdown menu on small screens
    const [menuOpen, setMenuOpen] = useState(false);
    const user = useSelector((state) => state.auth.user);
    const { resetProfile } = usePlayer();
    const dispatch = useDispatch();

    const closeMenu = () => setMenuOpen(false);

    function handleSignOut() {
        dispatch(signOutUser());
        // Otherwise the Dashboard would keep showing the previous player's name
        resetProfile();
        closeMenu();
    }

    return (
        <header className="navbar">
            <div className="navbar-inner">

                <Link to="/" className="brand" onClick={closeMenu}>
                    <span className="brand-mark" aria-hidden="true">
                        <span /><span /><span /><span />
                    </span>
                    <span className="brand-name">
                        Check<em>Mate</em>
                    </span>
                </Link>

                <button
                    className="menu-toggle"
                    onClick={() => setMenuOpen((open) => !open)}
                    aria-label="Toggle menu"
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? "Close" : "Menu"}
                </button>

                <nav className={`nav-links ${menuOpen ? "open" : ""}`}>
                    {links.map((link) => (
                        // NavLink adds the "active" class to the current page's link
                        <NavLink
                            key={link.to}
                            to={link.to}
                            end={link.to === "/"}
                            className="nav-link"
                            onClick={closeMenu}
                        >
                            {link.label}
                        </NavLink>
                    ))}

                    <NavLink to="/play" className="nav-play" onClick={closeMenu}>
                        Play <span className="arrow">→</span>
                    </NavLink>
                    {user ? (
                        <button className="nav-auth" onClick={handleSignOut}>Sign out</button>
                    ) : (
                        <NavLink to="/login" className="nav-auth" onClick={closeMenu}>Sign in</NavLink>
                    )}
                </nav>

            </div>
        </header>
    );
}

export default Navbar;
