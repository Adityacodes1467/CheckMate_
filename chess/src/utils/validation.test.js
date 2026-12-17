import { validateDisplayName, validateUsername } from "./validation";

describe("validateUsername", () => {
    test.each([
        ["", "Enter a Lichess username."],
        ["   ", "Enter a Lichess username."],
        ["a", "Usernames are at least 2 characters long."],
        ["x".repeat(31), "Usernames are at most 30 characters long."],
        ["bad name", "Use only letters, numbers, _ and -."],
        ["semi;colon", "Use only letters, numbers, _ and -."],
    ])("%p is rejected", (input, message) => {
        expect(validateUsername(input)).toBe(message);
    });

    test.each(["DrNykterstein", "magnus_99", "a-b", "  spaced  "])("%p is accepted", (input) => {
        expect(validateUsername(input)).toBe("");
    });
});

describe("validateDisplayName", () => {
    test.each([
        ["   ", "Please enter a display name."],
        ["a", "Display name must contain at least 2 characters."],
        ["x".repeat(31), "Display name must be 30 characters or fewer."],
    ])("%p is rejected", (input, message) => {
        expect(validateDisplayName(input)).toBe(message);
    });

    test("names with spaces are accepted", () => {
        expect(validateDisplayName("Asha Rao")).toBe("");
    });
});
