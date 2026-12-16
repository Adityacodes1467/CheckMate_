import { useCallback, useEffect, useMemo, useState } from "react";
import { GameSettingsContext, loadSettings, saveSettings } from "./gameSettings";

// Holds the game settings and shares them with every component below it.
function GameSettingsProvider({ children }) {
    // Passing the function (not its result) means storage is read only once
    const [settings, setSettings] = useState(loadSettings);

    // Save after every change
    useEffect(() => {
        saveSettings(settings);
    }, [settings]);

    // e.g. updateSetting("difficulty", "hard")
    const updateSetting = useCallback((key, value) => {
        setSettings((previous) => ({ ...previous, [key]: value }));
    }, []);

    // Without useMemo a new object would be created every render, and every
    // component using the context would re-render even if nothing changed.
    const value = useMemo(() => ({ settings, updateSetting }), [settings, updateSetting]);

    return (
        <GameSettingsContext.Provider value={value}>
            {children}
        </GameSettingsContext.Provider>
    );
}

export default GameSettingsProvider;
