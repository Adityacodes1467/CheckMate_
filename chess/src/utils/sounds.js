// Game sounds, generated with the Web Audio API.
// Nothing is downloaded: every sound is built from short tones and noise bursts.

let audioContext = null;

function getContext() {
    if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            return null;
        }
        audioContext = new AudioContextClass();
    }

    // Browsers start audio "suspended" until the user interacts with the page
    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    return audioContext;
}

// A short musical tone that fades out
function tone(ctx, { freq, endFreq, type = "sine", start = 0, duration = 0.12, volume = 0.15 }) {
    const time = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
    }

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
}

// A filtered burst of noise - sounds like a wooden piece tapping the board
function knock(ctx, { start = 0, duration = 0.07, volume = 0.5, freq = 1400 }) {
    const time = ctx.currentTime + start;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
        // Random noise that decays quickly
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(time);

    // A low "thud" underneath gives the tap some body
    tone(ctx, { freq: 190, endFreq: 90, start, duration: 0.09, volume: volume * 0.35 });
}

const SOUNDS = {
    move: (ctx) => knock(ctx, {}),
    capture: (ctx) => {
        knock(ctx, { volume: 0.7, freq: 1000 });
        knock(ctx, { start: 0.05, volume: 0.45, freq: 1800 });
    },
    castle: (ctx) => {
        knock(ctx, {});
        knock(ctx, { start: 0.11, volume: 0.4 });
    },
    check: (ctx) => {
        knock(ctx, {});
        tone(ctx, { freq: 660, type: "triangle", start: 0.02, duration: 0.12, volume: 0.12 });
        tone(ctx, { freq: 880, type: "triangle", start: 0.12, duration: 0.18, volume: 0.12 });
    },
    promote: (ctx) => {
        knock(ctx, {});
        [523, 659, 784].forEach((freq, i) =>
            tone(ctx, { freq, type: "triangle", start: 0.03 + i * 0.07, duration: 0.16, volume: 0.1 })
        );
    },
    gameEnd: (ctx) => {
        [392, 523, 659].forEach((freq) =>
            tone(ctx, { freq, type: "sine", start: 0.15, duration: 0.9, volume: 0.08 })
        );
    },
    lowTime: (ctx) => {
        tone(ctx, { freq: 1200, type: "square", duration: 0.05, volume: 0.04 });
        tone(ctx, { freq: 1200, type: "square", start: 0.12, duration: 0.05, volume: 0.04 });
    },
    illegal: (ctx) => {
        tone(ctx, { freq: 150, endFreq: 110, type: "sawtooth", duration: 0.12, volume: 0.04 });
    },
};

export function playSound(name) {
    const ctx = getContext();
    if (ctx && SOUNDS[name]) {
        SOUNDS[name](ctx);
    }
}

// Which sound fits a move (chess.js move object)
export function soundForMove(move) {
    if (move.san.includes("+") || move.san.includes("#")) {
        return "check";
    }
    if (move.promotion) {
        return "promote";
    }
    if (move.flags.includes("k") || move.flags.includes("q")) {
        return "castle";
    }
    if (move.captured) {
        return "capture";
    }
    return "move";
}
