import type { RoleBadgeProps } from "@/types";

export function RoleBadge({ role }: RoleBadgeProps) {
  if (role === "Admin")
    return (
      <span className="rounded-pill bg-primary-soft text-primary text-[10px] font-semibold px-2 py-0.5">
        Admin
      </span>
    );
  if (role === "Auth User" || role === "Authorized User")
    return (
      <span className="rounded-pill bg-secondary-soft text-secondary text-[10px] font-semibold px-2 py-0.5">
        Auth User
      </span>
    );
  if (role === "External")
    return (
      <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[10px] font-semibold px-2 py-0.5">
        External
      </span>
    );
  return (
    <span className="rounded-pill bg-surface border text-text-2 text-[10px] font-semibold px-2 py-0.5">
      Member
    </span>
  );
}
