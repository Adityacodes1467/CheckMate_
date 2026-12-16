import { act, renderHook } from "@testing-library/react";
import GameSettingsProvider from "./GameSettingsProvider";
import { DEFAULT_SETTINGS, STORAGE_KEY, loadSettings, useGameSettings } from "./gameSettings";

describe("loadSettings", () => {
    test("uses the defaults when nothing is saved", () => {
        expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    });

    test("keeps valid saved values and ignores invalid ones", () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ difficulty: "hard", mode: "chaos", playerColor: "b" }));
        expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, difficulty: "hard", playerColor: "b" });
    });

    test("survives corrupted JSON", () => {
        localStorage.setItem(STORAGE_KEY, "{not json");
        expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    });

    test("keeps 'sound off' saved by the older version", () => {
        localStorage.setItem("checkmate-sound", "off");
        expect(loadSettings().soundOn).toBe(false);
    });
});

describe("GameSettingsProvider", () => {
    test("shares settings, updates them and saves them", () => {
        const { result } = renderHook(() => useGameSettings(), { wrapper: GameSettingsProvider });

        expect(result.current.settings.difficulty).toBe("medium");

        act(() => result.current.updateSetting("difficulty", "easy"));

        expect(result.current.settings.difficulty).toBe("easy");
        expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).difficulty).toBe("easy");
    });

    test("useGameSettings throws outside the provider", () => {
        jest.spyOn(console, "error").mockImplementation(() => {});
        expect(() => renderHook(() => useGameSettings())).toThrow(/GameSettingsProvider/);
        console.error.mockRestore();
    });
});
