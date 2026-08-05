import { Briefcase } from "lucide-react";
import type { ContextPillProps } from "@/types";

export function ContextCard() {
  return (
    <div className="rounded-lg bg-card border p-3 flex items-start gap-3 max-w-2xl mx-auto">
      <div className="grid h-9 w-9 place-items-center rounded-md bg-primary-soft text-primary shrink-0">
        <Briefcase className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium">Acme Corp · Series B Renewal</div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          <ContextPill label="Stage" value="Negotiation" />
          <ContextPill label="Value" value="$48k ARR" />
          <ContextPill label="Owner" value="Priya R." />
        </div>
      </div>
      <a href="#" className="text-[12px] font-medium text-primary shrink-0 hover:underline">
        View in CRM →
      </a>
    </div>
  );
}

function ContextPill({ label, value }: ContextPillProps) {
  return (
    <span className="rounded-pill bg-surface border text-[10px] px-2 py-0.5">
      <span className="text-text-3">{label}:</span>{" "}
      <span className="text-text-1 font-medium">{value}</span>
    </span>
  );
}
