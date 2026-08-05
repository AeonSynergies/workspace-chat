import { Search, Filter } from "lucide-react";

export function AuditLog() {
  const rows = [
    { dt: "Jun 26 9:14 AM", actor: "Alex Rivera", action: "contact.added", target: "Jane Kim" },
    { dt: "Jun 26 8:00 AM", actor: "Alex Rivera", action: "broadcast.sent", target: "#all-hands" },
    { dt: "Jun 25 4:30 PM", actor: "You", action: "role.changed", target: "Mike Torres" },
    { dt: "Jun 25 2:10 PM", actor: "You", action: "invite.sent", target: "Carlos Rivera" },
    { dt: "Jun 24 11:00 AM", actor: "System", action: "contact.upgraded", target: "Carlos Rivera" },
  ];
  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      <div className="flex items-center gap-2 p-3 border-b">
        <div className="flex items-center gap-2 flex-1 rounded-md border bg-surface px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-text-3" />
          <input
            placeholder="Search log…"
            className="flex-1 bg-transparent outline-none text-[12px] placeholder:text-text-3"
          />
        </div>
        <button className="rounded-md border px-2.5 py-1.5 text-[12px] hover:bg-surface flex items-center gap-1">
          <Filter className="h-3.5 w-3.5" /> Filter
        </button>
        <button className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90">
          Export CSV
        </button>
      </div>
      <table className="w-full text-[12px]">
        <thead className="text-[10px] text-text-3 uppercase tracking-wider bg-surface">
          <tr>
            <th className="text-left px-4 py-2 font-semibold">Date</th>
            <th className="text-left py-2 font-semibold">Actor</th>
            <th className="text-left py-2 font-semibold">Action</th>
            <th className="text-left px-4 py-2 font-semibold">Target</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0 hover:bg-surface">
              <td className="px-4 py-2 text-text-3">{r.dt}</td>
              <td className="py-2 font-medium">{r.actor}</td>
              <td className="py-2 font-mono text-primary">{r.action}</td>
              <td className="px-4 py-2 text-text-2">{r.target}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
