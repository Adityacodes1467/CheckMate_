import { act, renderHook, waitFor } from "@testing-library/react";
import { useFetch } from "./useFetch";

test("goes from loading to success", async () => {
    const request = jest.fn().mockResolvedValue(["a", "b"]);
    const { result } = renderHook(() => useFetch(request));

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(["a", "b"]);
    expect(request).toHaveBeenCalledWith(expect.any(AbortSignal));
});

test("reports an empty list as 'empty'", async () => {
    // Defined once, outside the hook: an inline arrow would be a new request
    // every render and restart the fetch forever (why components use useCallback)
    const request = () => Promise.resolve([]);
    const { result } = renderHook(() => useFetch(request));
    await waitFor(() => expect(result.current.status).toBe("empty"));
});

test("reports a failure, and retry runs the request again", async () => {
    const request = jest.fn()
        .mockRejectedValueOnce(new Error("Server down"))
        .mockResolvedValueOnce({ ok: true });

    const { result } = renderHook(() => useFetch(request));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error.message).toBe("Server down");

    act(() => result.current.retry());
    expect(result.current.status).toBe("loading");

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(request).toHaveBeenCalledTimes(2);
});

test("aborts the old request when a new one starts", async () => {
    const signals = [];
    const never = (signal) => {
        signals.push(signal);
        return new Promise(() => {});                // stays pending forever
    };
    const second = () => Promise.resolve("fresh");

    const { result, rerender } = renderHook(({ request }) => useFetch(request), {
        initialProps: { request: never },
    });

    rerender({ request: second });

    expect(signals[0].aborted).toBe(true);
    await waitFor(() => expect(result.current.data).toBe("fresh"));
});
