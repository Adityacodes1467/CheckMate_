import { Chess } from "chess.js";
import { formatTime, getTimeControl, initialClock, canCheckmate } from "./clock";

describe("formatTime", () => {
    test("shows minutes and seconds", () => {
        expect(formatTime(600000)).toBe("10:00");
        expect(formatTime(65000)).toBe("1:05");
    });

    test("shows tenths of a second under 10 seconds", () => {
        expect(formatTime(9450)).toBe("9.4");
    });

    test("never shows a negative time", () => {
        expect(formatTime(-500)).toBe("0.0");
    });
});

describe("time controls", () => {
    test("finds a time control by id, falling back to 'Off'", () => {
        expect(getTimeControl("3+2")).toMatchObject({ minutes: 3, increment: 2 });
        expect(getTimeControl("nonsense").id).toBe("none");
    });

    test("initialClock gives both players the same time, or null when off", () => {
        expect(initialClock(getTimeControl("5+0"))).toEqual({ w: 300000, b: 300000 });
        expect(initialClock(getTimeControl("none"))).toBeNull();
    });
});

describe("canCheckmate", () => {
    test("a lone king or king + minor piece cannot mate", () => {
        expect(canCheckmate(new Chess("8/8/8/4k3/8/8/8/4K3 w - - 0 1"), "w")).toBe(false);
        expect(canCheckmate(new Chess("8/8/8/4k3/8/8/8/3NK3 w - - 0 1"), "w")).toBe(false);
    });

    test("a rook is enough to mate", () => {
        expect(canCheckmate(new Chess("8/8/8/4k3/8/8/8/3RK3 w - - 0 1"), "w")).toBe(true);
    });
});
