import { useState } from "react";
import { WorkspaceSettings } from "@/components/settings/WorkspaceSettings";
import { DefaultsSettings } from "@/components/settings/DefaultsSettings";
import { SmsSettings } from "@/components/settings/SmsSettings";
import { CallSettings } from "@/components/settings/CallSettings";
import { RolesSettings } from "@/components/settings/RolesSettings";
import { RetentionSettings } from "@/components/settings/RetentionSettings";
import { AuditLog } from "@/components/settings/AuditLog";
import { ConnectedApps } from "@/components/settings/ConnectedApps";
import { ApiKeys } from "@/components/settings/ApiKeys";
import type { NavGroup } from "@/types";

const SETTINGS_NAV: NavGroup[] = [
  { group: "General", items: ["Workspace", "Appearance"] },
  { group: "Messaging", items: ["Defaults", "SMS & Providers", "Attachments", "Call Settings"] },
  {
    group: "Members & Access",
    items: ["Roles & Permissions", "Invite settings", "External contacts"],
  },
  { group: "Notifications", items: ["Email", "Push", "SMS nudge"] },
  { group: "Integrations", items: ["Connected apps", "Webhooks", "API keys"] },
  { group: "Data & Security", items: ["Data retention", "Audit log", "Security"] },
];

export function SettingsScreen() {
  const [active, setActive] = useState("Workspace");
  return (
    <div className="flex-1 flex min-w-0">
      <aside className="w-[220px] shrink-0 bg-surface border-r flex flex-col py-3 overflow-y-auto">
        <div className="px-4 pb-2 text-[14px] font-semibold">Settings</div>
        {SETTINGS_NAV.map((g) => (
          <div key={g.group} className="py-2">
            <div className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-text-3">
              {g.group}
            </div>
            {g.items.map((i) => (
              <button
                key={i}
                onClick={() => setActive(i)}
                className={`w-full px-4 py-1.5 text-left text-[12px] transition ${active === i ? "bg-primary-soft text-primary font-medium border-l-2 border-primary" : "text-text-2 hover:bg-card"}`}
              >
                {i}
              </button>
            ))}
          </div>
        ))}
      </aside>
      <main className="flex-1 overflow-y-auto bg-card">
        <div className="max-w-2xl p-6 mx-auto">
          <h1 className="text-[22px] font-semibold mb-1">{active}</h1>
          <p className="text-[13px] text-text-3 mb-5">
            Manage {active.toLowerCase()} for your workspace.
          </p>
          {active === "Workspace" && <WorkspaceSettings />}
          {active === "Defaults" && <DefaultsSettings />}
          {active === "SMS & Providers" && <SmsSettings />}
          {active === "Call Settings" && <CallSettings />}
          {active === "Roles & Permissions" && <RolesSettings />}
          {active === "Data retention" && <RetentionSettings />}
          {active === "Audit log" && <AuditLog />}
          {active === "Connected apps" && <ConnectedApps />}
          {active === "API keys" && <ApiKeys />}
          {![
            "Workspace",
            "Defaults",
            "SMS & Providers",
            "Call Settings",
            "Roles & Permissions",
            "Data retention",
            "Audit log",
            "Connected apps",
            "API keys",
          ].includes(active) && (
            <div className="rounded-lg border bg-surface p-6 text-[13px] text-text-3">
              Settings for "{active}" coming soon.
            </div>
          )}
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <button className="rounded-md border px-3 py-1.5 text-[12px] text-text-2 hover:bg-surface">
              Cancel
            </button>
            <button className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90">
              Save changes
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
