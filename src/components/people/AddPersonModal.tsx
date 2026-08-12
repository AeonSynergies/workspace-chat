import { UserPlus, UserCheck, BookUser } from "lucide-react";
import type { AddPersonModalProps, MenuItemProps } from "@/types";

export function AddPersonModal({ open, placement = "below" }: AddPersonModalProps) {
  if (!open) return null;
  return (
    <div
      className={`absolute right-0 w-56 rounded-md bg-card shadow-lg border z-30 overflow-hidden ${placement === "above" ? "bottom-full mb-1" : "top-full mt-1"}`}
    >
      <MenuItem icon={UserPlus} label="Invite member" />
      <MenuItem icon={UserCheck} label="Add guest" />
      <MenuItem icon={BookUser} label="Add contact" />
    </div>
  );
}

function MenuItem({ icon: Icon, label }: MenuItemProps) {
  return (
    <button className="w-full flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-surface text-left">
      <Icon className="h-4 w-4 text-text-3" /> {label}
    </button>
  );
}
