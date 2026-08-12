import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Composer } from "@/components/chat/Composer";
import type { Channel, Conversation } from "@/types";

const baseConv: Conversation = {
  id: "c1",
  name: "Jamie",
  preview: "",
  time: "",
  defaultChannel: "inapp",
  type: "person",
  initials: "JA",
  color: "#1558D0",
  subtitle: "",
  phone: "+15551234567",
};

function ComposerHarness({
  conv,
  onSend = vi.fn(),
  initialDraft = "",
}: {
  conv: Conversation;
  onSend?: (text: string, mediaFile?: File) => void;
  initialDraft?: string;
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [composerChannel, setComposerChannel] = useState<Channel>("inapp");
  return (
    <Composer
      draft={draft}
      setDraft={setDraft}
      composerChannel={composerChannel}
      setComposerChannel={setComposerChannel}
      effectiveConvChannel="inapp"
      isExternal={false}
      conv={conv}
      onSend={onSend}
      onTyping={() => {}}
    />
  );
}

describe("Composer", () => {
  it("typing in the input updates the draft", async () => {
    render(<ComposerHarness conv={baseConv} />);
    const textbox = screen.getByRole("textbox");
    await userEvent.type(textbox, "Hello");
    expect(textbox).toHaveValue("Hello");
  });

  it("Enter sends the message", async () => {
    const onSend = vi.fn();
    render(<ComposerHarness conv={baseConv} onSend={onSend} />);
    await userEvent.type(screen.getByRole("textbox"), "Hi there{Enter}");
    expect(onSend).toHaveBeenCalledWith("Hi there", undefined);
  });

  it("Shift+Enter adds a newline instead of sending", async () => {
    const onSend = vi.fn();
    render(<ComposerHarness conv={baseConv} onSend={onSend} />);
    const textbox = screen.getByRole("textbox");
    await userEvent.type(textbox, "Line one{Shift>}{Enter}{/Shift}Line two");
    expect(onSend).not.toHaveBeenCalled();
    expect(textbox).toHaveValue("Line one\nLine two");
  });

  it("a file over 5MB shows an error in SMS mode", async () => {
    render(<ComposerHarness conv={baseConv} />);
    await userEvent.click(screen.getByRole("button", { name: "SMS" }));

    const bigFile = new File([new Uint8Array(6 * 1024 * 1024)], "big.png", { type: "image/png" });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(fileInput, bigFile);

    expect(screen.getByText("File too large for MMS. Maximum size is 5MB.")).toBeInTheDocument();
  });

  it("does not enforce a size limit in In-App mode", async () => {
    render(<ComposerHarness conv={baseConv} />);
    const bigFile = new File([new Uint8Array(6 * 1024 * 1024)], "big.png", { type: "image/png" });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(fileInput, bigFile);

    expect(
      screen.queryByText("File too large for MMS. Maximum size is 5MB."),
    ).not.toBeInTheDocument();
    expect(screen.getByText("big.png")).toBeInTheDocument();
  });

  it("shows a blocked state with no phone number on file in SMS mode", async () => {
    const convWithoutPhone: Conversation = { ...baseConv, phone: undefined };
    render(<ComposerHarness conv={convWithoutPhone} />);
    await userEvent.click(screen.getByRole("button", { name: "SMS" }));

    expect(
      screen.getByText("No phone number on file. Add one in their profile."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("does not block sending in In-App mode even with no phone on file", () => {
    const convWithoutPhone: Conversation = { ...baseConv, phone: undefined };
    render(<ComposerHarness conv={convWithoutPhone} />);
    expect(
      screen.queryByText("No phone number on file. Add one in their profile."),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
  });
});
