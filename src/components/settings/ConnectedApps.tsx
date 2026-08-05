export function ConnectedApps() {
  const apps = [
    { name: "ERP Finance", desc: "Invoicing & billing", color: "#1558D0", initials: "ER" },
    { name: "CRM Pro", desc: "Customer relationships", color: "#7C3AED", initials: "CR" },
    { name: "Recruitment ATS", desc: "Hiring pipeline", color: "#0F8A78", initials: "AT" },
    { name: "Dispatch Ops", desc: "Field operations", color: "#D97706", initials: "DO" },
    { name: "Fleet Management", desc: "Vehicle tracking", color: "#DC2626", initials: "FL" },
  ];
  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      {apps.map((a, i) => (
        <div key={a.name} className={`flex items-center gap-3 px-4 py-3 ${i ? "border-t" : ""}`}>
          <div
            className="grid h-9 w-9 place-items-center rounded-md text-white text-[11px] font-semibold"
            style={{ backgroundColor: a.color }}
          >
            {a.initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-medium">{a.name}</div>
            <div className="text-[11px] text-text-3">{a.desc}</div>
          </div>
          <span className="rounded-pill bg-success/10 text-success text-[10px] font-semibold px-2 py-0.5">
            Connected
          </span>
          <button className="rounded-md border px-2 py-1 text-[11px] hover:bg-surface">
            Configure
          </button>
          <button className="rounded-md border border-error/30 text-error px-2 py-1 text-[11px] hover:bg-error/5">
            Disconnect
          </button>
        </div>
      ))}
    </div>
  );
}
