import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PgnModal from "./PgnModal";

describe("import", () => {
    function setup() {
        const props = { view: "import", pgn: "", onImport: jest.fn(), onClose: jest.fn() };
        const user = userEvent.setup();
        render(<PgnModal {...props} />);
        return { ...props, user };
    }

    test("is an accessible dialog", () => {
        setup();
        expect(screen.getByRole("dialog", { name: "Import game" })).toBeInTheDocument();
    });

    test("asks for text when nothing was pasted", async () => {
        const { user, onImport } = setup();
        await user.click(screen.getByRole("button", { name: "Load game" }));
        expect(screen.getByRole("alert")).toHaveTextContent("Paste a PGN or choose a .pgn file first.");
        expect(onImport).not.toHaveBeenCalled();
    });

    test("rejects an illegal game", async () => {
        const { user, onImport } = setup();
        await user.click(screen.getByLabelText("PGN text"));
        await user.paste("1. e4 e5 2. Ke9 *");
        await user.click(screen.getByRole("button", { name: "Load game" }));
        expect(screen.getByRole("alert")).toHaveTextContent(/Could not read this PGN/);
        expect(onImport).not.toHaveBeenCalled();
    });

    test("loads a valid game", async () => {
        const { user, onImport } = setup();
        await user.click(screen.getByLabelText("PGN text"));
        await user.paste("1. d4 d5 2. c4 *");
        await user.click(screen.getByRole("button", { name: "Load game" }));
        expect(onImport).toHaveBeenCalledTimes(1);
        expect(onImport.mock.calls[0][0].history).toHaveLength(3);
    });

    test("closes with the Escape key", async () => {
        const { user, onClose } = setup();
        await user.keyboard("{Escape}");
        expect(onClose).toHaveBeenCalled();
    });
});

test("export copies the PGN to the clipboard", async () => {
    const user = userEvent.setup();                  // also installs a fake clipboard
    render(<PgnModal view="export" pgn="1. e4 *" onImport={jest.fn()} onClose={jest.fn()} />);

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(await screen.findByRole("button", { name: "Copied!" })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe("1. e4 *");
});
