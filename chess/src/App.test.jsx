import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { jsonResponse, renderWithProviders } from "./test/testUtils";

beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ users: [] }));
});

test("the home page renders inside the shared layout", () => {
    renderWithProviders(<App />);
    expect(screen.getByRole("heading", { level: 1, name: /any opponent/i })).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();          // <header> navbar
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();     // <footer>
});

test("navigating loads a lazy page", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />);

    await user.click(screen.getAllByRole("link", { name: "Rules" })[0]);

    expect(await screen.findByRole("heading", { level: 1, name: "How to Play Chess" })).toBeInTheDocument();
});

test("/players shows the nested layout with the leaderboard inside", async () => {
    renderWithProviders(<App />, { route: "/players" });

    expect(await screen.findByRole("heading", { level: 1, name: "Players" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { level: 2, name: "Top players" })).toBeInTheDocument();
});

test("searching opens the dynamic /players/:username route", async () => {
    fetch.mockResolvedValue(jsonResponse({
        id: "carol", username: "Carol", url: "https://lichess.org/@/Carol", perfs: {}, count: {},
    }));
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: "/players" });

    await user.type(await screen.findByLabelText(/find a lichess player/i), "Carol{Enter}");

    expect(await screen.findByRole("heading", { level: 2, name: "Carol" })).toBeInTheDocument();
    expect(fetch).toHaveBeenLastCalledWith("https://lichess.org/api/user/Carol", expect.anything());
    // The layout's header stayed on screen
    expect(screen.getByRole("heading", { level: 1, name: "Players" })).toBeInTheDocument();
});

test("unknown URLs show the 404 page", async () => {
    renderWithProviders(<App />, { route: "/no-such-page" });
    expect(await screen.findByRole("heading", { name: "Square not found" })).toBeInTheDocument();
});
