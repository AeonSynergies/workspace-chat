import { Plus, Plug, Mail } from "lucide-react";

export function ApiKeys() {
  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <div className="text-[13px] font-semibold">API keys</div>
        <button className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 flex items-center gap-1">
          <Plus className="h-3.5 w-3.5" /> Generate new key
        </button>
      </div>
      <div className="rounded-lg border bg-card overflow-hidden">
        <table className="w-full text-[12px]">
          <thead className="text-[10px] text-text-3 uppercase tracking-wider bg-surface">
            <tr>
              <th className="text-left px-4 py-2 font-semibold">Name</th>
              <th className="text-left py-2 font-semibold">Key</th>
              <th className="text-left py-2 font-semibold">Created</th>
              <th className="text-right px-4 py-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[
              { n: "CRM Integration", k: "ws_live_●●●●●1a2b", c: "Jun 1" },
              { n: "ATS Integration", k: "ws_live_●●●●●3c4d", c: "May 12" },
            ].map((r) => (
              <tr key={r.n} className="border-b last:border-0">
                <td className="px-4 py-2 font-medium">{r.n}</td>
                <td className="py-2 font-mono text-text-2">{r.k}</td>
                <td className="py-2 text-text-3">{r.c}</td>
                <td className="px-4 py-2 text-right space-x-2">
                  <button className="text-[11px] text-primary hover:underline">Copy</button>
                  <button className="text-[11px] text-error hover:underline">Revoke</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex items-center justify-between mb-3">
        <div className="text-[13px] font-semibold">Webhooks</div>
        <button className="rounded-md border px-3 py-1.5 text-[12px] hover:bg-surface flex items-center gap-1">
          <Plug className="h-3.5 w-3.5" /> Add endpoint
        </button>
      </div>
      <div className="rounded-lg border bg-card divide-y">
        {[
          { u: "https://crm.app/webhook", e: "5 events" },
          { u: "https://ats.io/webhook", e: "3 events" },
        ].map((w) => (
          <div key={w.u} className="flex items-center gap-3 px-4 py-3">
            <div className="grid h-8 w-8 place-items-center rounded-md bg-primary-soft text-primary">
              <Mail className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-mono truncate">{w.u}</div>
              <div className="text-[11px] text-text-3">{w.e}</div>
            </div>
            <span className="rounded-pill bg-success/10 text-success text-[10px] font-semibold px-2 py-0.5">
              Active
            </span>
            <button className="text-[11px] text-text-2 hover:text-primary">Edit</button>
          </div>
        ))}
      </div>
    </>
  );
}
