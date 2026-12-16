// Fake AI worker used in tests instead of src/engine/createAiWorker.js.
// Tests read `createdWorkers` to see what the game sent to the AI, and call
// `worker.onmessage({ data: move })` to play the computer's reply themselves.

export const createdWorkers = [];

export function createAiWorker() {
    const worker = {
        onmessage: null,
        messages: [],
        terminated: false,
        postMessage(data) {
            this.messages.push(data);
        },
        terminate() {
            this.terminated = true;
        },
    };

    createdWorkers.push(worker);
    return worker;
}
