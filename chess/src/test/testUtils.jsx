// Shared helpers for component tests.
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "../store/store";

// Render with the same providers as main.jsx, but with an in-memory router
// so a test can start at any URL, e.g. route: "/players/magnus".
export function renderWithProviders(ui, { route = "/" } = {}) {
    return render(
        <Provider store={store}>
            <MemoryRouter initialEntries={[route]}>
                {ui}
            </MemoryRouter>
        </Provider>
    );
}

// A minimal stand-in for the Response object that fetch() resolves to
export function jsonResponse(body, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
    };
}
