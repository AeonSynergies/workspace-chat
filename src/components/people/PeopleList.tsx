import { Send, Users, UserCheck, BookUser } from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import { RoleBadge } from "@/components/ui/role-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MEMBERS, GUESTS, CONTACTS } from "@/components/people/PeopleList.constants";
import type { PeopleListProps, StatusTextProps } from "@/types";

export function PeopleList({ tab, selected, onSelect }: PeopleListProps) {
  return (
    <div className="flex-1 overflow-y-auto">
      {tab === "members" && MEMBERS.length === 0 && (
        <EmptyState
          icon={Users}
          title="No members yet"
          description="Invite people to your workspace and they'll show up here."
        />
      )}
      {tab === "members" && MEMBERS.length > 0 && (
        <table className="w-full text-[13px]">
          <thead className="text-[11px] text-text-3 uppercase tracking-wider bg-surface">
            <tr>
              <th className="text-left px-5 py-2 font-semibold">Name</th>
              <th className="text-left px-3 py-2 font-semibold">Role</th>
              <th className="text-left px-3 py-2 font-semibold">Status</th>
              <th className="text-left px-3 py-2 font-semibold">Channel</th>
              <th className="text-left px-3 py-2 font-semibold">Joined</th>
            </tr>
          </thead>
          <tbody>
            {MEMBERS.map((m) => (
              <tr
                key={m.name}
                onClick={() => onSelect(m)}
                className={`cursor-pointer border-b last:border-0 hover:bg-surface ${selected?.name === m.name ? "bg-primary-soft" : ""}`}
              >
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      <div
                        className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                        style={{ backgroundColor: m.color }}
                      >
                        {m.initials}
                      </div>
                      <PresenceDot
                        status={m.status}
                        className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
                      />
                    </div>
                    <span className="font-medium">{m.name}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <RoleBadge role={m.role} />
                </td>
                <td className="px-3 py-2.5">
                  <StatusText status={m.status} />
                </td>
                <td className="px-3 py-2.5 text-text-2">{m.channel}</td>
                <td className="px-3 py-2.5 text-text-3">{m.joined}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === "guests" && GUESTS.length === 0 && (
        <EmptyState
          icon={UserCheck}
          title="No guests yet"
          description="Guests you add for external collaborators will appear here."
        />
      )}
      {tab === "guests" && GUESTS.length > 0 && (
        <table className="w-full text-[13px]">
          <thead className="text-[11px] text-text-3 uppercase tracking-wider bg-surface">
            <tr>
              <th className="text-left px-5 py-2 font-semibold">Name</th>
              <th className="text-left px-3 py-2 font-semibold">Status</th>
              <th className="text-left px-3 py-2 font-semibold">Joined</th>
              <th className="text-left px-3 py-2 font-semibold">Conversations</th>
              <th className="text-right px-5 py-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {GUESTS.map((g) => (
              <tr
                key={g.name}
                onClick={() => onSelect(g)}
                className="cursor-pointer border-b last:border-0 hover:bg-surface"
              >
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                      style={{ backgroundColor: g.color }}
                    >
                      {g.initials}
                    </div>
                    <span className="font-medium">{g.name}</span>
                    <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[9px] font-semibold px-1.5 py-0.5">
                      External
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={`rounded-pill text-[10px] font-semibold px-2 py-0.5 ${g.status === "Active" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}
                  >
                    {g.status}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-text-2">{g.joined}</td>
                <td className="px-3 py-2.5 text-text-2">{g.conversations}</td>
                <td className="px-5 py-2.5 text-right">
                  <button className="rounded-md border border-primary/30 text-primary text-[11px] font-medium px-2 py-1 hover:bg-primary-soft">
                    Message
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === "contacts" && CONTACTS.length === 0 && (
        <EmptyState
          icon={BookUser}
          title="No contacts yet"
          description="Contacts you message over SMS will show up here."
        />
      )}
      {tab === "contacts" && CONTACTS.length > 0 && (
        <table className="w-full text-[13px]">
          <thead className="text-[11px] text-text-3 uppercase tracking-wider bg-surface">
            <tr>
              <th className="text-left px-5 py-2 font-semibold">Name</th>
              <th className="text-left px-3 py-2 font-semibold">Phone</th>
              <th className="text-left px-3 py-2 font-semibold">Status</th>
              <th className="text-left px-3 py-2 font-semibold">Invited</th>
              <th className="text-right px-5 py-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {CONTACTS.map((c) => (
              <tr
                key={c.name}
                onClick={() => onSelect(c)}
                className="cursor-pointer border-b last:border-0 hover:bg-surface"
              >
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                      style={{ backgroundColor: c.color }}
                    >
                      {c.initials}
                    </div>
                    <span className="font-medium">{c.name}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-text-2 font-mono text-[12px]">{c.phone}</td>
                <td className="px-3 py-2.5">
                  <span
                    className={`rounded-pill text-[10px] font-semibold px-2 py-0.5 ${c.status === "Invite Sent" ? "bg-warning/10 text-warning" : "bg-secondary-soft text-secondary"}`}
                  >
                    {c.status}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-text-3">{c.invited}</td>
                <td className="px-5 py-2.5 text-right">
                  {c.status === "Invite Sent" ? (
                    <button className="rounded-md border border-border text-text-2 text-[11px] font-medium px-2 py-1 hover:bg-surface">
                      Resend
                    </button>
                  ) : (
                    <button className="rounded-md bg-primary text-white text-[11px] font-medium px-2 py-1 hover:bg-primary/90 inline-flex items-center gap-1">
                      <Send className="h-3 w-3" />
                      Invite
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function StatusText({ status }: StatusTextProps) {
  const meta =
    status === "online"
      ? { c: "text-success", label: "Online" }
      : status === "away"
        ? { c: "text-warning", label: "Away" }
        : { c: "text-text-3", label: "Offline" };
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${meta.c}`}>
      <span
        className={`h-2 w-2 rounded-full ${status === "online" ? "bg-success" : status === "away" ? "bg-warning" : "bg-text-3"}`}
      />
      {meta.label}
    </span>
  );
}
