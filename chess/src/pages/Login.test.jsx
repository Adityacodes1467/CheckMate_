import { webcrypto } from "node:crypto";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { signOutUser } from "../store/authSlice";
import { store } from "../store/store";
import { jsonResponse, renderWithProviders } from "../test/testUtils";

beforeAll(() => {
    // Passwords are hashed with crypto.subtle, which jsdom doesn't provide
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
});

beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ stats: [], features: [] }));
    // The Redux store is shared between tests, so start each one signed out
    store.dispatch(signOutUser());
});

async function fillForm(user, { name, email = "asha@example.com", password = "password123" }) {
    await user.type(await screen.findByLabelText("Name"), name);
    await user.type(screen.getByLabelText("Email"), email);
    await user.type(screen.getByLabelText("Password"), password);
}

test("the name entered at login shows on the dashboard until sign out", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: "/login" });

    // Create an account
    await user.click(await screen.findByRole("button", { name: "Create an account" }));
    await fillForm(user, { name: "Asha Rao" });
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await screen.findByRole("button", { name: "Sign out" });
    await user.click(screen.getAllByRole("link", { name: "Dashboard" })[0]);
    expect(await screen.findByRole("heading", { name: "Asha Rao" })).toBeInTheDocument();

    // Signing out clears the name
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("heading", { name: "Guest Player" })).toBeInTheDocument();

    // Sign in to the same account
    await user.click(screen.getByRole("link", { name: "Sign in" }));
    await fillForm(user, { name: "Asha" });
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await screen.findByRole("button", { name: "Sign out" });
    await user.click(screen.getAllByRole("link", { name: "Dashboard" })[0]);
    expect(await screen.findByRole("heading", { name: "Asha" })).toBeInTheDocument();
});

test("a blank name is rejected", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: "/login" });

    await fillForm(user, { name: "   " });
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a display name.");
});
