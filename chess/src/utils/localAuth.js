const USERS_KEY = "checkmate-users";
const SESSION_KEY = "checkmate-user";

function readUsers() {
    try {
        return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
    } catch {
        return {};
    }
}

async function hashPassword(password) {
    const bytes = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function registerUser(username, password) {
    const users = readUsers();
    const key = username.trim().toLowerCase();
    if (users[key]) throw new Error("An account with this email already exists.");
    users[key] = { username: username.trim(), passwordHash: await hashPassword(password) };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return signIn(username, password);
}

export async function signIn(username, password) {
    const key = username.trim().toLowerCase();
    const user = readUsers()[key];
    if (!user || user.passwordHash !== await hashPassword(password)) {
        throw new Error("Email or password is incorrect.");
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify({ username: user.username }));
    return { username: user.username };
}

export function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch {
        return null;
    }
}

export function clearCurrentUser() {
    localStorage.removeItem(SESSION_KEY);
}
