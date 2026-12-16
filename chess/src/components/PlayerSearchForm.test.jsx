import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PlayerSearchForm from "./PlayerSearchForm";

function setup() {
    const onSearch = jest.fn();
    const user = userEvent.setup();
    render(<PlayerSearchForm onSearch={onSearch} />);
    const input = screen.getByLabelText(/find a lichess player/i);
    const submit = screen.getByRole("button", { name: /search/i });
    return { onSearch, user, input, submit };
}

test("is a controlled input that shows what you type", async () => {
    const { user, input } = setup();
    await user.type(input, "magnus");
    expect(input).toHaveValue("magnus");
});

test("shows no error before the first submit", async () => {
    const { user, input } = setup();
    await user.type(input, "a");
    expect(screen.queryByText(/at least 2 characters/)).not.toBeInTheDocument();
});

test("blocks an empty search and explains why", async () => {
    const { user, input, submit, onSearch } = setup();

    await user.click(submit);

    expect(screen.getByText("Enter a Lichess username.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveFocus();
    expect(onSearch).not.toHaveBeenCalled();
});

test("the error updates live after the first submit", async () => {
    const { user, input, submit } = setup();

    await user.type(input, "bad name");
    await user.click(submit);
    expect(screen.getByText("Use only letters, numbers, _ and -.")).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "goodname");
    expect(screen.queryByText(/use only letters/i)).not.toBeInTheDocument();
});

test("submits a valid, trimmed username and clears the field", async () => {
    const { user, input, onSearch } = setup();

    await user.type(input, "  DrNykterstein {Enter}");

    expect(onSearch).toHaveBeenCalledWith("DrNykterstein");
    expect(input).toHaveValue("");
});
