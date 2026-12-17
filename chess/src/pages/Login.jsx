import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { registerNewUser, signInUser } from "../store/authSlice";
import { validateDisplayName } from "../utils/validation";
import "./Login.css";

function Login() {
    const [isRegistering, setIsRegistering] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const status = useSelector((state) => state.auth.status);
    const { updateProfile } = usePlayer();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();
        const nameError = validateDisplayName(name);
        setError(nameError);
        if (nameError) return;

        try {
            if (isRegistering) await dispatch(registerNewUser({ email, password })).unwrap();
            else await dispatch(signInUser({ email, password })).unwrap();
            // The Dashboard reads the name from this shared profile
            updateProfile({ displayName: name, email });
            navigate("/");
        } catch (authError) {
            setError(typeof authError === "string" ? authError : "Could not sign in. Please try again.");
        }
    }

    return (
        <section className="auth-page">
            <div className="auth-card">
                <span className="label">Your CheckMate account</span>
                <h1>{isRegistering ? "Join the club." : "Welcome back."}</h1>
                <p className="auth-intro">{isRegistering ? "Create an account to keep your place at the board." : "Sign in and get back to your next game."}</p>

                <form className="auth-form" onSubmit={handleSubmit}>
                    <label htmlFor="auth-name">Name</label>
                    <input id="auth-name" type="text" autoComplete="name" maxLength={30} required value={name} onChange={(event) => setName(event.target.value)} />

                    <label htmlFor="auth-email">Email</label>
                    <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />

                    <label htmlFor="auth-password">Password</label>
                    <input id="auth-password" type="password" autoComplete={isRegistering ? "new-password" : "current-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
                    {isRegistering && <span className="auth-hint">Use at least 8 characters.</span>}

                    {error && <p className="auth-error" role="alert">{error}</p>}
                    <button className="btn btn-primary auth-submit" type="submit" disabled={status === "loading"}>
                        {status === "loading" ? "Please wait…" : isRegistering ? "Create account" : "Sign in"}
                    </button>
                </form>

                <p className="auth-switch">
                    {isRegistering ? "Already have an account?" : "New to CheckMate?"}{" "}
                    <button type="button" onClick={() => { setIsRegistering((value) => !value); setError(""); }}>
                        {isRegistering ? "Sign in" : "Create an account"}
                    </button>
                </p>
                <p className="auth-local-note">This demo saves your account on this device only. It does not sync between browsers or devices.</p>
                <Link className="auth-back" to="/">← Back to CheckMate</Link>
            </div>
        </section>
    );
}

export default Login;
