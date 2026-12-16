// Game settings shared through React Context: opponent, colour, level,
// clock and sound. They live above the router (see main.jsx), so they
// survive moving between pages, and they are saved in localStorage so
// they also survive a page refresh.

import { createContext, useContext } from "react";
import { TIME_CONTROLS } from "../utils/clock";

export const STORAGE_KEY = "checkmate-settings";

// Older versions saved only the sound setting, under this key
const LEGACY_SOUND_KEY = "checkmate-sound";

export const DEFAULT_SETTINGS = {
    mode: "computer",          // "computer" | "local"
    playerColor: "w",          // your colour vs the computer
    difficulty: "medium",      // "easy" | "medium" | "hard"
    timeControlId: "10+0",     // an id from TIME_CONTROLS
    soundOn: true,
};

// Allowed values for each setting. Anything else in storage (an old
// version, or someone editing localStorage by hand) falls back to the default.
const ALLOWED = {
    mode: ["computer", "local"],
    playerColor: ["w", "b"],
    difficulty: ["easy", "medium", "hard"],
    timeControlId: TIME_CONTROLS.map((control) => control.id),
    soundOn: [true, false],
};

export function loadSettings(storage = localStorage) {
    const raw = storage.getItem(STORAGE_KEY);
    let saved = {};

    if (raw === null) {
        // Nothing saved yet: keep a "sound off" choice from the older version
        saved = { soundOn: storage.getItem(LEGACY_SOUND_KEY) !== "off" };
    } else {
        try {
            saved = JSON.parse(raw) ?? {};
        } catch {
            saved = {};                              // corrupted JSON: start fresh
        }
    }

    const settings = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
        if (ALLOWED[key].includes(saved[key])) {
            settings[key] = saved[key];
        }
    }
    return settings;
}

export function saveSettings(settings, storage = localStorage) {
    storage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export const GameSettingsContext = createContext(null);

// Read the settings from any component: const { settings, updateSetting } = useGameSettings();
export function useGameSettings() {
    const context = useContext(GameSettingsContext);
    if (!context) {
        throw new Error("useGameSettings must be used inside <GameSettingsProvider>.");
    }
    return context;
}
