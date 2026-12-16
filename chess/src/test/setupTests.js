// Runs before each test file (see jest.config.cjs).
import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "node:util";

// React Router needs TextEncoder, which jsdom doesn't provide
if (!globalThis.TextEncoder) {
    Object.assign(globalThis, { TextEncoder, TextDecoder });
}

// Every test starts with empty storage so saved settings don't leak between tests
beforeEach(() => {
    localStorage.clear();
});
