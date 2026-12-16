// Jest configuration for unit, component and integration tests.
module.exports = {
    // jsdom gives tests a fake browser (document, window, localStorage)
    testEnvironment: "jsdom",

    // Only look for tests inside this app's source folder
    roots: ["<rootDir>/src"],

    // Runs before every test file: adds jest-dom matchers like toBeInTheDocument()
    setupFilesAfterEnv: ["<rootDir>/src/test/setupTests.js"],

    moduleNameMapper: {
        // Jest can't load CSS, so every stylesheet import gets an empty stub
        "\\.css$": "<rootDir>/src/test/styleStub.js",

        // createAiWorker uses `import.meta.url`, which only Vite/browsers understand.
        // Tests get a fake worker instead, which they can control directly.
        "/engine/createAiWorker$": "<rootDir>/src/test/createAiWorkerStub.js",
    },

    collectCoverageFrom: ["src/**/*.{js,jsx}", "!src/main.jsx", "!src/test/**", "!src/engine/aiWorker.js"],
};
