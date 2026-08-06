import { RoleBadge } from "@/components/ui/role-badge";
import { ToggleRow } from "@/components/ui/toggle-row";

export function RolesSettings() {
  const roles = [
    { name: "Admin", desc: "Full access except owner actions" },
    { name: "Authorized User", desc: "Can add contacts, send invites, create broadcasts" },
    { name: "Member", desc: "Standard messaging" },
    { name: "External", desc: "Guest access, own conversations only" },
  ];
  return (
    <>
      <div className="rounded-lg border bg-card overflow-hidden">
        {roles.map((r, i) => (
          <div key={r.name} className={`flex items-center gap-3 px-4 py-3 ${i ? "border-t" : ""}`}>
            <RoleBadge role={r.name === "Authorized User" ? "Auth User" : r.name} />
            <span className="text-[13px] text-text-2 flex-1">{r.desc}</span>
            <button className="text-[11px] text-primary hover:underline">Edit</button>
          </div>
        ))}
      </div>
      <div className="mt-5">
        <div className="text-[13px] font-semibold mb-2">Per-permission overrides</div>
        <div className="rounded-lg border bg-card p-4 space-y-2">
          <div className="flex items-center gap-3 pb-2 border-b">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-[#0F8A78] text-white text-[11px] font-semibold">
              MT
            </div>
            <span className="text-[13px] font-medium">Mike Torres</span>
            <span className="text-[11px] text-text-3">Member</span>
          </div>
          <ToggleRow label="Add contacts" />
          <ToggleRow label="Send invites" />
          <ToggleRow label="Create broadcast" />
          <ToggleRow label="Post in broadcast" />
        </div>
      </div>
    </>
  );
}
