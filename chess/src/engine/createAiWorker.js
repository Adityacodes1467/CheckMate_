// Starts the AI in a Web Worker (a background thread).
//
// This lives in its own file because `new URL(..., import.meta.url)` is
// browser/Vite-only syntax: Vite spots this exact pattern and bundles
// aiWorker.js as a separate file. Jest can't run it, so tests replace
// this module with a fake worker (see jest.config.cjs).
export function createAiWorker() {
    return new Worker(new URL("./aiWorker.js", import.meta.url), { type: "module" });
}
