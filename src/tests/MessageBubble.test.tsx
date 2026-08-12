import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MessageBubble } from "@/components/chat/MessageBubble";
import type { Msg } from "@/types";

function baseMsg(overrides: Partial<Msg> = {}): Msg {
  return {
    id: "m1",
    from: "them",
    text: "Hello there",
    time: "9:41 AM",
    channel: "inapp",
    ...overrides,
  };
}

describe("MessageBubble", () => {
  it("renders an in-app bubble with the In-App channel pill", () => {
    render(<MessageBubble msg={baseMsg({ channel: "inapp" })} showAuthor={false} />);
    expect(screen.getByText("In-App")).toBeInTheDocument();
    expect(screen.queryByText("SMS")).not.toBeInTheDocument();
  });

  it("renders an SMS bubble with the SMS channel pill", () => {
    render(<MessageBubble msg={baseMsg({ channel: "sms" })} showAuthor={false} />);
    expect(screen.getByText("SMS")).toBeInTheDocument();
    expect(screen.queryByText("In-App")).not.toBeInTheDocument();
  });

  it("shows delivery status for the sender's own messages", () => {
    render(<MessageBubble msg={baseMsg({ from: "me", status: "delivered" })} showAuthor={false} />);
    expect(screen.getByText("Delivered")).toBeInTheDocument();
  });

  it("shows Failed with a Retry action when delivery failed", () => {
    const onRetry = vi.fn();
    render(
      <MessageBubble
        msg={baseMsg({ from: "me", status: "failed" })}
        showAuthor={false}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText("Retry")).toBeInTheDocument();
  });

  it("does not show a delivery status for messages from other people", () => {
    render(<MessageBubble msg={baseMsg({ from: "them", status: "read" })} showAuthor={false} />);
    expect(screen.queryByText("Read")).not.toBeInTheDocument();
  });

  it("renders reaction pills", () => {
    render(
      <MessageBubble
        msg={baseMsg({
          reactions: [
            { emoji: "👍", count: 2 },
            { emoji: "🎉", count: 1 },
          ],
        })}
        showAuthor={false}
      />,
    );
    expect(screen.getByText("👍")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("🎉")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("renders a call record card for call_record messages", () => {
    render(
      <MessageBubble
        msg={baseMsg({
          type: "call_record",
          callKind: "PHONE",
          callStatus: "COMPLETED",
          callDuration: 125,
        })}
        showAuthor={false}
      />,
    );
    expect(screen.getByText(/Phone call/)).toBeInTheDocument();
    expect(screen.getByText(/2 mins 5 secs/)).toBeInTheDocument();
    // The normal channel pill/bubble never renders for a call_record message.
    expect(screen.queryByText("In-App")).not.toBeInTheDocument();
    expect(screen.queryByText("SMS")).not.toBeInTheDocument();
  });

  it("shows a missed-call label for a missed call record", () => {
    render(
      <MessageBubble
        msg={baseMsg({ type: "call_record", callKind: "INAPP_AUDIO", callStatus: "MISSED" })}
        showAuthor={false}
      />,
    );
    expect(screen.getByText("Missed in-app call")).toBeInTheDocument();
  });
});
