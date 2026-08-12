import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PeopleScreen } from "@/components/people/PeopleScreen";
import type { PeopleTab } from "@/types";

function PeopleScreenHarness({ initialTab = "members" as PeopleTab }) {
  const [tab, setTab] = useState<PeopleTab>(initialTab);
  return (
    <PeopleScreen tab={tab} setTab={setTab} onStartInAppCall={vi.fn()} onStartPhoneCall={vi.fn()} />
  );
}

describe("PeopleScreen", () => {
  it("renders the member list on the Members tab", () => {
    render(<PeopleScreenHarness initialTab="members" />);
    expect(screen.getByText("Alex Rivera")).toBeInTheDocument();
    expect(screen.getByText("Sarah Johnson")).toBeInTheDocument();
  });

  it("renders the guest list on the Guests tab", () => {
    render(<PeopleScreenHarness initialTab="guests" />);
    expect(screen.getByText("Carlos Rivera")).toBeInTheDocument();
    expect(screen.getByText("Ben Watts")).toBeInTheDocument();
  });

  it("renders the contact list on the Contacts tab", () => {
    render(<PeopleScreenHarness initialTab="contacts" />);
    expect(screen.getByText("Jane Kim")).toBeInTheDocument();
    expect(screen.getByText("Ben W.")).toBeInTheDocument();
  });

  it("switches lists when a sub-tab is clicked", async () => {
    render(<PeopleScreenHarness initialTab="members" />);
    expect(screen.getByText("Alex Rivera")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Guests" }));

    expect(screen.queryByText("Alex Rivera")).not.toBeInTheDocument();
    expect(screen.getByText("Carlos Rivera")).toBeInTheDocument();
  });

  it("the Add button's dropdown shows 3 options", async () => {
    render(<PeopleScreenHarness />);
    const [addButton] = screen.getAllByRole("button", { name: "Add" });

    await userEvent.click(addButton);

    expect(screen.getAllByText("Invite member").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Add guest").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Add contact").length).toBeGreaterThan(0);
  });

  it("clicking a row opens the detail panel for that person", async () => {
    render(<PeopleScreenHarness initialTab="members" />);

    await userEvent.click(screen.getByText("Alex Rivera"));

    expect(screen.getByText("Profile")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Alex Rivera" })).toBeInTheDocument();
  });
});
