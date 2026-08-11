import type { ActionBtnProps } from "@/types";

export function ActionBtn({ icon: Icon, label, primary, onClick }: ActionBtnProps) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium transition ${primary ? "bg-primary text-white hover:bg-primary/90" : "border text-text-2 hover:bg-surface"}`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
