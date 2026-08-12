import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChannelToggle } from "@/components/chat/ChannelToggle";

describe("ChannelToggle", () => {
  it("clicking In-App calls onChange with 'inapp'", async () => {
    const onChange = vi.fn();
    render(<ChannelToggle value="sms" onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "In-App" }));
    expect(onChange).toHaveBeenCalledWith("inapp");
  });

  it("clicking SMS calls onChange with 'sms'", async () => {
    const onChange = vi.fn();
    render(<ChannelToggle value="inapp" onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "SMS" }));
    expect(onChange).toHaveBeenCalledWith("sms");
  });

  it("a disabled channel cannot be clicked", async () => {
    const onChange = vi.fn();
    render(<ChannelToggle value="inapp" onChange={onChange} disabledChannel="sms" />);
    const smsButton = screen.getByRole("button", { name: "SMS" });
    expect(smsButton).toBeDisabled();
    await userEvent.click(smsButton);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("applies the primary color to an active In-App button", () => {
    render(<ChannelToggle value="inapp" onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "In-App" }).className).toContain("bg-primary");
  });

  it("applies the secondary color to an active SMS button", () => {
    render(<ChannelToggle value="sms" onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "SMS" }).className).toContain("bg-secondary");
  });

  it("an inactive, non-disabled button gets neither active color", () => {
    render(<ChannelToggle value="inapp" onChange={vi.fn()} />);
    const smsButton = screen.getByRole("button", { name: "SMS" });
    expect(smsButton.className).not.toContain("bg-secondary");
    expect(smsButton.className).not.toContain("cursor-not-allowed");
  });
});
