// Form validation rules. Each validator returns an error message,
// or "" when the value is valid.

const USERNAME_CHARS = /^[A-Za-z0-9_-]+$/;

// Lichess usernames: 2-30 characters, letters, numbers, "_" and "-"
export function validateUsername(value) {
    const name = value.trim();

    if (!name) {
        return "Enter a Lichess username.";
    }
    if (name.length < 2) {
        return "Usernames are at least 2 characters long.";
    }
    if (name.length > 30) {
        return "Usernames are at most 30 characters long.";
    }
    if (!USERNAME_CHARS.test(name)) {
        return "Use only letters, numbers, _ and -.";
    }
    return "";
}
