import type { EmptyStateProps } from "@/types";

// Shared icon + heading + helper-line composition for empty lists across the
// app (People/Files tabs, conversation sidebar, notifications, search) —
// styled with the same muted text-3 conventions used everywhere else.
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-1 flex-col items-center justify-center gap-1 px-6 py-12 text-center ${className ?? ""}`}
    >
      <div className="mb-2 grid h-11 w-11 place-items-center rounded-full bg-surface text-text-3">
        <Icon className="h-5 w-5" />
      </div>
      <div className="text-[13px] font-medium text-text-1">{title}</div>
      <p className="max-w-[280px] text-[12px] text-text-3">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-3 rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
